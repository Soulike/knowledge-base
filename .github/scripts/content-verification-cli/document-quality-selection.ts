import { execFile } from "node:child_process";
import { promisify } from "node:util";

import type {
  DocumentQualitySelection,
  TargetChangeCommit,
  TargetChangeSummary,
} from "../content-verification-contract/manifest.ts";
import { parseIsoInstantEpochMs } from "../content-verification-contract/manifest-validation.ts";
import type { VerificationScope } from "../content-verification-contract/scope.ts";
import type { VerificationTarget } from "../content-verification-contract/types.ts";

const executeFile = promisify(execFile);

const DEFAULT_SINCE_DAYS = 8;
const MAX_RETAINED_COMMITS_PER_TARGET = 20;
const MS_PER_DAY = 86_400_000;
const GIT_LOG_MAX_BUFFER_BYTES = 64 * 1024 * 1024;
const POSITIVE_INTEGER_PATTERN = /^[1-9]\d*$/u;
const SHA_PATTERN = /^[0-9a-f]{40}$/u;
const SINGLE_PATH_STATUS_PATTERN = /^[AM]$/u;
const TWO_PATH_STATUS_PATTERN = /^[RC]\d+$/u;

export type DocumentQualitySelectionRequest =
  | { mode: "all" }
  | { baseRef: string; basis: "base-ref"; mode: "changed" }
  | {
      basis: "since-days";
      mode: "changed";
      sinceDays: number;
      windowEnd: string;
      windowStart: string;
    };

export type ResolvedDocumentQualitySelection =
  | { selection: { mode: "all" } }
  | {
      selection: Exclude<DocumentQualitySelection, { mode: "all" }>;
      targetChanges: TargetChangeSummary[];
    };

type ParsedGitCommit = {
  committedAt: string;
  files: string[];
  sha: string;
  subject: string;
};

function optionalTrimmed(
  env: Readonly<Record<string, string | undefined>>,
  name: string,
): string {
  return env[name]?.trim() ?? "";
}

function formatUtcSecondIso(epochMs: number): string {
  return new Date(epochMs).toISOString().replace(/\.000Z$/u, "Z");
}

export function parseDocumentQualitySelectionRequest(
  scope: VerificationScope,
  env: Readonly<Record<string, string | undefined>>,
): DocumentQualitySelectionRequest | undefined {
  const modeRaw = optionalTrimmed(env, "CONTENT_VERIFICATION_SELECTION_MODE");
  const sinceDaysRaw = optionalTrimmed(env, "CONTENT_VERIFICATION_SINCE_DAYS");
  const baseRefRaw = optionalTrimmed(env, "CONTENT_VERIFICATION_BASE_REF");
  const nowRaw = optionalTrimmed(env, "CONTENT_VERIFICATION_NOW");

  if (scope !== "document-quality") {
    if (
      modeRaw.length > 0 ||
      sinceDaysRaw.length > 0 ||
      baseRefRaw.length > 0 ||
      nowRaw.length > 0
    ) {
      throw new Error(
        "Document-quality selection overrides are only supported for document-quality scope.",
      );
    }
    return undefined;
  }

  let parsedNowEpochMs: number | undefined;
  if (nowRaw.length > 0) {
    parsedNowEpochMs = parseIsoInstantEpochMs(nowRaw);
    if (parsedNowEpochMs === undefined) {
      throw new Error(
        "CONTENT_VERIFICATION_NOW must be a valid ISO-8601 timestamp with UTC offset.",
      );
    }
  }

  let mode: "all" | "changed";
  if (modeRaw.length === 0 || modeRaw === "changed") {
    mode = "changed";
  } else if (modeRaw === "all") {
    mode = "all";
  } else {
    throw new Error(
      "CONTENT_VERIFICATION_SELECTION_MODE must be 'changed' or 'all'.",
    );
  }

  if (mode === "all") {
    if (sinceDaysRaw.length > 0 || baseRefRaw.length > 0) {
      throw new Error(
        "CONTENT_VERIFICATION_SELECTION_MODE=all cannot be combined with CONTENT_VERIFICATION_SINCE_DAYS or CONTENT_VERIFICATION_BASE_REF.",
      );
    }
    return { mode: "all" };
  }

  if (sinceDaysRaw.length > 0 && baseRefRaw.length > 0) {
    throw new Error(
      "CONTENT_VERIFICATION_SINCE_DAYS and CONTENT_VERIFICATION_BASE_REF cannot be set together.",
    );
  }

  if (baseRefRaw.length > 0) {
    return {
      baseRef: baseRefRaw,
      basis: "base-ref",
      mode: "changed",
    };
  }

  let sinceDays = DEFAULT_SINCE_DAYS;
  if (sinceDaysRaw.length > 0) {
    const parsed = Number(sinceDaysRaw);
    if (
      !POSITIVE_INTEGER_PATTERN.test(sinceDaysRaw) ||
      !Number.isSafeInteger(parsed) ||
      parsed < 1
    ) {
      throw new Error(
        "CONTENT_VERIFICATION_SINCE_DAYS must be a positive integer.",
      );
    }
    sinceDays = parsed;
  }

  const nowEpochMs = parsedNowEpochMs ?? Date.now();
  const windowEndEpochMs = Math.floor(nowEpochMs / 1000) * 1000;
  const windowStartEpochMs = windowEndEpochMs - sinceDays * MS_PER_DAY;
  if (
    !Number.isFinite(windowStartEpochMs) ||
    Number.isNaN(new Date(windowStartEpochMs).getTime())
  ) {
    throw new Error(
      "CONTENT_VERIFICATION_SINCE_DAYS must be a positive integer within a representable date range.",
    );
  }

  return {
    basis: "since-days",
    mode: "changed",
    sinceDays,
    windowEnd: formatUtcSecondIso(windowEndEpochMs),
    windowStart: formatUtcSecondIso(windowStartEpochMs),
  };
}

function parseCommitHeader(token: string): ParsedGitCommit {
  const payload = token.slice(1);
  const firstSeparator = payload.indexOf("\x1f");
  const secondSeparator =
    firstSeparator === -1 ? -1 : payload.indexOf("\x1f", firstSeparator + 1);
  if (firstSeparator === -1 || secondSeparator === -1) {
    throw new Error("Malformed git log commit header.");
  }
  const sha = payload.slice(0, firstSeparator);
  const committedAt = payload.slice(firstSeparator + 1, secondSeparator);
  const rawSubject = payload.slice(secondSeparator + 1);
  if (!SHA_PATTERN.test(sha)) {
    throw new Error(`Malformed git log commit SHA '${sha}'.`);
  }
  if (parseIsoInstantEpochMs(committedAt) === undefined) {
    throw new Error(`Malformed git log commit timestamp '${committedAt}'.`);
  }
  return {
    committedAt,
    files: [],
    sha,
    subject: rawSubject.trim().length > 0 ? rawSubject : "(no subject)",
  };
}

function parseGitLogNameStatusZ(buffer: Buffer): ParsedGitCommit[] {
  if (buffer.length === 0) {
    return [];
  }
  const tokens = buffer.toString("utf8").split("\0");
  if (tokens.at(-1) === "") {
    tokens.pop();
  }

  const commits: ParsedGitCommit[] = [];
  let current: ParsedGitCommit | undefined;
  let expectingFirstDiffAfterHeader = false;
  let index = 0;

  while (index < tokens.length) {
    const token = tokens[index];
    if (token === undefined) {
      break;
    }
    if (token.startsWith("\x1e")) {
      current = parseCommitHeader(token);
      commits.push(current);
      expectingFirstDiffAfterHeader = true;
      index += 1;
      continue;
    }
    if (current === undefined) {
      throw new Error(
        `Unexpected git log output before commit header: '${token}'.`,
      );
    }
    const status =
      expectingFirstDiffAfterHeader && token.startsWith("\n")
        ? token.slice(1)
        : token;
    expectingFirstDiffAfterHeader = false;

    if (SINGLE_PATH_STATUS_PATTERN.test(status)) {
      const filePath = tokens[index + 1];
      if (filePath === undefined || filePath.length === 0) {
        throw new Error(
          `Truncated git log path record for status '${status}' in commit '${current.sha}'.`,
        );
      }
      current.files.push(filePath);
      index += 2;
      continue;
    }

    if (TWO_PATH_STATUS_PATTERN.test(status)) {
      const oldPath = tokens[index + 1];
      const newPath = tokens[index + 2];
      if (
        oldPath === undefined ||
        oldPath.length === 0 ||
        newPath === undefined ||
        newPath.length === 0
      ) {
        throw new Error(
          `Truncated git log two-path record for status '${status}' in commit '${current.sha}'.`,
        );
      }
      current.files.push(newPath);
      index += 3;
      continue;
    }

    throw new Error(
      `Unexpected git log --name-status -z status token '${status}' in commit '${current.sha}'.`,
    );
  }

  return commits;
}

function summarizeTargetChanges(
  targetCatalog: readonly VerificationTarget[],
  commits: readonly ParsedGitCommit[],
): TargetChangeSummary[] {
  const fileToTargetId = new Map<string, string>();
  for (const target of targetCatalog) {
    for (const filePath of target.files) {
      fileToTargetId.set(filePath, target.id);
    }
  }

  const byTargetId = new Map<
    string,
    {
      changedFiles: Set<string>;
      commitCount: number;
      commits: TargetChangeCommit[];
      seenCommitShas: Set<string>;
    }
  >();

  for (const commit of commits) {
    const matchedByTarget = new Map<string, string[]>();
    for (const filePath of commit.files) {
      const targetId = fileToTargetId.get(filePath);
      if (targetId === undefined) {
        continue;
      }
      const matchedFiles = matchedByTarget.get(targetId) ?? [];
      matchedFiles.push(filePath);
      matchedByTarget.set(targetId, matchedFiles);
    }

    for (const [targetId, matchedFiles] of matchedByTarget) {
      let summary = byTargetId.get(targetId);
      if (summary === undefined) {
        summary = {
          changedFiles: new Set<string>(),
          commitCount: 0,
          commits: [],
          seenCommitShas: new Set<string>(),
        };
        byTargetId.set(targetId, summary);
      }
      for (const filePath of matchedFiles) {
        summary.changedFiles.add(filePath);
      }
      if (!summary.seenCommitShas.has(commit.sha)) {
        summary.seenCommitShas.add(commit.sha);
        summary.commitCount += 1;
        if (summary.commits.length < MAX_RETAINED_COMMITS_PER_TARGET) {
          summary.commits.push({
            committedAt: commit.committedAt,
            sha: commit.sha,
            subject: commit.subject,
          });
        }
      }
    }
  }

  const summaries: TargetChangeSummary[] = [];
  for (const target of targetCatalog) {
    const summary = byTargetId.get(target.id);
    if (summary === undefined) {
      continue;
    }
    summaries.push({
      changedFiles: target.files.filter((filePath) =>
        summary.changedFiles.has(filePath),
      ),
      commitCount: summary.commitCount,
      commits: summary.commits,
      targetId: target.id,
    });
  }
  return summaries;
}

async function assertFullGitHistory(workspace: string): Promise<void> {
  const { stdout } = await executeFile(
    "git",
    ["rev-parse", "--is-shallow-repository"],
    { cwd: workspace },
  );
  if (stdout.trim() !== "false") {
    throw new Error(
      "Cannot select changed targets for document-quality from a shallow Git repository. Fetch full Git history (fetch-depth: 0).",
    );
  }
}

async function resolveAncestorBaseRevision(
  workspace: string,
  baseRef: string,
  headRevision: string,
): Promise<string> {
  let baseRevision: string;
  try {
    const { stdout } = await executeFile(
      "git",
      ["rev-parse", "--verify", "--end-of-options", `${baseRef}^{commit}`],
      { cwd: workspace },
    );
    baseRevision = stdout.trim();
  } catch (error) {
    throw new Error(
      `CONTENT_VERIFICATION_BASE_REF '${baseRef}' could not be resolved to a Git commit.`,
      { cause: error },
    );
  }
  if (!SHA_PATTERN.test(baseRevision)) {
    throw new Error(
      `CONTENT_VERIFICATION_BASE_REF '${baseRef}' did not resolve to a valid 40-character Git SHA.`,
    );
  }
  try {
    await executeFile(
      "git",
      ["merge-base", "--is-ancestor", baseRevision, headRevision],
      { cwd: workspace },
    );
  } catch (error) {
    const exitCode =
      typeof error === "object" && error !== null && "code" in error
        ? error.code
        : undefined;
    if (exitCode === 1) {
      throw new Error(
        `CONTENT_VERIFICATION_BASE_REF '${baseRef}' (${baseRevision}) is not an ancestor of HEAD (${headRevision}).`,
        { cause: error },
      );
    }
    throw new Error(
      `Failed to verify ancestry of CONTENT_VERIFICATION_BASE_REF '${baseRef}' (${baseRevision}).`,
      { cause: error },
    );
  }
  return baseRevision;
}

export async function resolveDocumentQualitySelection(
  workspace: string,
  revision: string,
  targetCatalog: readonly VerificationTarget[],
  request: DocumentQualitySelectionRequest,
): Promise<ResolvedDocumentQualitySelection> {
  if (request.mode === "all") {
    return { selection: { mode: "all" } };
  }

  await assertFullGitHistory(workspace);

  let selection: Exclude<DocumentQualitySelection, { mode: "all" }>;
  let rangeArgs: string[];
  if (request.basis === "base-ref") {
    const baseRevision = await resolveAncestorBaseRevision(
      workspace,
      request.baseRef,
      revision,
    );
    selection = {
      baseRef: request.baseRef,
      baseRevision,
      basis: "base-ref",
      mode: "changed",
    };
    if (baseRevision === revision) {
      return { selection, targetChanges: [] };
    }
    rangeArgs = [`${baseRevision}..${revision}`];
  } else {
    selection = {
      basis: "since-days",
      mode: "changed",
      sinceDays: request.sinceDays,
      windowEnd: request.windowEnd,
      windowStart: request.windowStart,
    };
    rangeArgs = [`--since=${request.windowStart}`, revision];
  }

  const { stdout } = await executeFile(
    "git",
    [
      "log",
      "--first-parent",
      "-m",
      "--root",
      "-M",
      "-C",
      "--diff-filter=AMRC",
      "--name-status",
      "-z",
      "--format=tformat:%x1e%H%x1f%cI%x1f%s",
      ...rangeArgs,
    ],
    {
      cwd: workspace,
      encoding: "buffer",
      maxBuffer: GIT_LOG_MAX_BUFFER_BYTES,
    },
  );

  const commits = parseGitLogNameStatusZ(stdout);
  return {
    selection,
    targetChanges: summarizeTargetChanges(targetCatalog, commits),
  };
}

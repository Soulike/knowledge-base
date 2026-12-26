import { execFile } from "node:child_process";
import { lstat } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";

import { agentDocumentByteLimit } from "../check-agent-doc-size/check.ts";
import type { VerificationTarget } from "../verification-target-catalog/types.ts";
import {
  parseIsoInstantEpochMs,
  type DocumentQualityChangedSelection,
  type TargetChangeCommit,
  type TargetChangeSummary,
} from "./manifest-validation.ts";

const executeFile = promisify(execFile);

const DEFAULT_SINCE_DAYS = 8;
const DEFAULT_MAX_FILES = 10;
const MIN_SIZE_PRESSURE_RATIO = 0.85;
const MAX_RETAINED_COMMITS_PER_TARGET = 20;
const MS_PER_DAY = 86_400_000;
const GIT_LOG_MAX_BUFFER_BYTES = 64 * 1024 * 1024;
const POSITIVE_INTEGER_PATTERN = /^[1-9]\d*$/u;
const SHA_PATTERN = /^[0-9a-f]{40}$/u;
const NUMSTAT_PATTERN = /^(\d+|-)\t(\d+|-)\t(.*)$/su;

export type DocumentQualitySelectionRequest =
  | { mode: "all" }
  | ({ maxFiles: number; mode: "changed" } & (
      | { baseRef: string; basis: "base-ref" }
      | {
          basis: "since-days";
          sinceDays: number;
          windowEnd: string;
          windowStart: string;
        }
    ));

export type ResolvedDocumentQualitySelection =
  | { selection: { mode: "all" } }
  | {
      selection: DocumentQualityChangedSelection;
      targetChanges: TargetChangeSummary[];
    };

type FileDelta = {
  filePath: string;
  changedLines: number;
};

type ParsedGitCommit = TargetChangeCommit & {
  fileDeltas: FileDelta[];
};

function optionalTrimmed(
  env: Readonly<Record<string, string | undefined>>,
  name: string,
): string {
  return env[name]?.trim() ?? "";
}

function parseOptionalPositiveInteger(
  raw: string,
  name: string,
  defaultValue: number,
): number {
  if (raw.length === 0) {
    return defaultValue;
  }
  const value = Number(raw);
  if (!POSITIVE_INTEGER_PATTERN.test(raw) || !Number.isSafeInteger(value)) {
    throw new Error(`${name} must be a positive integer.`);
  }
  return value;
}

function formatUtcSecondIso(epochMs: number): string {
  return new Date(epochMs).toISOString().replace(/\.000Z$/u, "Z");
}

export function parseDocumentQualitySelectionRequest(
  env: Readonly<Record<string, string | undefined>>,
): DocumentQualitySelectionRequest {
  const modeRaw = optionalTrimmed(env, "DOCUMENT_QUALITY_SELECTION_MODE");
  const sinceDaysRaw = optionalTrimmed(env, "DOCUMENT_QUALITY_SINCE_DAYS");
  const baseRefRaw = optionalTrimmed(env, "DOCUMENT_QUALITY_BASE_REF");
  const maxFilesRaw = optionalTrimmed(env, "DOCUMENT_QUALITY_MAX_FILES");
  const nowRaw = optionalTrimmed(env, "DOCUMENT_QUALITY_NOW");

  let parsedNowEpochMs: number | undefined;
  if (nowRaw.length > 0) {
    parsedNowEpochMs = parseIsoInstantEpochMs(nowRaw);
    if (parsedNowEpochMs === undefined) {
      throw new Error(
        "DOCUMENT_QUALITY_NOW must be a valid ISO-8601 timestamp with UTC offset.",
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
      "DOCUMENT_QUALITY_SELECTION_MODE must be 'changed' or 'all'.",
    );
  }

  if (mode === "all") {
    if (maxFilesRaw.length > 0) {
      throw new Error(
        "DOCUMENT_QUALITY_SELECTION_MODE=all cannot be combined with DOCUMENT_QUALITY_MAX_FILES.",
      );
    }
    if (sinceDaysRaw.length > 0 || baseRefRaw.length > 0) {
      throw new Error(
        "DOCUMENT_QUALITY_SELECTION_MODE=all cannot be combined with DOCUMENT_QUALITY_SINCE_DAYS or DOCUMENT_QUALITY_BASE_REF.",
      );
    }
    return { mode: "all" };
  }

  if (sinceDaysRaw.length > 0 && baseRefRaw.length > 0) {
    throw new Error(
      "DOCUMENT_QUALITY_SINCE_DAYS and DOCUMENT_QUALITY_BASE_REF cannot be set together.",
    );
  }

  const maxFiles = parseOptionalPositiveInteger(
    maxFilesRaw,
    "DOCUMENT_QUALITY_MAX_FILES",
    DEFAULT_MAX_FILES,
  );
  if (baseRefRaw.length > 0) {
    return {
      baseRef: baseRefRaw,
      basis: "base-ref",
      maxFiles,
      mode: "changed",
    };
  }

  const sinceDays = parseOptionalPositiveInteger(
    sinceDaysRaw,
    "DOCUMENT_QUALITY_SINCE_DAYS",
    DEFAULT_SINCE_DAYS,
  );

  const nowEpochMs = parsedNowEpochMs ?? Date.now();
  const windowEndEpochMs = Math.floor(nowEpochMs / 1000) * 1000;
  const windowStartEpochMs = windowEndEpochMs - sinceDays * MS_PER_DAY;
  if (
    !Number.isFinite(windowStartEpochMs) ||
    windowStartEpochMs < 0 ||
    windowStartEpochMs >= windowEndEpochMs ||
    Number.isNaN(new Date(windowStartEpochMs).getTime())
  ) {
    throw new Error(
      "DOCUMENT_QUALITY_SINCE_DAYS must be a positive integer within a representable date range.",
    );
  }

  const windowEnd = formatUtcSecondIso(windowEndEpochMs);
  const windowStart = formatUtcSecondIso(windowStartEpochMs);
  if (
    parseIsoInstantEpochMs(windowStart) === undefined ||
    parseIsoInstantEpochMs(windowEnd) === undefined
  ) {
    throw new Error(
      "DOCUMENT_QUALITY_SINCE_DAYS must be a positive integer within a representable date range.",
    );
  }

  return {
    basis: "since-days",
    maxFiles,
    mode: "changed",
    sinceDays,
    windowEnd,
    windowStart,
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
    fileDeltas: [],
    sha,
    subject: rawSubject.trim().length > 0 ? rawSubject : "(no subject)",
  };
}

function parseGitLogNumstatZ(buffer: Buffer): ParsedGitCommit[] {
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
    const numstat =
      expectingFirstDiffAfterHeader && token.startsWith("\n")
        ? token.slice(1)
        : token;
    expectingFirstDiffAfterHeader = false;
    const [, insertions, deletions, path] = NUMSTAT_PATTERN.exec(numstat) ?? [];
    if (
      insertions === undefined ||
      deletions === undefined ||
      path === undefined
    ) {
      throw new Error(
        `Malformed git log --numstat -z record in commit '${current.sha}'.`,
      );
    }

    const changedLines =
      insertions === "-" && deletions === "-"
        ? 0
        : Number(insertions) + Number(deletions);
    if (!Number.isSafeInteger(changedLines)) {
      throw new Error(
        `Invalid git log line counts in commit '${current.sha}'.`,
      );
    }

    let filePath = path;
    index += 1;
    if (path === "") {
      // With -z, renames and copies put both paths in separate NUL fields.
      const oldPath = tokens[index];
      const newPath = tokens[index + 1];
      if (!oldPath || !newPath) {
        throw new Error(
          `Truncated git log rename or copy in commit '${current.sha}'.`,
        );
      }
      filePath = newPath;
      index += 2;
    }
    if (changedLines > 0) {
      current.fileDeltas.push({ filePath, changedLines });
    }
  }

  return commits;
}

type FileChurn = {
  targetId: string;
  changedLines: number;
  commitCount: number;
};

function collectFileChurn(
  targetCatalog: readonly VerificationTarget[],
  commits: readonly ParsedGitCommit[],
): Map<string, FileChurn> {
  const targetIdByFile = new Map(
    targetCatalog.flatMap((target) =>
      target.files.map((filePath) => [filePath, target.id] as const),
    ),
  );
  const churnByFile = new Map<string, FileChurn>();
  for (const { fileDeltas } of commits) {
    for (const { filePath, changedLines } of fileDeltas) {
      const targetId = targetIdByFile.get(filePath);
      if (targetId === undefined) {
        continue;
      }
      const churn = churnByFile.get(filePath) ?? {
        targetId,
        changedLines: 0,
        commitCount: 0,
      };
      churn.changedLines += changedLines;
      churn.commitCount += 1;
      churnByFile.set(filePath, churn);
    }
  }
  return churnByFile;
}

async function liveSizeRatio(
  workspace: string,
  filePath: string,
): Promise<number> {
  const limit = agentDocumentByteLimit(filePath);
  if (limit === undefined) {
    return 0;
  }
  const stats = await lstat(join(workspace, filePath));
  return stats.isFile() ? stats.size / limit : 0;
}

async function rankAdmittedFiles(
  workspace: string,
  churnByFile: ReadonlyMap<string, FileChurn>,
) {
  const admitted: (FileChurn & { filePath: string; sizeRatio: number })[] = [];
  for (const [filePath, churn] of churnByFile) {
    const sizeRatio = await liveSizeRatio(workspace, filePath);
    if (
      churn.changedLines >= 50 ||
      (churn.commitCount >= 2 && churn.changedLines >= 20) ||
      sizeRatio >= MIN_SIZE_PRESSURE_RATIO
    ) {
      admitted.push({ ...churn, filePath, sizeRatio });
    }
  }
  return admitted.sort(
    (left, right) =>
      right.commitCount - left.commitCount ||
      right.changedLines - left.changedLines ||
      right.sizeRatio - left.sizeRatio ||
      (left.filePath < right.filePath
        ? -1
        : Number(left.filePath > right.filePath)),
  );
}

function summarizeTargetChanges(
  targetCatalog: readonly VerificationTarget[],
  commits: readonly ParsedGitCommit[],
  selectedTargetByFile: ReadonlyMap<string, string>,
): TargetChangeSummary[] {
  const byTargetId = new Map<
    string,
    Omit<TargetChangeSummary, "changedFiles" | "targetId"> & {
      changedFiles: Set<string>;
    }
  >();

  for (const { fileDeltas, ...commit } of commits) {
    const targetsTouched = new Set<string>();
    for (const { filePath, changedLines } of fileDeltas) {
      const targetId = selectedTargetByFile.get(filePath);
      if (targetId === undefined) {
        continue;
      }
      let summary = byTargetId.get(targetId);
      if (summary === undefined) {
        summary = {
          changedFiles: new Set<string>(),
          changedLines: 0,
          commitCount: 0,
          commits: [],
        };
        byTargetId.set(targetId, summary);
      }
      summary.changedFiles.add(filePath);
      summary.changedLines += changedLines;
      if (!targetsTouched.has(targetId)) {
        targetsTouched.add(targetId);
        summary.commitCount += 1;
        if (summary.commits.length < MAX_RETAINED_COMMITS_PER_TARGET) {
          summary.commits.push(commit);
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
      changedLines: summary.changedLines,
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

async function resolveFirstParentBaseRevision(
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
      `DOCUMENT_QUALITY_BASE_REF '${baseRef}' could not be resolved to a Git commit.`,
      { cause: error },
    );
  }
  if (!SHA_PATTERN.test(baseRevision)) {
    throw new Error(
      `DOCUMENT_QUALITY_BASE_REF '${baseRef}' did not resolve to a valid 40-character Git SHA.`,
    );
  }
  let firstParentOutput: string;
  try {
    const { stdout } = await executeFile(
      "git",
      ["rev-list", "--first-parent", headRevision],
      {
        cwd: workspace,
        maxBuffer: GIT_LOG_MAX_BUFFER_BYTES,
      },
    );
    firstParentOutput = stdout;
  } catch (error) {
    throw new Error(
      `Failed to verify first-parent ancestry of DOCUMENT_QUALITY_BASE_REF '${baseRef}' (${baseRevision}).`,
      { cause: error },
    );
  }
  const firstParentLineage = new Set(
    firstParentOutput
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 0),
  );
  if (!firstParentLineage.has(baseRevision)) {
    throw new Error(
      `DOCUMENT_QUALITY_BASE_REF '${baseRef}' (${baseRevision}) is not a first-parent ancestor of HEAD (${headRevision}).`,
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

  const basis =
    request.basis === "base-ref"
      ? {
          ...request,
          baseRevision: await resolveFirstParentBaseRevision(
            workspace,
            request.baseRef,
            revision,
          ),
        }
      : request;
  if (basis.basis === "base-ref" && basis.baseRevision === revision) {
    return {
      selection: { ...basis, admittedFileCount: 0, selectedFileCount: 0 },
      targetChanges: [],
    };
  }
  const rangeArgs =
    basis.basis === "base-ref"
      ? [`${basis.baseRevision}..${revision}`]
      : [
          `--since-as-filter=${basis.windowStart}`,
          `--until=${basis.windowEnd}`,
          revision,
        ];

  const { stdout } = await executeFile(
    "git",
    [
      "log",
      "--first-parent",
      "--diff-merges=first-parent",
      "--root",
      "-M",
      "-C",
      "--find-copies-harder",
      "--no-ext-diff",
      "--no-textconv",
      "--diff-filter=AMRC",
      "--numstat",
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

  const commits = parseGitLogNumstatZ(stdout);
  const admitted = await rankAdmittedFiles(
    workspace,
    collectFileChurn(targetCatalog, commits),
  );
  const selectedTargetByFile = new Map(
    admitted
      .slice(0, request.maxFiles)
      .map(({ filePath, targetId }) => [filePath, targetId]),
  );
  return {
    selection: {
      ...basis,
      admittedFileCount: admitted.length,
      selectedFileCount: selectedTargetByFile.size,
    },
    targetChanges: summarizeTargetChanges(
      targetCatalog,
      commits,
      selectedTargetByFile,
    ),
  };
}

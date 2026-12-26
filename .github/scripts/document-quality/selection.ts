import { execFile } from "node:child_process";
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

export const DOCUMENT_QUALITY_SELECTION_ENV = {
  baseRef: "DOCUMENT_QUALITY_BASE_REF",
  maxFiles: "DOCUMENT_QUALITY_MAX_FILES",
  now: "DOCUMENT_QUALITY_NOW",
  selectionMode: "DOCUMENT_QUALITY_SELECTION_MODE",
  sinceDays: "DOCUMENT_QUALITY_SINCE_DAYS",
} as const;

const DEFAULT_SINCE_DAYS = 8;
const DEFAULT_MAX_FILES = 10;
const MIN_SIZE_PRESSURE_RATIO = 0.85;
const MAX_RETAINED_COMMITS_PER_TARGET = 20;
const MS_PER_DAY = 86_400_000;
const GIT_LOG_MAX_BUFFER_BYTES = 64 * 1024 * 1024;
const POSITIVE_INTEGER_PATTERN = /^[1-9]\d*$/u;
const SHA_PATTERN = /^[0-9a-f]{40}$/u;
const RAW_DIFF_HEADER_PATTERN =
  /^:[0-7]{6} [0-7]{6} [0-9a-f]+ [0-9a-f]+ ([AM]|R\d{1,3}|C\d{1,3})$/u;
const NUMSTAT_PATTERN = /^(\d+|-)\t(\d+|-)\t(.*)$/su;
const LS_TREE_ENTRY_PATTERN =
  /^([0-7]{6}) (blob|tree|commit) ([0-9a-f]{40,64}) +(-|\d+)\t(.*)$/su;
const REGULAR_FILE_MODES = new Set(["100644", "100755"]);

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

type GitFileStatus = "A" | "M" | "R" | "C";

type ParsedGitFileChange = {
  changedLines: number;
  filePath: string;
  oldPath?: string;
  status: GitFileStatus;
};

type ParsedGitCommit = TargetChangeCommit & {
  fileChanges: ParsedGitFileChange[];
};

type FileDelta = {
  filePath: string;
  changedLines: number;
};

type AttributedGitCommit = TargetChangeCommit & {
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
  const modeRaw = optionalTrimmed(
    env,
    DOCUMENT_QUALITY_SELECTION_ENV.selectionMode,
  );
  const sinceDaysRaw = optionalTrimmed(
    env,
    DOCUMENT_QUALITY_SELECTION_ENV.sinceDays,
  );
  const baseRefRaw = optionalTrimmed(
    env,
    DOCUMENT_QUALITY_SELECTION_ENV.baseRef,
  );
  const maxFilesRaw = optionalTrimmed(
    env,
    DOCUMENT_QUALITY_SELECTION_ENV.maxFiles,
  );
  const nowRaw = optionalTrimmed(env, DOCUMENT_QUALITY_SELECTION_ENV.now);

  let parsedNowEpochMs: number | undefined;
  if (nowRaw.length > 0) {
    parsedNowEpochMs = parseIsoInstantEpochMs(nowRaw);
    if (parsedNowEpochMs === undefined) {
      throw new Error(
        `${DOCUMENT_QUALITY_SELECTION_ENV.now} must be a valid ISO-8601 timestamp with UTC offset.`,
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
      `${DOCUMENT_QUALITY_SELECTION_ENV.selectionMode} must be 'changed' or 'all'.`,
    );
  }

  if (mode === "all") {
    if (maxFilesRaw.length > 0) {
      throw new Error(
        `${DOCUMENT_QUALITY_SELECTION_ENV.selectionMode}=all cannot be combined with ${DOCUMENT_QUALITY_SELECTION_ENV.maxFiles}.`,
      );
    }
    if (sinceDaysRaw.length > 0 || baseRefRaw.length > 0) {
      throw new Error(
        `${DOCUMENT_QUALITY_SELECTION_ENV.selectionMode}=all cannot be combined with ${DOCUMENT_QUALITY_SELECTION_ENV.sinceDays} or ${DOCUMENT_QUALITY_SELECTION_ENV.baseRef}.`,
      );
    }
    return { mode: "all" };
  }

  if (sinceDaysRaw.length > 0 && baseRefRaw.length > 0) {
    throw new Error(
      `${DOCUMENT_QUALITY_SELECTION_ENV.sinceDays} and ${DOCUMENT_QUALITY_SELECTION_ENV.baseRef} cannot be set together.`,
    );
  }

  const maxFiles = parseOptionalPositiveInteger(
    maxFilesRaw,
    DOCUMENT_QUALITY_SELECTION_ENV.maxFiles,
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
    DOCUMENT_QUALITY_SELECTION_ENV.sinceDays,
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
      `${DOCUMENT_QUALITY_SELECTION_ENV.sinceDays} must be a positive integer within a representable date range.`,
    );
  }

  const windowEnd = formatUtcSecondIso(windowEndEpochMs);
  const windowStart = formatUtcSecondIso(windowStartEpochMs);
  if (
    parseIsoInstantEpochMs(windowStart) === undefined ||
    parseIsoInstantEpochMs(windowEnd) === undefined
  ) {
    throw new Error(
      `${DOCUMENT_QUALITY_SELECTION_ENV.sinceDays} must be a positive integer within a representable date range.`,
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
    fileChanges: [],
    sha,
    subject: rawSubject.trim().length > 0 ? rawSubject : "(no subject)",
  };
}

function parseGitLogRawNumstatZ(buffer: Buffer): ParsedGitCommit[] {
  if (buffer.length === 0) {
    return [];
  }
  const tokens = buffer.toString("utf8").split("\0");
  if (tokens.at(-1) === "") {
    tokens.pop();
  }

  const commits: ParsedGitCommit[] = [];
  let index = 0;

  while (index < tokens.length) {
    const headerToken = tokens[index];
    if (headerToken === undefined) {
      break;
    }
    if (!headerToken.startsWith("\x1e")) {
      throw new Error(
        `Unexpected git log output before commit header: '${headerToken}'.`,
      );
    }
    const current = parseCommitHeader(headerToken);
    commits.push(current);
    index += 1;

    const rawEntries: {
      filePath: string;
      oldPath?: string;
      status: GitFileStatus;
    }[] = [];
    let expectingFirstDiffAfterHeader = true;

    while (index < tokens.length) {
      const token = tokens[index];
      if (token === undefined || token.startsWith("\x1e")) {
        break;
      }
      const candidate =
        expectingFirstDiffAfterHeader && token.startsWith("\n")
          ? token.slice(1)
          : token;
      const rawMatch = RAW_DIFF_HEADER_PATTERN.exec(candidate);
      if (rawMatch === null) {
        break;
      }
      expectingFirstDiffAfterHeader = false;
      const statusCode = rawMatch[1];
      if (statusCode === undefined) {
        throw new Error(
          `Malformed git log --raw status in commit '${current.sha}'.`,
        );
      }
      const status = statusCode[0] as GitFileStatus;
      index += 1;
      if (status === "R" || status === "C") {
        const oldPath = tokens[index];
        const newPath = tokens[index + 1];
        if (!oldPath || !newPath) {
          throw new Error(
            `Truncated git log --raw rename or copy in commit '${current.sha}'.`,
          );
        }
        rawEntries.push({ filePath: newPath, oldPath, status });
        index += 2;
      } else {
        const filePath = tokens[index];
        if (!filePath) {
          throw new Error(
            `Truncated git log --raw path in commit '${current.sha}'.`,
          );
        }
        rawEntries.push({ filePath, status });
        index += 1;
      }
    }

    for (const raw of rawEntries) {
      const numstatToken = tokens[index];
      if (numstatToken === undefined) {
        throw new Error(
          `Missing git log --numstat record in commit '${current.sha}'.`,
        );
      }
      const [, insertions, deletions, path] =
        NUMSTAT_PATTERN.exec(numstatToken) ?? [];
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

      index += 1;
      if (raw.status === "R" || raw.status === "C") {
        const oldPath = tokens[index];
        const newPath = tokens[index + 1];
        if (
          path !== "" ||
          oldPath !== raw.oldPath ||
          newPath !== raw.filePath
        ) {
          throw new Error(
            `Mismatched git log --raw/--numstat rename or copy in commit '${current.sha}'.`,
          );
        }
        index += 2;
      } else if (path !== raw.filePath) {
        throw new Error(
          `Mismatched git log --raw/--numstat path in commit '${current.sha}'.`,
        );
      }

      current.fileChanges.push(
        raw.oldPath !== undefined
          ? {
              changedLines,
              filePath: raw.filePath,
              oldPath: raw.oldPath,
              status: raw.status,
            }
          : {
              changedLines,
              filePath: raw.filePath,
              status: raw.status,
            },
      );
    }

    const nextToken = tokens[index];
    if (nextToken !== undefined && !nextToken.startsWith("\x1e")) {
      throw new Error(
        `Unexpected trailing git log record '${nextToken}' in commit '${current.sha}'.`,
      );
    }
  }

  return commits;
}

function attributeCommitsToLiveCatalogPaths(
  targetCatalog: readonly VerificationTarget[],
  commits: readonly ParsedGitCommit[],
): AttributedGitCommit[] {
  const livePathByPath = new Map(
    targetCatalog.flatMap((target) =>
      target.files.map((filePath) => [filePath, filePath] as const),
    ),
  );
  const attributed: AttributedGitCommit[] = [];

  for (const { fileChanges, ...commit } of commits) {
    const fileDeltas: FileDelta[] = [];
    let hasPathTransition = false;

    for (const { changedLines, filePath, status } of fileChanges) {
      if (status !== "M") {
        hasPathTransition = true;
      }
      if (changedLines <= 0) {
        continue;
      }
      const livePath = livePathByPath.get(filePath);
      if (livePath !== undefined) {
        fileDeltas.push({ changedLines, filePath: livePath });
      }
    }

    if (fileDeltas.length > 0) {
      attributed.push({ ...commit, fileDeltas });
    }

    if (!hasPathTransition) {
      continue;
    }

    // Snapshot pre-commit mappings so atomic swaps or rename+add in one commit resolve cleanly.
    const previousLivePathByPath = new Map(livePathByPath);
    for (const { filePath, status } of fileChanges) {
      if (status === "A" || status === "C" || status === "R") {
        livePathByPath.delete(filePath);
      }
    }
    for (const { filePath, oldPath, status } of fileChanges) {
      if (status !== "R" || oldPath === undefined) {
        continue;
      }
      const livePath = previousLivePathByPath.get(filePath);
      if (livePath !== undefined) {
        livePathByPath.set(oldPath, livePath);
      }
    }
  }

  return attributed;
}

type FileChurn = {
  targetId: string;
  changedLines: number;
  commitCount: number;
};

function collectFileChurn(
  targetCatalog: readonly VerificationTarget[],
  commits: readonly AttributedGitCommit[],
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

async function readRegularFileBlobSizes(
  workspace: string,
  revision: string,
  filePaths: readonly string[],
): Promise<Map<string, number>> {
  const sizes = new Map<string, number>();
  if (filePaths.length === 0) {
    return sizes;
  }

  const { stdout } = await executeFile(
    "git",
    [
      "--literal-pathspecs",
      "ls-tree",
      "-l",
      "-z",
      revision,
      "--",
      ...filePaths,
    ],
    {
      cwd: workspace,
      encoding: "buffer",
      maxBuffer: GIT_LOG_MAX_BUFFER_BYTES,
    },
  );
  if (stdout.length === 0) {
    return sizes;
  }

  const records = stdout.toString("utf8").split("\0");
  if (records.at(-1) === "") {
    records.pop();
  }
  for (const record of records) {
    const match = LS_TREE_ENTRY_PATTERN.exec(record);
    if (match === null) {
      throw new Error(
        `Malformed git ls-tree -l -z record at revision '${revision}'.`,
      );
    }
    const [, mode, type, , sizeText, filePath] = match;
    if (
      mode === undefined ||
      type === undefined ||
      sizeText === undefined ||
      filePath === undefined
    ) {
      throw new Error(
        `Malformed git ls-tree -l -z record at revision '${revision}'.`,
      );
    }
    if (type !== "blob" || !REGULAR_FILE_MODES.has(mode)) {
      continue;
    }
    const byteSize = Number(sizeText);
    if (!Number.isSafeInteger(byteSize) || byteSize < 0) {
      throw new Error(
        `Invalid git ls-tree blob size for '${filePath}' at revision '${revision}'.`,
      );
    }
    sizes.set(filePath, byteSize);
  }

  return sizes;
}

async function rankAdmittedFiles(
  workspace: string,
  revision: string,
  churnByFile: ReadonlyMap<string, FileChurn>,
) {
  const limitByFile = new Map<string, number>();
  for (const filePath of churnByFile.keys()) {
    const limit = agentDocumentByteLimit(filePath);
    if (limit !== undefined) {
      limitByFile.set(filePath, limit);
    }
  }
  const blobSizes = await readRegularFileBlobSizes(workspace, revision, [
    ...limitByFile.keys(),
  ]);

  const admitted: (FileChurn & { filePath: string; sizeRatio: number })[] = [];
  for (const [filePath, churn] of churnByFile) {
    const limit = limitByFile.get(filePath);
    const blobSize = limit === undefined ? undefined : blobSizes.get(filePath);
    const sizeRatio =
      limit !== undefined && blobSize !== undefined ? blobSize / limit : 0;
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
  commits: readonly AttributedGitCommit[],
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
      `${DOCUMENT_QUALITY_SELECTION_ENV.baseRef} '${baseRef}' could not be resolved to a Git commit.`,
      { cause: error },
    );
  }
  if (!SHA_PATTERN.test(baseRevision)) {
    throw new Error(
      `${DOCUMENT_QUALITY_SELECTION_ENV.baseRef} '${baseRef}' did not resolve to a valid 40-character Git SHA.`,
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
      `Failed to verify first-parent ancestry of ${DOCUMENT_QUALITY_SELECTION_ENV.baseRef} '${baseRef}' (${baseRevision}).`,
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
      `${DOCUMENT_QUALITY_SELECTION_ENV.baseRef} '${baseRef}' (${baseRevision}) is not a first-parent ancestor of HEAD (${headRevision}).`,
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

  const resolvedRequest =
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
  if (
    resolvedRequest.basis === "base-ref" &&
    resolvedRequest.baseRevision === revision
  ) {
    return {
      selection: {
        ...resolvedRequest,
        admittedFileCount: 0,
        selectedFileCount: 0,
      },
      targetChanges: [],
    };
  }
  const rangeArgs =
    resolvedRequest.basis === "base-ref"
      ? [`${resolvedRequest.baseRevision}..${revision}`]
      : [
          `--since-as-filter=${resolvedRequest.windowStart}`,
          `--until=${resolvedRequest.windowEnd}`,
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
      "--raw",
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

  const commits = attributeCommitsToLiveCatalogPaths(
    targetCatalog,
    parseGitLogRawNumstatZ(stdout),
  );
  const admitted = await rankAdmittedFiles(
    workspace,
    revision,
    collectFileChurn(targetCatalog, commits),
  );
  const selectedTargetByFile = new Map(
    admitted
      .slice(0, request.maxFiles)
      .map(({ filePath, targetId }) => [filePath, targetId]),
  );
  return {
    selection: {
      ...resolvedRequest,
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

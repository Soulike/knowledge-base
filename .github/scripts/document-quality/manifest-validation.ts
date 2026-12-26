import type { FindingClassification } from "../verification-finding-reducer/finding-events.ts";
import {
  parseJsonObject,
  parseNonEmptyExactReviewTargetIds,
  parseNonEmptyString,
  parseRevision,
  parseSha,
  parseTargetCatalog,
  requireExactKeys,
  type JsonObject,
} from "../verification-target-catalog/target-validation.ts";
import type { VerificationTarget } from "../verification-target-catalog/types.ts";

const ERROR_PREFIX = "Document quality manifest";
const ISO_INSTANT_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|([+-])(\d{2}):(\d{2}))$/u;
const FILE_SELECTION_KEYS = [
  "admittedFileCount",
  "maxFiles",
  "selectedFileCount",
];

export const DOCUMENT_QUALITY_SCOPE = "document-quality";
export const DOCUMENT_QUALITY_WORKFLOW = "verify-document-quality";
export const DOCUMENT_QUALITY_SCOPE_NAME = "document quality";
export const DOCUMENT_QUALITY_FINDING_HEADING = "Document quality finding";
export const DOCUMENT_QUALITY_MANIFEST_FILENAME =
  "document-quality-targets.json";
export const DOCUMENT_QUALITY_ALLOWED_CLASSIFICATIONS = [
  "modification-required",
] as const satisfies readonly FindingClassification[];

export type TargetChangeCommit = {
  committedAt: string;
  sha: string;
  subject: string;
};

export type TargetChangeSummary = {
  changedFiles: string[];
  changedLines: number;
  commitCount: number;
  commits: TargetChangeCommit[];
  targetId: string;
};

export type DocumentQualityAllSelection = {
  mode: "all";
};

type FileSelectionMetadata = {
  admittedFileCount: number;
  maxFiles: number;
  selectedFileCount: number;
};

export type DocumentQualityWindowSelection = FileSelectionMetadata & {
  basis: "since-days";
  mode: "changed";
  sinceDays: number;
  windowEnd: string;
  windowStart: string;
};

export type DocumentQualityBaseRefSelection = FileSelectionMetadata & {
  baseRef: string;
  baseRevision: string;
  basis: "base-ref";
  mode: "changed";
};

export type DocumentQualityChangedSelection =
  DocumentQualityBaseRefSelection | DocumentQualityWindowSelection;

export type DocumentQualitySelection =
  DocumentQualityAllSelection | DocumentQualityChangedSelection;

export type DocumentQualityManifest =
  | {
      revision: string;
      reviewTargetIds: string[];
      scope: typeof DOCUMENT_QUALITY_SCOPE;
      selection: DocumentQualityAllSelection;
      targetCatalog: VerificationTarget[];
    }
  | {
      revision: string;
      reviewTargetIds: string[];
      scope: typeof DOCUMENT_QUALITY_SCOPE;
      selection: DocumentQualityChangedSelection;
      targetCatalog: VerificationTarget[];
      targetChanges: TargetChangeSummary[];
    };

function fail(message: string): never {
  throw new Error(`${ERROR_PREFIX}: ${message}`);
}

export function parsePositiveSafeInteger(
  value: unknown,
  description: string,
): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 1) {
    fail(`${description} must be a positive safe integer.`);
  }
  return value;
}

function parseNonNegativeSafeInteger(
  value: unknown,
  description: string,
): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    fail(`${description} must be a non-negative safe integer.`);
  }
  return value;
}

export function parseIsoInstantEpochMs(value: string): number | undefined {
  const match = ISO_INSTANT_PATTERN.exec(value);
  if (match === null) {
    return undefined;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);
  const millisecond =
    match[7] !== undefined ? Number(match[7].padEnd(3, "0")) : 0;
  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour > 23 ||
    minute > 59 ||
    second > 59
  ) {
    return undefined;
  }
  let offsetTotalMinutes = 0;
  if (match[8] !== "Z") {
    const offsetHours = Number(match[10]);
    const offsetMinutes = Number(match[11]);
    if (offsetHours > 23 || offsetMinutes > 59) {
      return undefined;
    }
    const sign = match[9] === "+" ? 1 : -1;
    offsetTotalMinutes = sign * (offsetHours * 60 + offsetMinutes);
  }
  const utcWall = new Date(0);
  utcWall.setUTCFullYear(year, month - 1, day);
  utcWall.setUTCHours(hour, minute, second, millisecond);
  if (
    utcWall.getUTCFullYear() !== year ||
    utcWall.getUTCMonth() !== month - 1 ||
    utcWall.getUTCDate() !== day ||
    utcWall.getUTCHours() !== hour ||
    utcWall.getUTCMinutes() !== minute ||
    utcWall.getUTCSeconds() !== second ||
    utcWall.getUTCMilliseconds() !== millisecond
  ) {
    return undefined;
  }
  const epochMs = utcWall.getTime() - offsetTotalMinutes * 60_000;
  return Number.isFinite(epochMs) ? epochMs : undefined;
}

export function parseIsoInstant(
  value: unknown,
  description: string,
): { epochMs: number; raw: string } {
  const raw = parseNonEmptyString(value, description, ERROR_PREFIX);
  const epochMs = parseIsoInstantEpochMs(raw);
  if (epochMs === undefined) {
    fail(`${description} must be a valid ISO-8601 timestamp with UTC offset.`);
  }
  return { epochMs, raw };
}

function parseFileSelectionMetadata(
  selection: JsonObject,
): FileSelectionMetadata {
  const admittedFileCount = parseNonNegativeSafeInteger(
    selection.admittedFileCount,
    "manifest selection admittedFileCount",
  );
  const maxFiles = parsePositiveSafeInteger(
    selection.maxFiles,
    "manifest selection maxFiles",
  );
  const selectedFileCount = parseNonNegativeSafeInteger(
    selection.selectedFileCount,
    "manifest selection selectedFileCount",
  );
  if (selectedFileCount !== Math.min(admittedFileCount, maxFiles)) {
    fail(
      "manifest selection selectedFileCount must equal the smaller of admittedFileCount and maxFiles.",
    );
  }
  return { admittedFileCount, maxFiles, selectedFileCount };
}

function parseSelection(value: unknown): DocumentQualitySelection {
  const selection = parseJsonObject(value, "manifest selection", ERROR_PREFIX);
  if (selection.mode === "all") {
    requireExactKeys(selection, ["mode"], "manifest selection", ERROR_PREFIX);
    return { mode: "all" };
  }
  if (selection.mode !== "changed") {
    fail("manifest selection mode must be 'changed' or 'all'.");
  }
  if (selection.basis === "since-days") {
    requireExactKeys(
      selection,
      [
        ...FILE_SELECTION_KEYS,
        "basis",
        "mode",
        "sinceDays",
        "windowEnd",
        "windowStart",
      ],
      "manifest selection",
      ERROR_PREFIX,
    );
    const sinceDays = parsePositiveSafeInteger(
      selection.sinceDays,
      "manifest selection sinceDays",
    );
    const windowStart = parseIsoInstant(
      selection.windowStart,
      "manifest selection windowStart",
    );
    const windowEnd = parseIsoInstant(
      selection.windowEnd,
      "manifest selection windowEnd",
    );
    if (windowStart.epochMs >= windowEnd.epochMs) {
      fail("manifest selection windowStart must precede windowEnd.");
    }
    return {
      ...parseFileSelectionMetadata(selection),
      basis: "since-days",
      mode: "changed",
      sinceDays,
      windowEnd: windowEnd.raw,
      windowStart: windowStart.raw,
    };
  }
  if (selection.basis === "base-ref") {
    requireExactKeys(
      selection,
      [...FILE_SELECTION_KEYS, "baseRef", "baseRevision", "basis", "mode"],
      "manifest selection",
      ERROR_PREFIX,
    );
    const baseRef = parseNonEmptyString(
      selection.baseRef,
      "manifest selection baseRef",
      ERROR_PREFIX,
    );
    const baseRevision = parseSha(
      selection.baseRevision,
      "manifest selection baseRevision",
      ERROR_PREFIX,
    );
    return {
      ...parseFileSelectionMetadata(selection),
      baseRef,
      baseRevision,
      basis: "base-ref",
      mode: "changed",
    };
  }
  fail("manifest selection basis must be 'since-days' or 'base-ref'.");
}

function parseTargetChangeCommit(
  value: unknown,
  targetId: string,
  seenShas: Set<string>,
): TargetChangeCommit {
  const commit = parseJsonObject(
    value,
    `manifest target change '${targetId}' commit`,
    ERROR_PREFIX,
  );
  requireExactKeys(
    commit,
    ["committedAt", "sha", "subject"],
    `manifest target change '${targetId}' commit`,
    ERROR_PREFIX,
  );
  const commitSha = parseSha(
    commit.sha,
    `manifest target change '${targetId}' commit sha`,
    ERROR_PREFIX,
  );
  if (seenShas.has(commitSha)) {
    fail(
      `manifest target change '${targetId}' duplicates commit '${commitSha}'.`,
    );
  }
  seenShas.add(commitSha);
  const committedAt = parseIsoInstant(
    commit.committedAt,
    `manifest target change '${targetId}' commit committedAt`,
  );
  const subject = parseNonEmptyString(
    commit.subject,
    `manifest target change '${targetId}' commit subject`,
    ERROR_PREFIX,
  );
  return {
    committedAt: committedAt.raw,
    sha: commitSha,
    subject,
  };
}

function parseTargetChanges(
  value: unknown,
  reviewTargetIds: readonly string[],
  targetById: ReadonlyMap<string, VerificationTarget>,
): TargetChangeSummary[] {
  if (!Array.isArray(value)) {
    fail("manifest targetChanges must be an array.");
  }
  if (value.length !== reviewTargetIds.length) {
    fail("manifest targetChanges must match reviewTargetIds one-to-one.");
  }
  return value.map((entryValue, index) => {
    const entry = parseJsonObject(
      entryValue,
      "manifest target change",
      ERROR_PREFIX,
    );
    requireExactKeys(
      entry,
      ["changedFiles", "changedLines", "commitCount", "commits", "targetId"],
      "manifest target change",
      ERROR_PREFIX,
    );
    const targetId = parseNonEmptyString(
      entry.targetId,
      "manifest target change targetId",
      ERROR_PREFIX,
    );
    const expectedTargetId = reviewTargetIds[index];
    if (targetId !== expectedTargetId) {
      fail(
        `manifest target change '${targetId}' does not match reviewTargetIds order.`,
      );
    }
    const target = targetById.get(targetId);
    if (target === undefined) {
      fail(`manifest target change '${targetId}' is not in target catalog.`);
    }
    const ownedFiles = new Set(target.files);
    if (!Array.isArray(entry.changedFiles) || entry.changedFiles.length === 0) {
      fail(
        `manifest target change '${targetId}' must list at least one changed file.`,
      );
    }
    const changedFiles = entry.changedFiles.map((filePath) =>
      parseNonEmptyString(
        filePath,
        `manifest target change '${targetId}' changedFile`,
        ERROR_PREFIX,
      ),
    );
    if (new Set(changedFiles).size !== changedFiles.length) {
      fail(`manifest target change '${targetId}' duplicates changed files.`);
    }
    for (const filePath of changedFiles) {
      if (!ownedFiles.has(filePath)) {
        fail(
          `manifest target change '${targetId}' lists file '${filePath}' not owned by that target.`,
        );
      }
    }
    const commitCount = parsePositiveSafeInteger(
      entry.commitCount,
      `manifest target change '${targetId}' commitCount`,
    );
    const changedLines = parsePositiveSafeInteger(
      entry.changedLines,
      `manifest target change '${targetId}' changedLines`,
    );
    if (changedLines < Math.max(changedFiles.length, commitCount)) {
      fail(
        `manifest target change '${targetId}' changedLines cannot be less than its changed file or commit count.`,
      );
    }
    if (!Array.isArray(entry.commits) || entry.commits.length === 0) {
      fail(
        `manifest target change '${targetId}' must include at least one commit summary.`,
      );
    }
    if (entry.commits.length > commitCount) {
      fail(
        `manifest target change '${targetId}' commitCount cannot be less than commits length.`,
      );
    }
    const seenShas = new Set<string>();
    const commits = entry.commits.map((commitValue) =>
      parseTargetChangeCommit(commitValue, targetId, seenShas),
    );
    return {
      changedFiles,
      changedLines,
      commitCount,
      commits,
      targetId,
    };
  });
}

function parseChangedReviewTargetIds(
  value: unknown,
  catalogIndexById: ReadonlyMap<string, number>,
): string[] {
  if (!Array.isArray(value)) {
    fail("manifest review target ids must be an array.");
  }
  const reviewTargetIds = value.map((targetId) =>
    parseNonEmptyString(targetId, "manifest review target id", ERROR_PREFIX),
  );
  let previousCatalogIndex = -1;
  for (const targetId of reviewTargetIds) {
    const catalogIndex = catalogIndexById.get(targetId);
    if (catalogIndex === undefined) {
      fail(
        `manifest review target '${targetId}' is not present in target catalog.`,
      );
    }
    if (catalogIndex === previousCatalogIndex) {
      fail("manifest review target ids must not contain duplicates.");
    }
    if (catalogIndex < previousCatalogIndex) {
      fail(
        "manifest review target ids must follow target catalog order without duplicates.",
      );
    }
    previousCatalogIndex = catalogIndex;
  }
  return reviewTargetIds;
}

export function parseDocumentQualityManifest(
  value: unknown,
  expectedRevision: string,
): DocumentQualityManifest {
  const manifest = parseJsonObject(value, "target manifest", ERROR_PREFIX);
  const revision = parseRevision(
    manifest.revision,
    expectedRevision,
    ERROR_PREFIX,
  );
  if (manifest.scope !== DOCUMENT_QUALITY_SCOPE) {
    fail(`manifest scope must be ${DOCUMENT_QUALITY_SCOPE}.`);
  }
  const targetCatalog = parseTargetCatalog(
    manifest.targetCatalog,
    ERROR_PREFIX,
  );
  const selection = parseSelection(manifest.selection);

  if (selection.mode === "all") {
    requireExactKeys(
      manifest,
      ["revision", "reviewTargetIds", "scope", "selection", "targetCatalog"],
      "target manifest",
      ERROR_PREFIX,
    );
    const reviewTargetIds = parseNonEmptyExactReviewTargetIds(
      manifest.reviewTargetIds,
      targetCatalog.map((target) => target.id),
      ERROR_PREFIX,
    );
    return {
      revision,
      reviewTargetIds,
      scope: DOCUMENT_QUALITY_SCOPE,
      selection,
      targetCatalog,
    };
  }

  requireExactKeys(
    manifest,
    [
      "revision",
      "reviewTargetIds",
      "scope",
      "selection",
      "targetCatalog",
      "targetChanges",
    ],
    "target manifest",
    ERROR_PREFIX,
  );
  const catalogIndexById = new Map(
    targetCatalog.map((target, index) => [target.id, index]),
  );
  const targetById = new Map(
    targetCatalog.map((target) => [target.id, target]),
  );
  const reviewTargetIds = parseChangedReviewTargetIds(
    manifest.reviewTargetIds,
    catalogIndexById,
  );
  const targetChanges = parseTargetChanges(
    manifest.targetChanges,
    reviewTargetIds,
    targetById,
  );
  const catalogFileCount = targetCatalog.reduce(
    (count, target) => count + target.files.length,
    0,
  );
  if (selection.admittedFileCount > catalogFileCount) {
    fail(
      "manifest selection admittedFileCount exceeds the number of files in the target catalog.",
    );
  }
  const changedFileCount = targetChanges.reduce(
    (count, change) => count + change.changedFiles.length,
    0,
  );
  if (selection.selectedFileCount !== changedFileCount) {
    fail(
      "manifest selection selectedFileCount must match the number of files in targetChanges.",
    );
  }
  return {
    revision,
    reviewTargetIds,
    scope: DOCUMENT_QUALITY_SCOPE,
    selection,
    targetCatalog,
    targetChanges,
  };
}

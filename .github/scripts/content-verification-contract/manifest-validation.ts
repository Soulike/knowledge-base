import type {
  DocumentQualitySelection,
  TargetChangeCommit,
  TargetChangeSummary,
  VerificationManifest,
} from "./manifest.ts";
import type {
  FullCatalogVerificationScope,
  VerificationScope,
} from "./scope.ts";
import type { VerificationTarget } from "./types.ts";

type JsonObject = Record<string, unknown>;

const SHA_PATTERN = /^[0-9a-f]{40}$/u;
const ISO_INSTANT_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|([+-])(\d{2}):(\d{2}))$/u;

function fail(message: string): never {
  throw new Error(`Content verification manifest: ${message}`);
}

function object(value: unknown, description: string): JsonObject {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    fail(`${description} must be an object.`);
  }
  return value as JsonObject;
}

function string(value: unknown, description: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    fail(`${description} must be a non-empty string.`);
  }
  return value;
}

function sha(value: unknown, description: string): string {
  const parsed = string(value, description);
  if (!SHA_PATTERN.test(parsed)) {
    fail(`${description} must be a lowercase 40-character Git SHA.`);
  }
  return parsed;
}

function positiveSafeInteger(value: unknown, description: string): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 1) {
    fail(`${description} must be a positive safe integer.`);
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

function isoInstant(
  value: unknown,
  description: string,
): { epochMs: number; raw: string } {
  const raw = string(value, description);
  const epochMs = parseIsoInstantEpochMs(raw);
  if (epochMs === undefined) {
    fail(`${description} must be a valid ISO-8601 timestamp with UTC offset.`);
  }
  return { epochMs, raw };
}

function requireExactKeys(
  value: JsonObject,
  allowedKeys: readonly string[],
  description: string,
): void {
  const allowed = new Set(allowedKeys);
  const unexpected = Object.keys(value).filter((key) => !allowed.has(key));
  if (unexpected.length > 0) {
    fail(
      `${description} contains unsupported fields: ${unexpected.join(", ")}.`,
    );
  }
}

function isMaintainedAgentContentTarget(target: VerificationTarget): boolean {
  switch (target.kind) {
    case "agent-content":
    case "shared-reference":
    case "skill":
      return true;
    case "documentation":
    case "knowledge":
      return false;
  }
}

function expectedFullCatalogTargetIds(
  scope: FullCatalogVerificationScope,
  targetCatalog: readonly VerificationTarget[],
): string[] {
  switch (scope) {
    case "time-sensitive-knowledge":
      return targetCatalog
        .filter(
          (target) =>
            target.kind === "knowledge" &&
            target.knowledgeType === "time-sensitive",
        )
        .map((target) => target.id);
    case "evergreen-knowledge":
      return targetCatalog
        .filter(
          (target) =>
            target.kind === "knowledge" && target.knowledgeType === "evergreen",
        )
        .map((target) => target.id);
    case "maintained-agent-content":
      return targetCatalog
        .filter(isMaintainedAgentContentTarget)
        .map((target) => target.id);
  }
}

function parseTarget(
  value: unknown,
  targetIds: Set<string>,
  ownedFiles: Set<string>,
): VerificationTarget {
  const target = object(value, "manifest target");
  requireExactKeys(
    target,
    ["files", "id", "kind", "knowledgeType"],
    "manifest target",
  );
  const id = string(target.id, "manifest target id");
  if (targetIds.has(id)) {
    fail(`manifest target '${id}' is duplicated.`);
  }
  if (!Array.isArray(target.files) || target.files.length === 0) {
    fail(`manifest target '${id}' must own at least one file.`);
  }
  const files = target.files.map((file) =>
    string(file, `manifest target '${id}' file`),
  );
  for (const file of files) {
    if (ownedFiles.has(file)) {
      fail(`manifest file '${file}' belongs to multiple targets.`);
    }
    ownedFiles.add(file);
  }

  let parsed: VerificationTarget;
  if (target.kind === "knowledge") {
    if (
      files.length !== 1 ||
      files[0] !== id ||
      (target.knowledgeType !== "time-sensitive" &&
        target.knowledgeType !== "evergreen")
    ) {
      fail(`manifest target '${id}' must own exactly its Knowledge leaf.`);
    }
    parsed = {
      files: [id],
      id,
      kind: "knowledge",
      knowledgeType: target.knowledgeType,
    };
  } else if (target.knowledgeType !== undefined) {
    fail(`manifest target '${id}' has Knowledge Type without Knowledge kind.`);
  } else if (target.kind === "skill") {
    if (!id.endsWith("/SKILL.md") || files[0] !== id) {
      fail(`Skill target '${id}' must begin with its SKILL.md entrypoint.`);
    }
    parsed = { files, id, kind: "skill" };
  } else if (target.kind === "shared-reference") {
    if (files.length !== 1 || files[0] !== id) {
      fail(`Shared-reference target '${id}' must own exactly its file.`);
    }
    parsed = { files: [id], id, kind: "shared-reference" };
  } else if (target.kind === "agent-content") {
    const ownsInstruction = files.length === 1 && files[0] === id;
    const ownsPromptBundle = files.every((file) => file.startsWith(`${id}/`));
    if (!ownsInstruction && !ownsPromptBundle) {
      fail(
        `Agent-content target '${id}' must own its instruction or prompt bundle.`,
      );
    }
    parsed = { files, id, kind: "agent-content" };
  } else if (target.kind === "documentation") {
    if (files.length !== 1 || files[0] !== id) {
      fail(`Documentation target '${id}' must own exactly its file.`);
    }
    parsed = { files: [id], id, kind: "documentation" };
  } else {
    fail(`manifest target '${id}' has an unsupported kind.`);
  }
  targetIds.add(id);
  return parsed;
}

function parseSelection(value: unknown): DocumentQualitySelection {
  const selection = object(value, "manifest selection");
  if (selection.mode === "all") {
    requireExactKeys(selection, ["mode"], "manifest selection");
    return { mode: "all" };
  }
  if (selection.mode !== "changed") {
    fail("manifest selection mode must be 'changed' or 'all'.");
  }
  if (selection.basis === "since-days") {
    requireExactKeys(
      selection,
      ["basis", "mode", "sinceDays", "windowEnd", "windowStart"],
      "manifest selection",
    );
    const sinceDays = positiveSafeInteger(
      selection.sinceDays,
      "manifest selection sinceDays",
    );
    const windowStart = isoInstant(
      selection.windowStart,
      "manifest selection windowStart",
    );
    const windowEnd = isoInstant(
      selection.windowEnd,
      "manifest selection windowEnd",
    );
    if (windowStart.epochMs >= windowEnd.epochMs) {
      fail("manifest selection windowStart must precede windowEnd.");
    }
    return {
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
      ["baseRef", "baseRevision", "basis", "mode"],
      "manifest selection",
    );
    const baseRef = string(selection.baseRef, "manifest selection baseRef");
    const baseRevision = sha(
      selection.baseRevision,
      "manifest selection baseRevision",
    );
    return {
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
  const commit = object(value, `manifest target change '${targetId}' commit`);
  requireExactKeys(
    commit,
    ["committedAt", "sha", "subject"],
    `manifest target change '${targetId}' commit`,
  );
  const commitSha = sha(
    commit.sha,
    `manifest target change '${targetId}' commit sha`,
  );
  if (seenShas.has(commitSha)) {
    fail(
      `manifest target change '${targetId}' duplicates commit '${commitSha}'.`,
    );
  }
  seenShas.add(commitSha);
  const committedAt = isoInstant(
    commit.committedAt,
    `manifest target change '${targetId}' commit committedAt`,
  );
  const subject = string(
    commit.subject,
    `manifest target change '${targetId}' commit subject`,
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
    const entry = object(entryValue, "manifest target change");
    requireExactKeys(
      entry,
      ["changedFiles", "commitCount", "commits", "targetId"],
      "manifest target change",
    );
    const targetId = string(entry.targetId, "manifest target change targetId");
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
      string(filePath, `manifest target change '${targetId}' changedFile`),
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
    const commitCount = positiveSafeInteger(
      entry.commitCount,
      `manifest target change '${targetId}' commitCount`,
    );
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
      commitCount,
      commits,
      targetId,
    };
  });
}

function parseNonEmptyExactReviewTargetIds(
  value: unknown,
  expectedReviewTargetIds: readonly string[],
): string[] {
  if (!Array.isArray(value) || value.length === 0) {
    fail("manifest review target ids must be a non-empty array.");
  }
  const reviewTargetIds = value.map((targetId) =>
    string(targetId, "manifest review target id"),
  );
  if (new Set(reviewTargetIds).size !== reviewTargetIds.length) {
    fail("manifest review target ids must not contain duplicates.");
  }
  if (
    reviewTargetIds.length !== expectedReviewTargetIds.length ||
    reviewTargetIds.some(
      (targetId, index) => targetId !== expectedReviewTargetIds[index],
    )
  ) {
    fail("manifest review target ids do not match the complete scope subset.");
  }
  return reviewTargetIds;
}

function parseChangedReviewTargetIds(
  value: unknown,
  catalogIndexById: ReadonlyMap<string, number>,
): string[] {
  if (!Array.isArray(value)) {
    fail("manifest review target ids must be an array.");
  }
  const reviewTargetIds = value.map((targetId) =>
    string(targetId, "manifest review target id"),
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

export function parseVerificationManifest(
  value: unknown,
  expectedRevision: string,
  expectedScope: VerificationScope,
): VerificationManifest {
  const manifest = object(value, "target manifest");
  const revision = string(manifest.revision, "manifest revision");
  if (revision !== expectedRevision) {
    fail("manifest revision does not match the workflow subject.");
  }
  if (manifest.scope !== expectedScope) {
    fail(`manifest scope must be ${expectedScope}.`);
  }
  if (
    !Array.isArray(manifest.targetCatalog) ||
    manifest.targetCatalog.length === 0
  ) {
    fail("manifest target catalog must be a non-empty array.");
  }

  const targetIds = new Set<string>();
  const ownedFiles = new Set<string>();
  const targetCatalog = manifest.targetCatalog.map((target) =>
    parseTarget(target, targetIds, ownedFiles),
  );

  if (expectedScope !== "document-quality") {
    requireExactKeys(
      manifest,
      ["revision", "reviewTargetIds", "scope", "targetCatalog"],
      "target manifest",
    );
    const reviewTargetIds = parseNonEmptyExactReviewTargetIds(
      manifest.reviewTargetIds,
      expectedFullCatalogTargetIds(expectedScope, targetCatalog),
    );
    return {
      revision,
      reviewTargetIds,
      scope: expectedScope,
      targetCatalog,
    };
  }

  const selection = parseSelection(manifest.selection);
  if (selection.mode === "all") {
    requireExactKeys(
      manifest,
      ["revision", "reviewTargetIds", "scope", "selection", "targetCatalog"],
      "target manifest",
    );
    const reviewTargetIds = parseNonEmptyExactReviewTargetIds(
      manifest.reviewTargetIds,
      targetCatalog.map((target) => target.id),
    );
    return {
      revision,
      reviewTargetIds,
      scope: "document-quality",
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
  return {
    revision,
    reviewTargetIds,
    scope: "document-quality",
    selection,
    targetCatalog,
    targetChanges,
  };
}

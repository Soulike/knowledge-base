import type { VerificationTarget } from "./types.ts";

export type JsonObject = Record<string, unknown>;

const DEFAULT_ERROR_PREFIX = "Verification manifest";
const SHA_PATTERN = /^[0-9a-f]{40}$/u;
const ISO_INSTANT_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|([+-])(\d{2}):(\d{2}))$/u;

function fail(message: string, errorPrefix = DEFAULT_ERROR_PREFIX): never {
  throw new Error(`${errorPrefix}: ${message}`);
}

export function parseJsonObject(
  value: unknown,
  description: string,
  errorPrefix = DEFAULT_ERROR_PREFIX,
): JsonObject {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    fail(`${description} must be an object.`, errorPrefix);
  }
  return value as JsonObject;
}

export function parseNonEmptyString(
  value: unknown,
  description: string,
  errorPrefix = DEFAULT_ERROR_PREFIX,
): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    fail(`${description} must be a non-empty string.`, errorPrefix);
  }
  return value;
}

export function parseSha(
  value: unknown,
  description: string,
  errorPrefix = DEFAULT_ERROR_PREFIX,
): string {
  const parsed = parseNonEmptyString(value, description, errorPrefix);
  if (!SHA_PATTERN.test(parsed)) {
    fail(
      `${description} must be a lowercase 40-character Git SHA.`,
      errorPrefix,
    );
  }
  return parsed;
}

export function parseRevision(
  value: unknown,
  expectedRevision?: string,
  errorPrefix = DEFAULT_ERROR_PREFIX,
): string {
  const revision = parseSha(value, "manifest revision", errorPrefix);
  if (expectedRevision !== undefined && revision !== expectedRevision) {
    fail("manifest revision does not match the workflow subject.", errorPrefix);
  }
  return revision;
}

export function parsePositiveSafeInteger(
  value: unknown,
  description: string,
  errorPrefix = DEFAULT_ERROR_PREFIX,
): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 1) {
    fail(`${description} must be a positive safe integer.`, errorPrefix);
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
  errorPrefix = DEFAULT_ERROR_PREFIX,
): { epochMs: number; raw: string } {
  const raw = parseNonEmptyString(value, description, errorPrefix);
  const epochMs = parseIsoInstantEpochMs(raw);
  if (epochMs === undefined) {
    fail(
      `${description} must be a valid ISO-8601 timestamp with UTC offset.`,
      errorPrefix,
    );
  }
  return { epochMs, raw };
}

export function requireExactKeys(
  value: JsonObject,
  allowedKeys: readonly string[],
  description: string,
  errorPrefix = DEFAULT_ERROR_PREFIX,
): void {
  const allowed = new Set(allowedKeys);
  const unexpected = Object.keys(value).filter((key) => !allowed.has(key));
  if (unexpected.length > 0) {
    fail(
      `${description} contains unsupported fields: ${unexpected.join(", ")}.`,
      errorPrefix,
    );
  }
}

export function parseTarget(
  value: unknown,
  targetIds: Set<string>,
  ownedFiles: Set<string>,
  errorPrefix = DEFAULT_ERROR_PREFIX,
): VerificationTarget {
  const target = parseJsonObject(value, "manifest target", errorPrefix);
  requireExactKeys(
    target,
    ["files", "id", "kind", "knowledgeType"],
    "manifest target",
    errorPrefix,
  );
  const id = parseNonEmptyString(target.id, "manifest target id", errorPrefix);
  if (targetIds.has(id)) {
    fail(`manifest target '${id}' is duplicated.`, errorPrefix);
  }
  if (!Array.isArray(target.files) || target.files.length === 0) {
    fail(`manifest target '${id}' must own at least one file.`, errorPrefix);
  }
  const files = target.files.map((file) =>
    parseNonEmptyString(file, `manifest target '${id}' file`, errorPrefix),
  );
  for (const file of files) {
    if (ownedFiles.has(file)) {
      fail(`manifest file '${file}' belongs to multiple targets.`, errorPrefix);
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
      fail(
        `manifest target '${id}' must own exactly its Knowledge leaf.`,
        errorPrefix,
      );
    }
    parsed = {
      files: [id],
      id,
      kind: "knowledge",
      knowledgeType: target.knowledgeType,
    };
  } else if (target.knowledgeType !== undefined) {
    fail(
      `manifest target '${id}' has Knowledge Type without Knowledge kind.`,
      errorPrefix,
    );
  } else if (target.kind === "skill") {
    if (!id.endsWith("/SKILL.md") || files[0] !== id) {
      fail(
        `Skill target '${id}' must begin with its SKILL.md entrypoint.`,
        errorPrefix,
      );
    }
    parsed = { files, id, kind: "skill" };
  } else if (target.kind === "shared-reference") {
    if (files.length !== 1 || files[0] !== id) {
      fail(
        `Shared-reference target '${id}' must own exactly its file.`,
        errorPrefix,
      );
    }
    parsed = { files: [id], id, kind: "shared-reference" };
  } else if (target.kind === "agent-content") {
    const ownsInstruction = files.length === 1 && files[0] === id;
    const ownsPromptBundle = files.every((file) => file.startsWith(`${id}/`));
    if (!ownsInstruction && !ownsPromptBundle) {
      fail(
        `Agent-content target '${id}' must own its instruction or prompt bundle.`,
        errorPrefix,
      );
    }
    parsed = { files, id, kind: "agent-content" };
  } else if (target.kind === "documentation") {
    if (files.length !== 1 || files[0] !== id) {
      fail(
        `Documentation target '${id}' must own exactly its file.`,
        errorPrefix,
      );
    }
    parsed = { files: [id], id, kind: "documentation" };
  } else {
    fail(`manifest target '${id}' has an unsupported kind.`, errorPrefix);
  }
  targetIds.add(id);
  return parsed;
}

export function parseTargetCatalog(
  value: unknown,
  errorPrefix = DEFAULT_ERROR_PREFIX,
): VerificationTarget[] {
  if (!Array.isArray(value) || value.length === 0) {
    fail("manifest target catalog must be a non-empty array.", errorPrefix);
  }
  const targetIds = new Set<string>();
  const ownedFiles = new Set<string>();
  return value.map((target) =>
    parseTarget(target, targetIds, ownedFiles, errorPrefix),
  );
}

export function parseNonEmptyExactReviewTargetIds(
  value: unknown,
  expectedReviewTargetIds: readonly string[],
  errorPrefix = DEFAULT_ERROR_PREFIX,
): string[] {
  if (!Array.isArray(value) || value.length === 0) {
    fail("manifest review target ids must be a non-empty array.", errorPrefix);
  }
  const reviewTargetIds = value.map((targetId) =>
    parseNonEmptyString(targetId, "manifest review target id", errorPrefix),
  );
  if (new Set(reviewTargetIds).size !== reviewTargetIds.length) {
    fail(
      "manifest review target ids must not contain duplicates.",
      errorPrefix,
    );
  }
  if (
    reviewTargetIds.length !== expectedReviewTargetIds.length ||
    reviewTargetIds.some(
      (targetId, index) => targetId !== expectedReviewTargetIds[index],
    )
  ) {
    fail(
      "manifest review target ids do not match the complete scope subset.",
      errorPrefix,
    );
  }
  return reviewTargetIds;
}

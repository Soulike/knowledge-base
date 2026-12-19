type JsonObject = Record<string, unknown>;

export const findingClassifications = [
  "modification-required",
  "verification-inconclusive",
] as const;

export type FindingClassification = (typeof findingClassifications)[number];

export type VerificationFinding = {
  classification: FindingClassification;
  finding: string;
  findingId: string;
  relatedTargetIds: string[];
  targetId: string;
};

export type ReduceFindingEventsInput = {
  allowedClassifications: readonly FindingClassification[];
  catalogTargetIds: ReadonlySet<string> | readonly string[];
  reviewTargetIds: ReadonlySet<string> | readonly string[];
};

function fail(message: string): never {
  throw new Error(`Verification findings: ${message}`);
}

function object(value: unknown, description: string): JsonObject {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    fail(`${description} must be an object.`);
  }
  return value as JsonObject;
}

function boundedString(
  value: unknown,
  description: string,
  maximumLength: number,
): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    fail(`${description} must be a non-empty string.`);
  }
  if (value.length > maximumLength) {
    fail(`${description} must not exceed ${String(maximumLength)} characters.`);
  }
  return value;
}

const VERIFICATION_EVENT_FIELDS = [
  "finding_id",
  "target_id",
  "classification",
  "finding",
  "related_target_ids",
  "message",
  "reason",
] as const;

function rejectConflictingFields(
  value: JsonObject,
  allowedFields: readonly string[],
  description: string,
): void {
  const allowed = new Set(allowedFields);
  const conflicting = VERIFICATION_EVENT_FIELDS.filter(
    (field) =>
      !allowed.has(field) &&
      Object.hasOwn(value, field) &&
      value[field] !== undefined,
  );
  if (conflicting.length > 0) {
    fail(
      `${description} contains conflicting fields: ${conflicting.join(", ")}.`,
    );
  }
}

function findingId(value: unknown): string {
  const parsed = boundedString(value, "finding id", 120);
  if (!/^[\p{L}\p{N}][\p{L}\p{N}._-]*$/u.test(parsed)) {
    fail(
      "finding id must begin with a letter or number and contain only letters, numbers, dots, underscores, or hyphens.",
    );
  }
  return parsed;
}

function parseAllowedClassifications(
  values: readonly FindingClassification[],
): Set<FindingClassification> {
  if (values.length === 0) {
    fail("allowedClassifications must be non-empty.");
  }
  const allowed = new Set<FindingClassification>();
  for (const value of values) {
    if (
      value !== "modification-required" &&
      value !== "verification-inconclusive"
    ) {
      fail(
        "allowedClassifications must contain only modification-required or verification-inconclusive.",
      );
    }
    allowed.add(value);
  }
  return allowed;
}

function parseClassification(
  value: unknown,
  allowedClassifications: ReadonlySet<FindingClassification>,
): FindingClassification {
  if (
    value !== "modification-required" &&
    value !== "verification-inconclusive"
  ) {
    fail(
      "finding classification must be modification-required or verification-inconclusive.",
    );
  }
  if (!allowedClassifications.has(value)) {
    fail(
      `finding classification '${value}' is not allowed; permitted classifications: ${[...allowedClassifications].join(", ")}.`,
    );
  }
  return value;
}

function relatedTargetIds(
  value: unknown,
  targetId: string,
  catalogTargetIds: ReadonlySet<string>,
): string[] {
  if (value === undefined) {
    return [];
  }
  const parsed = boundedString(value, "related target ids", 12000)
    .split(",")
    .map((id) => id.trim());
  if (parsed.some((id) => id.length === 0)) {
    fail("related target ids must be comma-separated non-empty target ids.");
  }
  if (new Set(parsed).size !== parsed.length) {
    fail("related target ids must not contain duplicates.");
  }
  for (const relatedTargetId of parsed) {
    if (relatedTargetId === targetId) {
      fail("a finding's primary target cannot also be a related target.");
    }
    if (!catalogTargetIds.has(relatedTargetId)) {
      fail(`finding names unknown related target '${relatedTargetId}'.`);
    }
  }
  return parsed;
}

function parseFinding(
  item: JsonObject,
  allowedClassifications: ReadonlySet<FindingClassification>,
  reviewTargetIds: ReadonlySet<string>,
  catalogTargetIds: ReadonlySet<string>,
): VerificationFinding {
  rejectConflictingFields(
    item,
    [
      "finding_id",
      "target_id",
      "classification",
      "finding",
      "related_target_ids",
    ],
    String(item.type),
  );
  const targetId = boundedString(item.target_id, "finding target id", 1000);
  if (!reviewTargetIds.has(targetId)) {
    fail(`finding names target '${targetId}' outside the review subset.`);
  }
  return {
    classification: parseClassification(
      item.classification,
      allowedClassifications,
    ),
    finding: boundedString(item.finding, "finding", 12000),
    findingId: findingId(item.finding_id),
    relatedTargetIds: relatedTargetIds(
      item.related_target_ids,
      targetId,
      catalogTargetIds,
    ),
    targetId,
  };
}

function toTargetIdSet(
  ids: ReadonlySet<string> | readonly string[],
): ReadonlySet<string> {
  return ids instanceof Set ? ids : new Set(ids);
}

export function reduceFindingEvents(
  input: ReduceFindingEventsInput,
  outputValue: unknown,
): VerificationFinding[] {
  const allowedClassifications = parseAllowedClassifications(
    input.allowedClassifications,
  );
  const reviewTargetIds = toTargetIdSet(input.reviewTargetIds);
  const catalogTargetIds = toTargetIdSet(input.catalogTargetIds);

  const output = object(outputValue, "agent output");
  if (!Array.isArray(output.errors)) {
    fail("agent output errors must be an array.");
  }
  if (output.errors.length > 0) {
    fail("gh-aw reported invalid safe output items.");
  }
  if (!Array.isArray(output.items)) {
    fail("agent output items must be an array.");
  }

  const findings = new Map<string, VerificationFinding>();
  const addedFindingIds = new Set<string>();
  let noopReported = false;

  for (const itemValue of output.items) {
    if (noopReported) {
      fail("safe output follows a terminal noop.");
    }
    const item = object(itemValue, "safe output item");
    const type = boundedString(item.type, "safe output type", 120);
    if (
      type === "report_incomplete" ||
      type === "report_missing_tool" ||
      type === "report_missing_data"
    ) {
      fail(`Agent reported incomplete work through '${type}'.`);
    }
    if (type === "noop") {
      rejectConflictingFields(item, ["message"], "noop");
      boundedString(item.message, "noop message", 65000);
      if (findings.size > 0) {
        fail("noop conflicts with active findings.");
      }
      noopReported = true;
      continue;
    }
    if (type === "delete_finding") {
      rejectConflictingFields(item, ["finding_id"], "delete_finding");
      const id = findingId(item.finding_id);
      if (!findings.delete(id)) {
        fail(`delete_finding requires an earlier active add for '${id}'.`);
      }
      continue;
    }
    if (type !== "add_finding" && type !== "update_finding") {
      fail(`unexpected safe output type '${type}'.`);
    }

    const finding = parseFinding(
      item,
      allowedClassifications,
      reviewTargetIds,
      catalogTargetIds,
    );
    if (type === "add_finding") {
      if (addedFindingIds.has(finding.findingId)) {
        fail(`finding '${finding.findingId}' was added more than once.`);
      }
      addedFindingIds.add(finding.findingId);
      findings.set(finding.findingId, finding);
      continue;
    }
    if (!findings.has(finding.findingId)) {
      fail(
        `update_finding requires an earlier active add for '${finding.findingId}'.`,
      );
    }
    findings.set(finding.findingId, finding);
  }

  if (findings.size === 0 && !noopReported) {
    fail("empty finding result requires a terminal noop.");
  }
  return [...findings.values()];
}

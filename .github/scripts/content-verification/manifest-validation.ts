import {
  parseJsonObject,
  parseRevision,
  parseTargetCatalog,
  requireExactKeys,
} from "../verification-target-catalog/target-validation.ts";
import type { VerificationTarget } from "../verification-target-catalog/types.ts";
import {
  contentVerificationTargetBucket,
  getContentVerificationBatchPolicy,
  isContentVerificationBucketIndex,
  parseContentVerificationUtcInstant,
  resolveContentVerificationAutoBatch,
  type ContentVerificationBatch,
  type ContentVerificationScope,
} from "./scope.ts";

const ERROR_PREFIX = "Content verification manifest";

export type ContentVerificationManifest = {
  batch: ContentVerificationBatch;
  revision: string;
  reviewTargetIds: string[];
  scope: ContentVerificationScope;
  targetCatalog: VerificationTarget[];
};

function fail(message: string): never {
  throw new Error(`${ERROR_PREFIX}: ${message}`);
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

export function filterContentVerificationTargets(
  scope: ContentVerificationScope,
  targetCatalog: readonly VerificationTarget[],
): VerificationTarget[] {
  switch (scope) {
    case "time-sensitive-knowledge":
      return targetCatalog.filter(
        (target) =>
          target.kind === "knowledge" &&
          target.knowledgeType === "time-sensitive",
      );
    case "evergreen-knowledge":
      return targetCatalog.filter(
        (target) =>
          target.kind === "knowledge" && target.knowledgeType === "evergreen",
      );
    case "maintained-agent-content":
      return targetCatalog.filter(isMaintainedAgentContentTarget);
  }
}

function selectValidatedContentVerificationTargets(
  scope: ContentVerificationScope,
  targetCatalog: readonly VerificationTarget[],
  batch: ContentVerificationBatch,
): VerificationTarget[] {
  const targets = filterContentVerificationTargets(scope, targetCatalog);
  if (targets.length === 0) {
    fail(`scope '${scope}' did not discover any targets.`);
  }
  switch (batch.mode) {
    case "all":
      return targets;
    case "bucket":
      return targets.filter(
        (target) =>
          contentVerificationTargetBucket(target.id, batch.bucketCount) ===
          batch.bucketIndex,
      );
  }
}

export function selectContentVerificationTargets(
  scope: ContentVerificationScope,
  targetCatalog: readonly VerificationTarget[],
  batch: ContentVerificationBatch = { mode: "all" },
): VerificationTarget[] {
  const validatedBatch = parseBatch(batch, scope);
  return selectValidatedContentVerificationTargets(
    scope,
    targetCatalog,
    validatedBatch,
  );
}

function parseBatch(
  value: unknown,
  scope: ContentVerificationScope,
): ContentVerificationBatch {
  const batch = parseJsonObject(value, "batch", ERROR_PREFIX);
  if (batch.mode === "all") {
    requireExactKeys(batch, ["mode"], "batch", ERROR_PREFIX);
    return { mode: "all" };
  }
  if (batch.mode !== "bucket") {
    fail('batch mode must be "all" or "bucket".');
  }
  const { bucketCount } = getContentVerificationBatchPolicy(scope);
  if (batch.bucketCount !== bucketCount) {
    fail(
      `batch bucketCount must be ${String(bucketCount)} for scope '${scope}'.`,
    );
  }
  const { bucketIndex } = batch;
  if (!isContentVerificationBucketIndex(bucketIndex, bucketCount)) {
    fail(
      `batch bucketIndex must be an integer from 1 to ${String(bucketCount)}.`,
    );
  }
  const bucketKeys = ["bucketCount", "bucketIndex", "mode", "selectedBy"];
  switch (batch.selectedBy) {
    case "manual":
      requireExactKeys(batch, bucketKeys, "batch", ERROR_PREFIX);
      return { mode: "bucket", bucketCount, bucketIndex, selectedBy: "manual" };
    case "auto": {
      requireExactKeys(
        batch,
        [...bucketKeys, "resolvedAt"],
        "batch",
        ERROR_PREFIX,
      );
      const expected = resolveContentVerificationAutoBatch(
        scope,
        parseContentVerificationUtcInstant(
          batch.resolvedAt,
          `${ERROR_PREFIX}: batch resolvedAt`,
        ),
      );
      if (bucketIndex !== expected.bucketIndex) {
        fail("batch bucketIndex does not match its UTC resolvedAt timestamp.");
      }
      return expected;
    }
    default:
      fail('batch selectedBy must be "auto" or "manual".');
  }
}

export function parseContentVerificationManifest(
  value: unknown,
  expectedRevision: string,
  expectedScope: ContentVerificationScope,
): ContentVerificationManifest {
  const manifest = parseJsonObject(value, "target manifest", ERROR_PREFIX);
  requireExactKeys(
    manifest,
    ["batch", "revision", "reviewTargetIds", "scope", "targetCatalog"],
    "target manifest",
    ERROR_PREFIX,
  );
  const revision = parseRevision(
    manifest.revision,
    expectedRevision,
    ERROR_PREFIX,
  );
  if (manifest.scope !== expectedScope) {
    fail(`manifest scope must be ${expectedScope}.`);
  }
  const targetCatalog = parseTargetCatalog(
    manifest.targetCatalog,
    ERROR_PREFIX,
  );
  const batch = parseBatch(manifest.batch, expectedScope);
  const reviewTargetIds = selectValidatedContentVerificationTargets(
    expectedScope,
    targetCatalog,
    batch,
  ).map((target) => target.id);
  const suppliedReviewTargetIds = manifest.reviewTargetIds;
  if (!Array.isArray(suppliedReviewTargetIds)) {
    fail("manifest review target ids must be an array.");
  }
  if (
    suppliedReviewTargetIds.length !== reviewTargetIds.length ||
    reviewTargetIds.some(
      (targetId, index) => suppliedReviewTargetIds[index] !== targetId,
    )
  ) {
    fail("manifest review target ids do not match the selected scope batch.");
  }
  return {
    batch,
    revision,
    reviewTargetIds,
    scope: expectedScope,
    targetCatalog,
  };
}

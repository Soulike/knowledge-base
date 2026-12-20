import {
  parseJsonObject,
  parseNonEmptyExactReviewTargetIds,
  parseRevision,
  parseTargetCatalog,
  requireExactKeys,
} from "../verification-target-catalog/target-validation.ts";
import type { VerificationTarget } from "../verification-target-catalog/types.ts";
import type { ContentVerificationScope } from "./scope.ts";

const ERROR_PREFIX = "Content verification manifest";

export type ContentVerificationManifest = {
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

export function parseContentVerificationManifest(
  value: unknown,
  expectedRevision: string,
  expectedScope: ContentVerificationScope,
): ContentVerificationManifest {
  const manifest = parseJsonObject(value, "target manifest", ERROR_PREFIX);
  requireExactKeys(
    manifest,
    ["revision", "reviewTargetIds", "scope", "targetCatalog"],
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
  const expectedReviewTargetIds = filterContentVerificationTargets(
    expectedScope,
    targetCatalog,
  ).map((target) => target.id);
  const reviewTargetIds = parseNonEmptyExactReviewTargetIds(
    manifest.reviewTargetIds,
    expectedReviewTargetIds,
    ERROR_PREFIX,
  );
  return {
    revision,
    reviewTargetIds,
    scope: expectedScope,
    targetCatalog,
  };
}

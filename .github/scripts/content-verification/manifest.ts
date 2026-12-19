import {
  discoverVerificationTargetCatalog,
  type KnowledgeCatalogInputs,
} from "../verification-target-catalog/catalog.ts";
import { parseRevision } from "../verification-target-catalog/target-validation.ts";
import type { VerificationTarget } from "../verification-target-catalog/types.ts";
import {
  filterContentVerificationTargets,
  parseContentVerificationManifest,
  type ContentVerificationManifest,
} from "./manifest-validation.ts";
import type { ContentVerificationScope } from "./scope.ts";

export type CreateContentVerificationManifestInput = {
  catalogs: KnowledgeCatalogInputs;
  revision: string;
  scope: ContentVerificationScope;
  trackedPaths: readonly string[];
};

export function selectContentVerificationTargets(
  scope: ContentVerificationScope,
  targetCatalog: readonly VerificationTarget[],
): VerificationTarget[] {
  const targets = filterContentVerificationTargets(scope, targetCatalog);
  if (targets.length === 0) {
    throw new Error(
      `Content verification scope '${scope}' did not discover any targets.`,
    );
  }
  return targets;
}

export function discoverContentVerificationTargets(
  scope: ContentVerificationScope,
  trackedPaths: readonly string[],
  catalogs: KnowledgeCatalogInputs,
): VerificationTarget[] {
  return selectContentVerificationTargets(
    scope,
    discoverVerificationTargetCatalog(trackedPaths, catalogs),
  );
}

export function createContentVerificationManifest(
  input: CreateContentVerificationManifestInput,
): ContentVerificationManifest {
  const revision = parseRevision(input.revision);
  const targetCatalog = discoverVerificationTargetCatalog(
    input.trackedPaths,
    input.catalogs,
  );
  const reviewTargetIds = selectContentVerificationTargets(
    input.scope,
    targetCatalog,
  ).map((target) => target.id);
  return parseContentVerificationManifest(
    {
      revision,
      reviewTargetIds,
      scope: input.scope,
      targetCatalog,
    },
    revision,
    input.scope,
  );
}

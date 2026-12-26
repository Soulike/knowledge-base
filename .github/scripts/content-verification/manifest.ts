import {
  discoverVerificationTargetCatalog,
  type KnowledgeCatalogInputs,
} from "../verification-target-catalog/catalog.ts";
import { parseRevision } from "../verification-target-catalog/target-validation.ts";
import {
  parseContentVerificationManifest,
  selectContentVerificationTargets,
  type ContentVerificationManifest,
} from "./manifest-validation.ts";
import type {
  ContentVerificationBatch,
  ContentVerificationScope,
} from "./scope.ts";

export { selectContentVerificationTargets } from "./manifest-validation.ts";

export type CreateContentVerificationManifestInput = {
  batch: ContentVerificationBatch;
  catalogs: KnowledgeCatalogInputs;
  revision: string;
  scope: ContentVerificationScope;
  trackedPaths: readonly string[];
};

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
    input.batch,
  ).map((target) => target.id);
  return parseContentVerificationManifest(
    {
      batch: input.batch,
      revision,
      reviewTargetIds,
      scope: input.scope,
      targetCatalog,
    },
    revision,
    input.scope,
  );
}

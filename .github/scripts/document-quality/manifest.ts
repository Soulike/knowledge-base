import {
  discoverVerificationTargetCatalog,
  type KnowledgeCatalogInputs,
} from "../verification-target-catalog/catalog.ts";
import { parseRevision } from "../verification-target-catalog/target-validation.ts";
import type { VerificationTarget } from "../verification-target-catalog/types.ts";
import {
  DOCUMENT_QUALITY_SCOPE,
  parseDocumentQualityManifest,
  type DocumentQualityAllSelection,
  type DocumentQualityChangedSelection,
  type DocumentQualityManifest,
  type TargetChangeSummary,
} from "./manifest-validation.ts";

type CreateDocumentQualityManifestBaseInput = {
  catalogs: KnowledgeCatalogInputs;
  revision: string;
  trackedPaths: readonly string[];
};

export type CreateDocumentQualityManifestInput =
  | (CreateDocumentQualityManifestBaseInput & {
      selection: DocumentQualityAllSelection;
    })
  | (CreateDocumentQualityManifestBaseInput & {
      selection: DocumentQualityChangedSelection;
      targetChanges: readonly TargetChangeSummary[];
    });

function orderTargetChangesByCatalog(
  targetCatalog: readonly VerificationTarget[],
  targetChanges: readonly TargetChangeSummary[],
): TargetChangeSummary[] {
  const catalogIndexById = new Map(
    targetCatalog.map((target, index) => [target.id, index]),
  );
  const indexed = targetChanges.map((change) => {
    const catalogIndex = catalogIndexById.get(change.targetId);
    if (catalogIndex === undefined) {
      throw new Error(
        `Document quality manifest: target change '${change.targetId}' is not present in target catalog.`,
      );
    }
    return {
      catalogIndex,
      change: {
        changedFiles: [...change.changedFiles],
        commitCount: change.commitCount,
        commits: change.commits.map((commit) => ({
          committedAt: commit.committedAt,
          sha: commit.sha,
          subject: commit.subject,
        })),
        targetId: change.targetId,
      },
    };
  });
  indexed.sort((left, right) => left.catalogIndex - right.catalogIndex);
  return indexed.map((entry) => entry.change);
}

export function createDocumentQualityManifest(
  input: CreateDocumentQualityManifestInput,
): DocumentQualityManifest {
  const revision = parseRevision(input.revision);
  const targetCatalog = discoverVerificationTargetCatalog(
    input.trackedPaths,
    input.catalogs,
  );
  if (!("targetChanges" in input)) {
    return parseDocumentQualityManifest(
      {
        revision,
        reviewTargetIds: targetCatalog.map((target) => target.id),
        scope: DOCUMENT_QUALITY_SCOPE,
        selection: { mode: "all" },
        targetCatalog,
      },
      revision,
    );
  }
  const orderedTargetChanges = orderTargetChangesByCatalog(
    targetCatalog,
    input.targetChanges,
  );
  return parseDocumentQualityManifest(
    {
      revision,
      reviewTargetIds: orderedTargetChanges.map((change) => change.targetId),
      scope: DOCUMENT_QUALITY_SCOPE,
      selection: input.selection,
      targetCatalog,
      targetChanges: orderedTargetChanges,
    },
    revision,
  );
}

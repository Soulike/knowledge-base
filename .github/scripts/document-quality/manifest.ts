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

type DocumentQualityManifestSelectionInput =
  | {
      selection: DocumentQualityAllSelection;
    }
  | {
      selection: DocumentQualityChangedSelection;
      targetChanges: readonly TargetChangeSummary[];
    };

export type BuildDocumentQualityManifestInput = {
  revision: string;
  targetCatalog: readonly VerificationTarget[];
} & DocumentQualityManifestSelectionInput;

export type CreateDocumentQualityManifestInput = {
  catalogs: KnowledgeCatalogInputs;
  revision: string;
  trackedPaths: readonly string[];
} & DocumentQualityManifestSelectionInput;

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

export function buildDocumentQualityManifest(
  input: BuildDocumentQualityManifestInput,
): DocumentQualityManifest {
  const revision = parseRevision(input.revision);
  if (!("targetChanges" in input)) {
    return parseDocumentQualityManifest(
      {
        revision,
        reviewTargetIds: input.targetCatalog.map((target) => target.id),
        scope: DOCUMENT_QUALITY_SCOPE,
        selection: { mode: "all" },
        targetCatalog: input.targetCatalog,
      },
      revision,
    );
  }
  const orderedTargetChanges = orderTargetChangesByCatalog(
    input.targetCatalog,
    input.targetChanges,
  );
  return parseDocumentQualityManifest(
    {
      revision,
      reviewTargetIds: orderedTargetChanges.map((change) => change.targetId),
      scope: DOCUMENT_QUALITY_SCOPE,
      selection: input.selection,
      targetCatalog: input.targetCatalog,
      targetChanges: orderedTargetChanges,
    },
    revision,
  );
}

export function createDocumentQualityManifest(
  input: CreateDocumentQualityManifestInput,
): DocumentQualityManifest {
  const targetCatalog = discoverVerificationTargetCatalog(
    input.trackedPaths,
    input.catalogs,
  );
  return "targetChanges" in input
    ? buildDocumentQualityManifest({
        revision: input.revision,
        selection: input.selection,
        targetCatalog,
        targetChanges: input.targetChanges,
      })
    : buildDocumentQualityManifest({
        revision: input.revision,
        selection: input.selection,
        targetCatalog,
      });
}

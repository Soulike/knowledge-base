import type { KnowledgeCatalogInputs } from "./adapters/knowledge-base-targets.ts";
import { parseVerificationManifest } from "./manifest-validation.ts";
import type { FullCatalogVerificationScope } from "./scope.ts";
import {
  discoverVerificationTargetCatalog,
  selectVerificationTargets,
} from "./targets.ts";
import type { VerificationTarget } from "./types.ts";

const SHA_PATTERN = /^[0-9a-f]{40}$/u;

export type TargetChangeCommit = {
  committedAt: string;
  sha: string;
  subject: string;
};

export type TargetChangeSummary = {
  changedFiles: string[];
  commitCount: number;
  commits: TargetChangeCommit[];
  targetId: string;
};

export type DocumentQualityAllSelection = {
  mode: "all";
};

export type DocumentQualityWindowSelection = {
  basis: "since-days";
  mode: "changed";
  sinceDays: number;
  windowEnd: string;
  windowStart: string;
};

export type DocumentQualityBaseRefSelection = {
  baseRef: string;
  baseRevision: string;
  basis: "base-ref";
  mode: "changed";
};

export type DocumentQualityChangedSelection =
  DocumentQualityBaseRefSelection | DocumentQualityWindowSelection;

export type DocumentQualitySelection =
  DocumentQualityAllSelection | DocumentQualityChangedSelection;

export type FullCatalogVerificationManifest = {
  revision: string;
  reviewTargetIds: string[];
  scope: FullCatalogVerificationScope;
  targetCatalog: VerificationTarget[];
};

export type DocumentQualityVerificationManifest =
  | {
      revision: string;
      reviewTargetIds: string[];
      scope: "document-quality";
      selection: DocumentQualityAllSelection;
      targetCatalog: VerificationTarget[];
    }
  | {
      revision: string;
      reviewTargetIds: string[];
      scope: "document-quality";
      selection: DocumentQualityChangedSelection;
      targetCatalog: VerificationTarget[];
      targetChanges: TargetChangeSummary[];
    };

export type VerificationManifest =
  DocumentQualityVerificationManifest | FullCatalogVerificationManifest;

type CreateVerificationManifestBaseInput = {
  catalogs: KnowledgeCatalogInputs;
  revision: string;
  trackedPaths: readonly string[];
};

export type CreateVerificationManifestInput =
  | (CreateVerificationManifestBaseInput & {
      scope: FullCatalogVerificationScope;
    })
  | (CreateVerificationManifestBaseInput & {
      scope: "document-quality";
      selection: DocumentQualityAllSelection;
    })
  | (CreateVerificationManifestBaseInput & {
      scope: "document-quality";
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
        `Content verification manifest: target change '${change.targetId}' is not present in target catalog.`,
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

export function createVerificationManifest(
  input: CreateVerificationManifestInput,
): VerificationManifest {
  const { catalogs, revision, trackedPaths } = input;
  if (!SHA_PATTERN.test(revision)) {
    throw new Error("Revision must be a lowercase 40-character Git SHA.");
  }
  const targets = discoverVerificationTargetCatalog(trackedPaths, catalogs);
  if (input.scope !== "document-quality") {
    return {
      revision,
      reviewTargetIds: selectVerificationTargets(input.scope, targets).map(
        (target) => target.id,
      ),
      scope: input.scope,
      targetCatalog: targets,
    };
  }
  if (!("targetChanges" in input)) {
    return parseVerificationManifest(
      {
        revision,
        reviewTargetIds: selectVerificationTargets(input.scope, targets).map(
          (target) => target.id,
        ),
        scope: "document-quality",
        selection: { mode: "all" },
        targetCatalog: targets,
      },
      revision,
      "document-quality",
    );
  }
  const orderedTargetChanges = orderTargetChangesByCatalog(
    targets,
    input.targetChanges,
  );
  return parseVerificationManifest(
    {
      revision,
      reviewTargetIds: orderedTargetChanges.map((change) => change.targetId),
      scope: "document-quality",
      selection: input.selection,
      targetCatalog: targets,
      targetChanges: orderedTargetChanges,
    },
    revision,
    "document-quality",
  );
}

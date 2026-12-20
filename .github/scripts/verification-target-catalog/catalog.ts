import { posix } from "node:path";

import { discoverDocumentationTargets } from "./adapters/documentation-targets.ts";
import {
  discoverKnowledgeBaseTargets,
  isKnowledgeCatalogPath,
  readKnowledgeBaseCatalogs,
  type KnowledgeCatalogInputs,
} from "./adapters/knowledge-base-targets.ts";
import { discoverMaintainedAgentContentTargets } from "./adapters/maintained-agent-content-targets.ts";
import type { VerificationTarget } from "./types.ts";

function normalizedTrackedPaths(trackedPaths: readonly string[]): string[] {
  const normalized = trackedPaths.map((filePath) => {
    if (
      filePath.length === 0 ||
      filePath.startsWith("/") ||
      filePath.includes("\\") ||
      posix.normalize(filePath) !== filePath ||
      filePath.split("/").some((segment) => segment === "..")
    ) {
      throw new Error(
        `Tracked path '${filePath}' is not a normalized repository path.`,
      );
    }
    return filePath;
  });
  return [...new Set(normalized)].sort();
}

export function discoverVerificationTargetCatalog(
  trackedPaths: readonly string[],
  catalogs: KnowledgeCatalogInputs,
): VerificationTarget[] {
  const paths = normalizedTrackedPaths(trackedPaths);
  const targets = [
    ...discoverKnowledgeBaseTargets(paths, catalogs),
    ...discoverMaintainedAgentContentTargets(paths),
    ...discoverDocumentationTargets(paths),
  ].sort((left, right) => left.id.localeCompare(right.id));

  const ownedFiles = new Set<string>();
  for (const target of targets) {
    for (const filePath of target.files) {
      if (ownedFiles.has(filePath)) {
        throw new Error(
          `Verification file '${filePath}' belongs to multiple targets.`,
        );
      }
      ownedFiles.add(filePath);
    }
  }
  return targets;
}

export {
  isKnowledgeCatalogPath,
  readKnowledgeBaseCatalogs,
  type KnowledgeCatalogInputs,
};
export type { VerificationTarget } from "./types.ts";

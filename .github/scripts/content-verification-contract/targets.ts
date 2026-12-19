import { posix } from "node:path";

import { discoverDocumentationTargets } from "./adapters/documentation-targets.ts";
import {
  discoverKnowledgeBaseTargets,
  type KnowledgeCatalogInputs,
} from "./adapters/knowledge-base-targets.ts";
import { discoverMaintainedAgentContentTargets } from "./adapters/maintained-agent-content-targets.ts";
import type { VerificationScope } from "./scope.ts";
import type { VerificationTarget } from "./types.ts";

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

export function discoverVerificationTargets(
  scope: VerificationScope,
  trackedPaths: readonly string[],
  catalogs: KnowledgeCatalogInputs,
): VerificationTarget[] {
  return selectVerificationTargets(
    scope,
    discoverVerificationTargetCatalog(trackedPaths, catalogs),
  );
}

export function selectVerificationTargets(
  scope: VerificationScope,
  targetCatalog: readonly VerificationTarget[],
): VerificationTarget[] {
  let targets: VerificationTarget[];
  switch (scope) {
    case "time-sensitive-knowledge":
      targets = targetCatalog.filter(
        (target) =>
          target.kind === "knowledge" &&
          target.knowledgeType === "time-sensitive",
      );
      break;
    case "evergreen-knowledge":
      targets = targetCatalog.filter(
        (target) =>
          target.kind === "knowledge" && target.knowledgeType === "evergreen",
      );
      break;
    case "maintained-agent-content":
      targets = targetCatalog.filter(isMaintainedAgentContentTarget);
      break;
    case "document-quality":
      targets = [...targetCatalog];
      break;
  }
  if (targets.length === 0) {
    throw new Error(
      `Verification scope '${scope}' did not discover any targets.`,
    );
  }
  return targets;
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

export type { VerificationTarget } from "./types.ts";

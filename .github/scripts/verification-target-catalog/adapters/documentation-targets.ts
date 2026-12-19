import type { DocumentationVerificationTarget } from "../types.ts";
import { isValidPluginSegment } from "./plugin-paths.ts";

const PLUGIN_README_PATTERN = /^knowledge-base\/plugins\/([^/]+)\/README\.md$/u;

function isLiveDocumentationPath(filePath: string): boolean {
  if (
    filePath === "README.md" ||
    filePath === ".github/workflows/README.md" ||
    filePath === "knowledge-base/README.md"
  ) {
    return true;
  }
  const match = PLUGIN_README_PATTERN.exec(filePath);
  return match?.[1] !== undefined && isValidPluginSegment(match[1]);
}

export function discoverDocumentationTargets(
  trackedPaths: readonly string[],
): DocumentationVerificationTarget[] {
  return trackedPaths
    .filter(isLiveDocumentationPath)
    .map<DocumentationVerificationTarget>((filePath) => ({
      files: [filePath],
      id: filePath,
      kind: "documentation",
    }))
    .sort((left, right) => left.id.localeCompare(right.id));
}

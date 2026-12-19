import { execFile } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, resolve } from "node:path";
import { promisify } from "node:util";

import {
  discoverVerificationTargetCatalog,
  readKnowledgeBaseCatalogs,
} from "../verification-target-catalog/catalog.ts";
import { createDocumentQualityManifest } from "./manifest.ts";
import type { DocumentQualityManifest } from "./manifest-validation.ts";
import {
  parseDocumentQualitySelectionRequest,
  resolveDocumentQualitySelection,
} from "./selection.ts";

const executeFile = promisify(execFile);

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} is required.`);
  }
  return value;
}

const workspace = resolve(required("GITHUB_WORKSPACE"));
const outputPath = required("DOCUMENT_QUALITY_TARGET_MANIFEST");
if (!isAbsolute(outputPath)) {
  throw new Error("DOCUMENT_QUALITY_TARGET_MANIFEST must be absolute.");
}
const selectionRequest = parseDocumentQualitySelectionRequest(process.env);

const [{ stdout: revisionOutput }, { stdout: trackedOutput }] =
  await Promise.all([
    executeFile("git", ["rev-parse", "HEAD"], { cwd: workspace }),
    executeFile("git", ["ls-files", "-z"], {
      cwd: workspace,
      encoding: "buffer",
      maxBuffer: 10 * 1024 * 1024,
    }),
  ]);

const revision = revisionOutput.trim();
const trackedPaths = trackedOutput
  .toString("utf8")
  .split("\0")
  .filter((filePath) => filePath.length > 0);
const catalogs = await readKnowledgeBaseCatalogs(workspace, trackedPaths);
const targetCatalog = discoverVerificationTargetCatalog(trackedPaths, catalogs);
const resolved = await resolveDocumentQualitySelection(
  workspace,
  revision,
  targetCatalog,
  selectionRequest,
);

const manifest: DocumentQualityManifest =
  "targetChanges" in resolved
    ? createDocumentQualityManifest({
        catalogs,
        revision,
        selection: resolved.selection,
        targetChanges: resolved.targetChanges,
        trackedPaths,
      })
    : createDocumentQualityManifest({
        catalogs,
        revision,
        selection: resolved.selection,
        trackedPaths,
      });

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${JSON.stringify(manifest, null, 2)}\n`, {
  encoding: "utf8",
  flag: "wx",
  mode: 0o600,
});
process.stdout.write(
  `Prepared ${String(manifest.reviewTargetIds.length)} document-quality review targets from a ${String(manifest.targetCatalog.length)}-target catalog at ${outputPath}.\n`,
);

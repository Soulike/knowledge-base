import { execFile } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, resolve } from "node:path";
import { promisify } from "node:util";

import {
  parseDocumentQualitySelectionRequest,
  resolveDocumentQualitySelection,
} from "./document-quality-selection.ts";
import { readKnowledgeBaseCatalogs } from "../content-verification-contract/adapters/knowledge-base-targets.ts";
import {
  createVerificationManifest,
  type VerificationManifest,
} from "../content-verification-contract/manifest.ts";
import { parseVerificationScope } from "../content-verification-contract/scope.ts";
import { discoverVerificationTargetCatalog } from "../content-verification-contract/targets.ts";

const executeFile = promisify(execFile);

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} is required.`);
  }
  return value;
}

const workspace = resolve(required("GITHUB_WORKSPACE"));
const outputPath = required("CONTENT_VERIFICATION_TARGET_MANIFEST");
const scope = parseVerificationScope(required("CONTENT_VERIFICATION_SCOPE"));
if (!isAbsolute(outputPath)) {
  throw new Error("CONTENT_VERIFICATION_TARGET_MANIFEST must be absolute.");
}
const documentQualityRequest = parseDocumentQualitySelectionRequest(
  scope,
  process.env,
);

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

let manifest: VerificationManifest;
if (scope === "document-quality") {
  if (documentQualityRequest === undefined) {
    throw new Error("Expected document-quality selection request.");
  }
  const targetCatalog = discoverVerificationTargetCatalog(
    trackedPaths,
    catalogs,
  );
  const resolved = await resolveDocumentQualitySelection(
    workspace,
    revision,
    targetCatalog,
    documentQualityRequest,
  );
  manifest =
    "targetChanges" in resolved
      ? createVerificationManifest({
          catalogs,
          revision,
          scope,
          selection: resolved.selection,
          targetChanges: resolved.targetChanges,
          trackedPaths,
        })
      : createVerificationManifest({
          catalogs,
          revision,
          scope,
          selection: resolved.selection,
          trackedPaths,
        });
} else {
  manifest = createVerificationManifest({
    catalogs,
    revision,
    scope,
    trackedPaths,
  });
}

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${JSON.stringify(manifest, null, 2)}\n`, {
  encoding: "utf8",
  flag: "wx",
  mode: 0o600,
});
process.stdout.write(
  `Prepared ${String(manifest.reviewTargetIds.length)} review targets from a ${String(manifest.targetCatalog.length)}-target catalog at ${outputPath}.\n`,
);

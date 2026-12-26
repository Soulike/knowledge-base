import { execFile } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, resolve } from "node:path";
import { promisify } from "node:util";

import { readKnowledgeBaseCatalogs } from "../verification-target-catalog/catalog.ts";
import { createContentVerificationManifest } from "./manifest.ts";
import {
  CONTENT_VERIFICATION_BATCH_ENV,
  CONTENT_VERIFICATION_NOW_ENV,
  CONTENT_VERIFICATION_SCOPE_ENV,
  CONTENT_VERIFICATION_TARGET_MANIFEST_ENV,
  getContentVerificationBatchPolicy,
  isContentVerificationBucketIndex,
  parseContentVerificationScope,
  parseContentVerificationUtcInstant,
  resolveContentVerificationAutoBatch,
  type ContentVerificationBatch,
  type ContentVerificationScope,
} from "./scope.ts";

const executeFile = promisify(execFile);

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} is required.`);
  }
  return value;
}

function resolveBatch(
  scope: ContentVerificationScope,
  env: NodeJS.ProcessEnv,
): ContentVerificationBatch {
  const batch = env[CONTENT_VERIFICATION_BATCH_ENV]?.trim() ?? "";
  switch (batch) {
    case "all":
      return { mode: "all" };
    case "":
    case "auto": {
      const now = env[CONTENT_VERIFICATION_NOW_ENV]?.trim() ?? "";
      return resolveContentVerificationAutoBatch(
        scope,
        now.length === 0
          ? new Date()
          : parseContentVerificationUtcInstant(
              now,
              CONTENT_VERIFICATION_NOW_ENV,
            ),
      );
    }
    default: {
      const { bucketCount } = getContentVerificationBatchPolicy(scope);
      const bucketIndex = Number(batch);
      if (
        !isContentVerificationBucketIndex(bucketIndex, bucketCount) ||
        String(bucketIndex) !== batch
      ) {
        throw new Error(
          `${CONTENT_VERIFICATION_BATCH_ENV} must be "auto", "all", or an integer from 1 to ${String(bucketCount)}.`,
        );
      }
      return { mode: "bucket", bucketCount, bucketIndex, selectedBy: "manual" };
    }
  }
}

const workspace = resolve(required("GITHUB_WORKSPACE"));
const outputPath = required(CONTENT_VERIFICATION_TARGET_MANIFEST_ENV);
const scope = parseContentVerificationScope(
  required(CONTENT_VERIFICATION_SCOPE_ENV),
);
if (!isAbsolute(outputPath)) {
  throw new Error(
    `${CONTENT_VERIFICATION_TARGET_MANIFEST_ENV} must be absolute.`,
  );
}
const batch = resolveBatch(scope, process.env);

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

const manifest = createContentVerificationManifest({
  batch,
  catalogs,
  revision,
  scope,
  trackedPaths,
});

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${JSON.stringify(manifest, null, 2)}\n`, {
  encoding: "utf8",
  flag: "wx",
  mode: 0o600,
});
process.stdout.write(
  `Prepared ${String(manifest.reviewTargetIds.length)} review targets from a ${String(manifest.targetCatalog.length)}-target catalog at ${outputPath}.\n`,
);

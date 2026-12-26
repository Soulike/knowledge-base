import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { copyFile, mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const executeFile = promisify(execFile);
const revision = "a".repeat(40);
const manifest = {
  batch: { mode: "all" },
  revision,
  reviewTargetIds: ["knowledge/a.md"],
  scope: "time-sensitive-knowledge",
  targetCatalog: [
    {
      files: ["knowledge/a.md"],
      id: "knowledge/a.md",
      kind: "knowledge",
      knowledgeType: "time-sensitive",
    },
  ],
};
const script = fileURLToPath(new URL("./gate-cli.ts", import.meta.url));

async function runGate(
  items: unknown[],
  options: {
    agentResult?: string;
    gateScript?: string;
    manifestFileName?: string;
    manifestOverride?: Record<string, unknown>;
    scope?: string;
  } = {},
): Promise<string> {
  const gateScript = options.gateScript ?? script;
  const manifestData = options.manifestOverride ?? manifest;
  const scope = options.scope ?? String(manifestData.scope);
  const manifestFileName =
    options.manifestFileName ?? "content-verification-targets.json";
  const directory = await mkdtemp(
    join(tmpdir(), "content-verification-gate-cli-"),
  );
  const nested = join(directory, "nested");
  await mkdir(nested);
  try {
    await Promise.all([
      writeFile(
        join(directory, manifestFileName),
        JSON.stringify(manifestData),
      ),
      writeFile(
        join(nested, "agent_output.json"),
        JSON.stringify({ errors: [], items }),
      ),
    ]);
    const { stdout } = await executeFile(process.execPath, [gateScript], {
      env: {
        ...process.env,
        CONTENT_VERIFICATION_AGENT_RESULT: options.agentResult ?? "success",
        CONTENT_VERIFICATION_ARTIFACT_DIRECTORY: directory,
        CONTENT_VERIFICATION_EXPECTED_REVISION: revision,
        CONTENT_VERIFICATION_SCOPE: scope,
      },
    });
    return stdout;
  } finally {
    await rm(directory, { force: true, recursive: true });
  }
}

async function runIsolatedGate(
  items: unknown[],
  options: {
    agentResult?: string;
    manifestFileName?: string;
    manifestOverride?: Record<string, unknown>;
    scope?: string;
  } = {},
): Promise<string> {
  const directory = await mkdtemp(
    join(tmpdir(), "content-verification-gate-runtime-"),
  );
  try {
    const entryDirectory = join(directory, "content-verification");
    const targetCatalogDirectory = join(
      directory,
      "verification-target-catalog",
    );
    const reducerDirectory = join(directory, "verification-finding-reducer");
    await Promise.all([
      mkdir(entryDirectory),
      mkdir(targetCatalogDirectory),
      mkdir(reducerDirectory),
    ]);
    for (const file of [
      "gate-cli.ts",
      "manifest-validation.ts",
      "result.ts",
      "scope.ts",
    ]) {
      await copyFile(
        new URL(`./${file}`, import.meta.url),
        join(entryDirectory, file),
      );
    }
    await copyFile(
      new URL(
        "../verification-target-catalog/target-validation.ts",
        import.meta.url,
      ),
      join(targetCatalogDirectory, "target-validation.ts"),
    );
    for (const file of ["artifacts.ts", "finding-events.ts"]) {
      await copyFile(
        new URL(`../verification-finding-reducer/${file}`, import.meta.url),
        join(reducerDirectory, file),
      );
    }
    return await runGate(items, {
      ...options,
      gateScript: join(entryDirectory, "gate-cli.ts"),
    });
  } finally {
    await rm(directory, { force: true, recursive: true });
  }
}

describe("content-verification gate-cli", () => {
  it("accepts noop, modification-required, and verification-inconclusive findings without workspace dependencies", async () => {
    assert.match(
      await runIsolatedGate([
        { type: "noop", message: "Review completed with no findings." },
      ]),
      /0 finding\(s\)/u,
    );
    assert.match(
      await runIsolatedGate([
        {
          type: "add_finding",
          finding_id: "mod-1",
          target_id: "knowledge/a.md",
          classification: "modification-required",
          finding: "Claim is outdated.",
        },
        {
          type: "add_finding",
          finding_id: "inc-1",
          target_id: "knowledge/a.md",
          classification: "verification-inconclusive",
          finding: "Upstream source unavailable.",
        },
      ]),
      /2 finding\(s\)/u,
    );
  });

  it("accepts an empty bucket with noop but rejects an injected target or missing category", async () => {
    const emptyBucket = {
      ...manifest,
      batch: {
        mode: "bucket",
        bucketCount: 2,
        bucketIndex: 2,
        selectedBy: "manual",
      },
      reviewTargetIds: [],
    };
    const noop = [{ type: "noop", message: "The selected bucket is empty." }];

    assert.match(
      await runIsolatedGate(noop, { manifestOverride: emptyBucket }),
      /0 finding\(s\)/u,
    );
    await assert.rejects(
      () => runGate([], { manifestOverride: emptyBucket }),
      /empty finding result requires a terminal noop/u,
    );
    await assert.rejects(
      () =>
        runGate(noop, {
          manifestOverride: {
            ...emptyBucket,
            reviewTargetIds: manifest.reviewTargetIds,
          },
        }),
      /manifest review target ids do not match the selected scope batch/u,
    );
    await assert.rejects(
      () =>
        runGate(noop, {
          manifestOverride: {
            ...emptyBucket,
            targetCatalog: [
              { files: ["README.md"], id: "README.md", kind: "documentation" },
            ],
          },
        }),
      /did not discover any targets/u,
    );
  });

  it("rejects empty review subsets, wrong scopes, wrong manifest filenames, failed agent runs, incomplete reports, and missing noop", async () => {
    await assert.rejects(
      () =>
        runIsolatedGate([{ type: "noop", message: "No findings." }], {
          manifestOverride: { ...manifest, reviewTargetIds: [] },
        }),
      /manifest review target ids do not match the selected scope batch/u,
    );
    await assert.rejects(
      () =>
        runIsolatedGate([{ type: "noop", message: "No findings." }], {
          scope: "document-quality",
        }),
      /Content verification scope must be one of/u,
    );
    await assert.rejects(
      () =>
        runIsolatedGate([{ type: "noop", message: "No findings." }], {
          manifestFileName: "document-quality-targets.json",
        }),
      /expected exactly one content-verification-targets\.json, found 0/u,
    );
    await assert.rejects(
      () =>
        runGate([{ type: "noop", message: "No findings." }], {
          agentResult: "failure",
        }),
      /Agent job did not succeed/u,
    );
    for (const type of [
      "report_incomplete",
      "report_missing_tool",
      "report_missing_data",
    ]) {
      await assert.rejects(
        () =>
          runGate([
            {
              type: "add_finding",
              finding_id: "earlier-finding",
              target_id: "knowledge/a.md",
              classification: "modification-required",
              finding: "Recorded before review became incomplete.",
            },
            { type, reason: "Required capability unavailable." },
          ]),
        /Agent reported incomplete work/u,
      );
    }
    await assert.rejects(
      () => runGate([]),
      /empty finding result requires a terminal noop/u,
    );
  });
});

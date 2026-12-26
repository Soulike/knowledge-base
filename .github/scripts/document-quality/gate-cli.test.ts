import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { copyFile, mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { promisify } from "node:util";

const executeFile = promisify(execFile);
const revision = "a".repeat(40);

const quietManifest = {
  revision,
  reviewTargetIds: [],
  scope: "document-quality",
  selection: {
    admittedFileCount: 0,
    basis: "since-days",
    maxFiles: 10,
    mode: "changed",
    selectedFileCount: 0,
    sinceDays: 8,
    windowEnd: "2026-12-19T12:00:00Z",
    windowStart: "2026-12-11T12:00:00Z",
  },
  targetCatalog: [
    {
      files: ["AGENTS.md"],
      id: "AGENTS.md",
      kind: "agent-content",
    },
    {
      files: ["README.md"],
      id: "README.md",
      kind: "documentation",
    },
  ],
  targetChanges: [],
};

const activeManifest = {
  ...quietManifest,
  reviewTargetIds: ["README.md"],
  selection: {
    ...quietManifest.selection,
    admittedFileCount: 1,
    selectedFileCount: 1,
  },
  targetChanges: [
    {
      changedFiles: ["README.md"],
      changedLines: 50,
      commitCount: 1,
      commits: [
        {
          committedAt: "2026-12-18T10:00:00Z",
          sha: "1".repeat(40),
          subject: "docs: revise README",
        },
      ],
      targetId: "README.md",
    },
  ],
};

async function runIsolatedGate(
  items: unknown[],
  options: {
    agentResult?: string;
    manifestFileName?: string;
    manifestOverride?: Record<string, unknown>;
  } = {},
): Promise<string> {
  const runtimeDirectory = await mkdtemp(
    join(tmpdir(), "document-quality-gate-runtime-"),
  );
  const artifactDirectory = await mkdtemp(
    join(tmpdir(), "document-quality-gate-artifacts-"),
  );
  try {
    const entryDirectory = join(runtimeDirectory, "document-quality");
    const targetCatalogDirectory = join(
      runtimeDirectory,
      "verification-target-catalog",
    );
    const reducerDirectory = join(
      runtimeDirectory,
      "verification-finding-reducer",
    );
    const nestedOutput = join(artifactDirectory, "nested");
    await Promise.all([
      mkdir(entryDirectory),
      mkdir(targetCatalogDirectory),
      mkdir(reducerDirectory),
      mkdir(nestedOutput),
    ]);
    for (const file of ["gate-cli.ts", "manifest-validation.ts", "result.ts"]) {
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

    const manifestFileName =
      options.manifestFileName ?? "document-quality-targets.json";
    const manifestData = options.manifestOverride ?? activeManifest;
    await Promise.all([
      writeFile(
        join(artifactDirectory, manifestFileName),
        JSON.stringify(manifestData),
      ),
      writeFile(
        join(nestedOutput, "agent_output.json"),
        JSON.stringify({ errors: [], items }),
      ),
    ]);

    const { stdout } = await executeFile(
      process.execPath,
      [join(entryDirectory, "gate-cli.ts")],
      {
        env: {
          ...process.env,
          DOCUMENT_QUALITY_AGENT_RESULT: options.agentResult ?? "success",
          DOCUMENT_QUALITY_ARTIFACT_DIRECTORY: artifactDirectory,
          DOCUMENT_QUALITY_EXPECTED_REVISION: revision,
        },
      },
    );
    return stdout;
  } finally {
    await rm(runtimeDirectory, { force: true, recursive: true });
    await rm(artifactDirectory, { force: true, recursive: true });
  }
}

describe("document-quality gate-cli", () => {
  it("accepts quiet empty-window noop and modification-required findings without workspace dependencies", async () => {
    assert.match(
      await runIsolatedGate(
        [{ type: "noop", message: "No live documents changed in window." }],
        { manifestOverride: quietManifest },
      ),
      /0 finding\(s\)/u,
    );
    assert.match(
      await runIsolatedGate([
        {
          type: "add_finding",
          finding_id: "readme-drift",
          target_id: "README.md",
          classification: "modification-required",
          finding: "README states contradictory setup steps.",
        },
      ]),
      /1 finding\(s\)/u,
    );
  });

  it("rejects inconsistent selected-file counts before accepting agent output", async () => {
    await assert.rejects(
      () =>
        runIsolatedGate([{ type: "noop", message: "No findings." }], {
          manifestOverride: {
            ...activeManifest,
            selection: {
              ...activeManifest.selection,
              admittedFileCount: 2,
              selectedFileCount: 2,
            },
          },
        }),
      /selectedFileCount must match the number of files in targetChanges/u,
    );
  });

  it("rejects verification-inconclusive on add or update, unselected targets, incomplete work, wrong manifest filename, missing noop, and failed agent runs", async () => {
    await assert.rejects(
      () =>
        runIsolatedGate([
          {
            type: "add_finding",
            finding_id: "inconclusive-add",
            target_id: "README.md",
            classification: "verification-inconclusive",
            finding: "Inconclusive findings are forbidden.",
          },
        ]),
      /classification 'verification-inconclusive' is not allowed/u,
    );
    await assert.rejects(
      () =>
        runIsolatedGate([
          {
            type: "add_finding",
            finding_id: "downgraded-update",
            target_id: "README.md",
            classification: "modification-required",
            finding: "Initial defect.",
          },
          {
            type: "update_finding",
            finding_id: "downgraded-update",
            target_id: "README.md",
            classification: "verification-inconclusive",
            finding: "Cannot downgrade.",
          },
        ]),
      /classification 'verification-inconclusive' is not allowed/u,
    );
    await assert.rejects(
      () =>
        runIsolatedGate([
          {
            type: "add_finding",
            finding_id: "unselected-target",
            target_id: "AGENTS.md",
            classification: "modification-required",
            finding: "Target exists in catalog but was not selected.",
          },
        ]),
      /outside the review subset/u,
    );
    for (const type of [
      "report_incomplete",
      "report_missing_tool",
      "report_missing_data",
    ]) {
      await assert.rejects(
        () => runIsolatedGate([{ type, reason: "Git history unreadable." }]),
        /Agent reported incomplete work/u,
      );
    }
    await assert.rejects(
      () => runIsolatedGate([]),
      /empty finding result requires a terminal noop/u,
    );
    await assert.rejects(
      () =>
        runIsolatedGate([{ type: "noop", message: "No findings." }], {
          manifestFileName: "content-verification-targets.json",
        }),
      /expected exactly one document-quality-targets\.json, found 0/u,
    );
    await assert.rejects(
      () =>
        runIsolatedGate([{ type: "noop", message: "No findings." }], {
          agentResult: "failure",
        }),
      /Agent job did not succeed/u,
    );
  });
});

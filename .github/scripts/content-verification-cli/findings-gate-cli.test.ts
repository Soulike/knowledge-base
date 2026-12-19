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
const script = fileURLToPath(
  new URL("./findings-gate-cli.ts", import.meta.url),
);

async function runGate(
  items: unknown[],
  options: {
    gateScript?: string;
    manifestOverride?: Record<string, unknown>;
    scope?: string;
  } = {},
): Promise<void> {
  const gateScript = options.gateScript ?? script;
  const manifestData = options.manifestOverride ?? manifest;
  const scope = options.scope ?? String(manifestData.scope);
  const directory = await mkdtemp(
    join(tmpdir(), "content-verification-findings-gate-"),
  );
  const nested = join(directory, "nested");
  await mkdir(nested);
  try {
    await Promise.all([
      writeFile(
        join(directory, "content-verification-targets.json"),
        JSON.stringify(manifestData),
      ),
      writeFile(
        join(nested, "agent_output.json"),
        JSON.stringify({ errors: [], items }),
      ),
    ]);
    await executeFile(process.execPath, [gateScript], {
      env: {
        ...process.env,
        CONTENT_VERIFICATION_AGENT_RESULT: "success",
        CONTENT_VERIFICATION_ARTIFACT_DIRECTORY: directory,
        CONTENT_VERIFICATION_EXPECTED_REVISION: revision,
        CONTENT_VERIFICATION_SCOPE: scope,
      },
    });
  } finally {
    await rm(directory, { force: true, recursive: true });
  }
}

async function runIsolatedGate(
  items: unknown[],
  options: {
    manifestOverride?: Record<string, unknown>;
    scope?: string;
  } = {},
): Promise<void> {
  const directory = await mkdtemp(
    join(tmpdir(), "content-verification-findings-runtime-"),
  );
  try {
    const cliDirectory = join(directory, "content-verification-cli");
    const contractDirectory = join(directory, "content-verification-contract");
    await Promise.all([mkdir(cliDirectory), mkdir(contractDirectory)]);
    for (const file of ["artifacts.ts", "findings-gate-cli.ts"]) {
      await copyFile(
        new URL(`./${file}`, import.meta.url),
        join(cliDirectory, file),
      );
    }
    for (const file of [
      "finding-events.ts",
      "manifest-validation.ts",
      "result.ts",
      "scope.ts",
    ]) {
      await copyFile(
        new URL(`../content-verification-contract/${file}`, import.meta.url),
        join(contractDirectory, file),
      );
    }
    await runGate(items, {
      ...options,
      gateScript: join(cliDirectory, "findings-gate-cli.ts"),
    });
  } finally {
    await rm(directory, { force: true, recursive: true });
  }
}

const quietDocumentQualityManifest = {
  revision,
  reviewTargetIds: [],
  scope: "document-quality",
  selection: {
    basis: "since-days",
    mode: "changed",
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

const activeDocumentQualityManifest = {
  ...quietDocumentQualityManifest,
  reviewTargetIds: ["README.md"],
  targetChanges: [
    {
      changedFiles: ["README.md"],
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

describe("content verification findings gate CLI", () => {
  it("accepts a downloaded no-action completion", async () => {
    await assert.doesNotReject(() =>
      runGate([
        { type: "noop", message: "Review completed with no findings." },
      ]),
    );
  });

  it("runs without installed workspace dependencies", async () => {
    await assert.doesNotReject(() =>
      runIsolatedGate([{ type: "noop", message: "No action is needed." }]),
    );
  });

  it("enforces document-quality empty-window noop and modification-required rules without workspace dependencies", async () => {
    await assert.doesNotReject(() =>
      runIsolatedGate(
        [{ type: "noop", message: "No live documents changed in window." }],
        { manifestOverride: quietDocumentQualityManifest },
      ),
    );
    await assert.doesNotReject(() =>
      runIsolatedGate(
        [
          {
            type: "add_finding",
            finding_id: "readme-drift",
            target_id: "README.md",
            classification: "modification-required",
            finding: "README states contradictory setup steps.",
          },
        ],
        { manifestOverride: activeDocumentQualityManifest },
      ),
    );
    await assert.rejects(
      () =>
        runIsolatedGate(
          [
            {
              type: "add_finding",
              finding_id: "inconclusive-readme",
              target_id: "README.md",
              classification: "verification-inconclusive",
              finding:
                "Inconclusive findings are forbidden for document-quality.",
            },
          ],
          { manifestOverride: activeDocumentQualityManifest },
        ),
      /document-quality findings must use classification modification-required/u,
    );
    await assert.rejects(
      () =>
        runIsolatedGate(
          [
            {
              type: "add_finding",
              finding_id: "unselected-target",
              target_id: "AGENTS.md",
              classification: "modification-required",
              finding: "Target exists in catalog but was not selected.",
            },
          ],
          { manifestOverride: activeDocumentQualityManifest },
        ),
      /outside the review subset/u,
    );
    await assert.rejects(
      () =>
        runIsolatedGate(
          [{ type: "report_incomplete", reason: "Git history unreadable." }],
          { manifestOverride: activeDocumentQualityManifest },
        ),
      /Agent reported incomplete work/u,
    );
    await assert.rejects(
      () =>
        runIsolatedGate([{ type: "noop", message: "No findings." }], {
          manifestOverride: { ...manifest, reviewTargetIds: [] },
        }),
      /review target ids must be a non-empty array/u,
    );
  });

  it("exits nonzero for downloaded incomplete work", async () => {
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
              finding: "A finding recorded before review became incomplete.",
            },
            {
              type,
              reason: "Required review capability or target data unavailable.",
            },
          ]),
        /Agent reported incomplete work/u,
      );
    }
  });

  it("rejects a missing completion signal", async () => {
    await assert.rejects(
      () => runGate([]),
      /empty finding result requires a terminal noop/u,
    );
  });
});

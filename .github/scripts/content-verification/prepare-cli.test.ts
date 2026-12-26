import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { parseContentVerificationManifest } from "./manifest-validation.ts";

const executeFile = promisify(execFile);
const script = fileURLToPath(new URL("./prepare-cli.ts", import.meta.url));

async function runGit(
  cwd: string,
  args: readonly string[],
  extraEnv: Readonly<Record<string, string>> = {},
): Promise<string> {
  const { stdout } = await executeFile("git", [...args], {
    cwd,
    env: { ...process.env, ...extraEnv },
  });
  return stdout.trim();
}

async function commitRepoFiles(
  files: Readonly<Record<string, string>>,
): Promise<{ directory: string; revision: string }> {
  const directory = await mkdtemp(
    join(tmpdir(), "content-verification-prepare-cli-"),
  );
  try {
    await runGit(directory, ["init", "-b", "main"]);
    await runGit(directory, ["config", "user.name", "Test"]);
    await runGit(directory, ["config", "user.email", "test@example.com"]);
    for (const [relativePath, content] of Object.entries(files)) {
      const fullPath = join(directory, relativePath);
      await mkdir(join(fullPath, ".."), { recursive: true });
      await writeFile(fullPath, content, "utf8");
    }
    await runGit(directory, ["add", "-A"]);
    await runGit(directory, ["commit", "-m", "init"], {
      GIT_AUTHOR_DATE: "2026-12-18T12:00:00Z",
      GIT_COMMITTER_DATE: "2026-12-18T12:00:00Z",
    });
    const revision = await runGit(directory, ["rev-parse", "HEAD"]);
    return { directory, revision };
  } catch (error) {
    await rm(directory, { force: true, recursive: true });
    throw error;
  }
}

async function runPrepare(
  workspace: string,
  scope: string,
  options: { batch?: string; now?: string; outputPath?: string } = {},
): Promise<unknown> {
  const outputDirectory = await mkdtemp(
    join(tmpdir(), "content-verification-prepare-out-"),
  );
  const outputPath =
    options.outputPath ?? join(outputDirectory, "manifest.json");
  try {
    await executeFile(process.execPath, [script], {
      env: {
        ...process.env,
        CONTENT_VERIFICATION_BATCH: options.batch,
        CONTENT_VERIFICATION_NOW: options.now,
        CONTENT_VERIFICATION_SCOPE: scope,
        CONTENT_VERIFICATION_TARGET_MANIFEST: outputPath,
        GITHUB_WORKSPACE: workspace,
        TZ: "America/Los_Angeles",
      },
    });
    return JSON.parse(await readFile(outputPath, "utf8")) as unknown;
  } finally {
    await rm(outputDirectory, { force: true, recursive: true });
  }
}

function catalogMarkdown(rows: Array<[string, string]>): string {
  const lines = rows.map(
    ([path, type]) => `| [knowledge/${path}](${path}) | ${type} |`,
  );
  return `# Knowledge catalog

## Documents

| File Path | Knowledge Type |
| --- | --- |
${lines.join("\n")}
`;
}

describe("content-verification prepare-cli", { concurrency: 3 }, () => {
  it("defaults to UTC calendar buckets across a year boundary and monthly schedule delays", async (t) => {
    const { directory, revision } = await commitRepoFiles({
      "AGENTS.md": "# Instructions\n",
      "knowledge-base/plugins/knowledge-base/knowledge/index.md":
        catalogMarkdown([["base.md", "evergreen"]]),
      "knowledge-base/plugins/knowledge-base/knowledge/base.md": "# Base\n",
    });
    t.after(() => rm(directory, { force: true, recursive: true }));
    const scope = "maintained-agent-content";

    for (const [batch, now, bucketIndex] of [
      [undefined, "2026-12-31T23:59:59.999Z", 3],
      ["", "2027-01-01T00:00:00.000Z", 1],
      ["auto", "2027-02-17T00:30:00.000Z", 2],
    ] as const) {
      const manifest = parseContentVerificationManifest(
        await runPrepare(directory, scope, {
          ...(batch === undefined ? {} : { batch }),
          now,
        }),
        revision,
        scope,
      );
      assert.deepEqual(manifest.batch, {
        mode: "bucket",
        bucketCount: 3,
        bucketIndex,
        resolvedAt: now,
        selectedBy: "auto",
      });
    }
  });

  it("switches twice-monthly buckets at UTC midnight on the 15th, not at the cron hour", async (t) => {
    const { directory, revision } = await commitRepoFiles({
      "knowledge-base/plugins/knowledge-base/knowledge/index.md":
        catalogMarkdown([["base.md", "time-sensitive"]]),
      "knowledge-base/plugins/knowledge-base/knowledge/base.md": "# Base\n",
    });
    t.after(() => rm(directory, { force: true, recursive: true }));
    const scope = "time-sensitive-knowledge";

    for (const [now, bucketIndex] of [
      ["2026-12-14T23:59:59.999Z", 1],
      ["2026-12-15T00:00:00.000Z", 2],
      ["2026-12-29T23:00:00.000Z", 2],
      ["2027-01-02T00:00:00.000Z", 1],
    ] as const) {
      const manifest = parseContentVerificationManifest(
        await runPrepare(directory, scope, { now }),
        revision,
        scope,
      );
      assert.deepEqual(manifest.batch, {
        mode: "bucket",
        bucketCount: 2,
        bucketIndex,
        resolvedAt: now,
        selectedBy: "auto",
      });
      assert.deepEqual(
        manifest.reviewTargetIds,
        bucketIndex === 2
          ? ["knowledge-base/plugins/knowledge-base/knowledge/base.md"]
          : [],
      );
    }
  });

  it("manually selects a complete, disjoint hash partition that survives catalog churn", async (t) => {
    const scope = "evergreen-knowledge";
    const knowledgeDirectory =
      "knowledge-base/plugins/knowledge-base/knowledge";

    for (const buckets of [
      [["a.md"], ["b.md"], ["d.md"]],
      [["c.md"], ["b.md", "e.md"], ["d.md"]],
    ]) {
      const leaves = buckets.flat();
      const { directory, revision } = await commitRepoFiles({
        [`${knowledgeDirectory}/index.md`]: catalogMarkdown(
          leaves.map((leaf) => [leaf, "evergreen"]),
        ),
        ...Object.fromEntries(
          leaves.map((leaf) => [`${knowledgeDirectory}/${leaf}`, "# Leaf\n"]),
        ),
      });
      t.after(() => rm(directory, { force: true, recursive: true }));

      for (const [offset, expectedLeaves] of buckets.entries()) {
        const bucketIndex = offset + 1;
        const manifest = parseContentVerificationManifest(
          await runPrepare(directory, scope, { batch: String(bucketIndex) }),
          revision,
          scope,
        );
        assert.deepEqual(manifest.batch, {
          mode: "bucket",
          bucketCount: 3,
          bucketIndex,
          selectedBy: "manual",
        });
        assert.deepEqual(
          manifest.reviewTargetIds,
          expectedLeaves.map((leaf) => `${knowledgeDirectory}/${leaf}`),
        );
      }
    }
  });

  it("trims batch inputs and treats empty or whitespace-only CONTENT_VERIFICATION_NOW as unset", async (t) => {
    const { directory, revision } = await commitRepoFiles({
      "knowledge-base/plugins/knowledge-base/knowledge/index.md":
        catalogMarkdown([["base.md", "time-sensitive"]]),
      "knowledge-base/plugins/knowledge-base/knowledge/base.md": "# Base\n",
    });
    t.after(() => rm(directory, { force: true, recursive: true }));
    const scope = "time-sensitive-knowledge";

    const trimmedManual = parseContentVerificationManifest(
      await runPrepare(directory, scope, { batch: "  2  " }),
      revision,
      scope,
    );
    assert.deepEqual(trimmedManual.batch, {
      mode: "bucket",
      bucketCount: 2,
      bucketIndex: 2,
      selectedBy: "manual",
    });

    const trimmedAll = parseContentVerificationManifest(
      await runPrepare(directory, scope, { batch: " all " }),
      revision,
      scope,
    );
    assert.deepEqual(trimmedAll.batch, { mode: "all" });

    for (const [batch, now] of [
      ["   ", ""],
      [" auto ", "   "],
    ] as const) {
      const beforeMs = Date.now();
      const manifest = parseContentVerificationManifest(
        await runPrepare(directory, scope, { batch, now }),
        revision,
        scope,
      );
      const afterMs = Date.now();
      assert.equal(manifest.batch.mode, "bucket");
      assert.equal(manifest.batch.selectedBy, "auto");
      const resolvedMs = Date.parse(manifest.batch.resolvedAt);
      assert.ok(
        resolvedMs >= beforeMs - 1000 && resolvedMs <= afterMs + 1000,
        `Expected resolvedAt '${manifest.batch.resolvedAt}' near current UTC time.`,
      );
    }

    const trimmedNow = parseContentVerificationManifest(
      await runPrepare(directory, scope, {
        batch: " auto ",
        now: " 2026-12-15T00:00:00.000Z ",
      }),
      revision,
      scope,
    );
    assert.deepEqual(trimmedNow.batch, {
      mode: "bucket",
      bucketCount: 2,
      bucketIndex: 2,
      resolvedAt: "2026-12-15T00:00:00.000Z",
      selectedBy: "auto",
    });

    await assert.rejects(
      () => runPrepare(directory, scope, { now: "not-a-timestamp" }),
      /CONTENT_VERIFICATION_NOW must be a valid ISO-8601 UTC timestamp/u,
    );
  });

  it("rejects malformed batches and integers outside the category's bucket range", async (t) => {
    const { directory } = await commitRepoFiles({
      "knowledge-base/plugins/knowledge-base/knowledge/index.md":
        catalogMarkdown([["base.md", "time-sensitive"]]),
      "knowledge-base/plugins/knowledge-base/knowledge/base.md": "# Base\n",
    });
    t.after(() => rm(directory, { force: true, recursive: true }));

    for (const batch of ["0", "3", "2.0", "1e0", "garbage"]) {
      await assert.rejects(
        () => runPrepare(directory, "time-sensitive-knowledge", { batch }),
        /CONTENT_VERIFICATION_BATCH must be "auto", "all", or an integer from 1 to 2/u,
      );
    }
  });

  it("builds a validated category manifest across isomorphic plugins", async () => {
    const { directory, revision } = await commitRepoFiles({
      "README.md": "# Root\n",
      "knowledge-base/plugins/knowledge-base/knowledge/index.md":
        catalogMarkdown([["base.md", "evergreen"]]),
      "knowledge-base/plugins/knowledge-base/knowledge/base.md": "# Base\n",
      "knowledge-base/plugins/codex/knowledge/index.md": catalogMarkdown([
        ["provider.md", "time-sensitive"],
      ]),
      "knowledge-base/plugins/codex/knowledge/provider.md": "# Provider\n",
      "knowledge-base/plugins/codex/references/setup.md": "# Setup\n",
      "knowledge-base/plugins/codex/skills/handbook-codex/SKILL.md":
        "# Codex\n",
    });

    try {
      const manifest = parseContentVerificationManifest(
        await runPrepare(directory, "evergreen-knowledge", { batch: "all" }),
        revision,
        "evergreen-knowledge",
      );
      assert.deepEqual(manifest.reviewTargetIds, [
        "knowledge-base/plugins/knowledge-base/knowledge/base.md",
      ]);
      assert.deepEqual(
        manifest.targetCatalog.map((target) => target.id),
        [
          "knowledge-base/plugins/codex/knowledge/provider.md",
          "knowledge-base/plugins/codex/references/setup.md",
          "knowledge-base/plugins/codex/skills/handbook-codex/SKILL.md",
          "knowledge-base/plugins/knowledge-base/knowledge/base.md",
          "README.md",
        ],
      );
    } finally {
      await rm(directory, { force: true, recursive: true });
    }
  });

  it("fails deterministically on missing plugin catalogs, unsupported scopes, and relative output paths", async () => {
    const { directory } = await commitRepoFiles({
      "knowledge-base/plugins/knowledge-base/knowledge/index.md":
        catalogMarkdown([["base.md", "evergreen"]]),
      "knowledge-base/plugins/knowledge-base/knowledge/base.md": "# Base\n",
      "knowledge-base/plugins/broken/knowledge/orphan.md": "# Orphan\n",
    });

    try {
      await assert.rejects(
        () => runPrepare(directory, "evergreen-knowledge"),
        /Knowledge directory 'knowledge-base\/plugins\/broken\/knowledge' is missing its Knowledge catalog/u,
      );
      await assert.rejects(
        () => runPrepare(directory, "document-quality"),
        /Content verification scope must be one of/u,
      );
      await assert.rejects(
        () =>
          runPrepare(directory, "evergreen-knowledge", {
            outputPath: "relative.json",
          }),
        /CONTENT_VERIFICATION_TARGET_MANIFEST must be absolute/u,
      );
    } finally {
      await rm(directory, { force: true, recursive: true });
    }
  });
});

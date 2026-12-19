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
  outputOverride?: string,
): Promise<unknown> {
  const outputDirectory = await mkdtemp(
    join(tmpdir(), "content-verification-prepare-out-"),
  );
  const outputPath = outputOverride ?? join(outputDirectory, "manifest.json");
  try {
    await executeFile(process.execPath, [script], {
      env: {
        ...process.env,
        CONTENT_VERIFICATION_SCOPE: scope,
        CONTENT_VERIFICATION_TARGET_MANIFEST: outputPath,
        GITHUB_WORKSPACE: workspace,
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
        await runPrepare(directory, "evergreen-knowledge"),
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
        () => runPrepare(directory, "evergreen-knowledge", "relative.json"),
        /CONTENT_VERIFICATION_TARGET_MANIFEST must be absolute/u,
      );
    } finally {
      await rm(directory, { force: true, recursive: true });
    }
  });
});

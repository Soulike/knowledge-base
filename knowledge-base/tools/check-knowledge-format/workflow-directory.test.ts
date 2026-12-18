import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { fromMarkdown } from "mdast-util-from-markdown";
import type { Link, Nodes } from "mdast";

import {
  checkPluginWorkflowDirectories,
  parseSkillFrontmatter,
  syncPluginWorkflowDirectories,
} from "./workflow-directory.ts";

const checkerPath = fileURLToPath(new URL("./check.ts", import.meta.url));
const syncCliPath = fileURLToPath(
  new URL("./sync-workflow-directory.ts", import.meta.url),
);

function collectLinks(markdown: string): Link[] {
  const document = fromMarkdown(markdown);
  const links: Link[] = [];

  function visit(node: Nodes): void {
    if (node.type === "link") {
      links.push(node);
    }
    if ("children" in node) {
      for (const child of node.children) {
        visit(child);
      }
    }
  }

  visit(document);
  return links;
}

test("parseSkillFrontmatter extracts name and description from YAML frontmatter", () => {
  const markdown = `---
name: workflow-review-code-diff
description: "Use when reviewing local or Git diffs: staged, unstaged, or branch changes."
---

# Review a code diff
`;

  const result = parseSkillFrontmatter(markdown);

  assert.deepEqual(result, {
    ok: true,
    frontmatter: {
      name: "workflow-review-code-diff",
      description:
        "Use when reviewing local or Git diffs: staged, unstaged, or branch changes.",
    },
  });
});

test("parseSkillFrontmatter supports YAML folded multiline descriptions", () => {
  const markdown = `---
name: workflow-example
description: >
  Use when designing
  multi-step flows.
---

# Example
`;

  const result = parseSkillFrontmatter(markdown);

  assert.deepEqual(result, {
    ok: true,
    frontmatter: {
      name: "workflow-example",
      description: "Use when designing multi-step flows.",
    },
  });
});

test("parseSkillFrontmatter rejects missing frontmatter", () => {
  const result = parseSkillFrontmatter("# No frontmatter here\n");

  assert.equal(result.ok, false);
});

test("parseSkillFrontmatter rejects malformed YAML frontmatter", () => {
  const markdown = `---
name: workflow-broken
description: [unterminated
---

# Broken
`;

  const result = parseSkillFrontmatter(markdown);

  assert.equal(result.ok, false);
});

test("parseSkillFrontmatter rejects non-mapping YAML frontmatter", () => {
  const markdown = `---
- just
- a
- list
---

# List
`;

  const result = parseSkillFrontmatter(markdown);

  assert.equal(result.ok, false);
});

test("parseSkillFrontmatter rejects missing or non-string name or description", () => {
  const missingDescription = `---
name: workflow-incomplete
---
`;
  const numericDescription = `---
name: workflow-numeric
description: 123
---
`;
  const emptyName = `---
name: "   "
description: Valid description
---
`;

  assert.equal(parseSkillFrontmatter(missingDescription).ok, false);
  assert.equal(parseSkillFrontmatter(numericDescription).ok, false);
  assert.equal(parseSkillFrontmatter(emptyName).ok, false);
});

test("syncPluginWorkflowDirectories discovers any entrypoint linking references/workflow-directory.md and renders workflows in deterministic order", async (t) => {
  const pluginRoot = await mkdtemp(join(tmpdir(), "workflow-dir-sync-"));
  t.after(() => rm(pluginRoot, { force: true, recursive: true }));

  await Promise.all([
    mkdir(join(pluginRoot, "skills", "custom-entry"), { recursive: true }),
    mkdir(join(pluginRoot, "skills", "workflow-zeta"), { recursive: true }),
    mkdir(join(pluginRoot, "skills", "workflow-alpha"), { recursive: true }),
    mkdir(join(pluginRoot, "skills", "handbook-domain"), { recursive: true }),
  ]);
  await Promise.all([
    writeFile(
      join(pluginRoot, "skills", "custom-entry", "SKILL.md"),
      `---
name: custom-entry
description: Entry skill for plugin.
---

Read [Workflow directory](references/workflow-directory.md).
`,
    ),
    writeFile(
      join(pluginRoot, "skills", "workflow-zeta", "SKILL.md"),
      `---
name: workflow-zeta
description: "Use when running zeta checks."
---

# Zeta
`,
    ),
    writeFile(
      join(pluginRoot, "skills", "workflow-alpha", "SKILL.md"),
      `---
name: workflow-alpha
description: Use when running alpha checks.
---

# Alpha
`,
    ),
    writeFile(
      join(pluginRoot, "skills", "handbook-domain", "SKILL.md"),
      `---
name: handbook-domain
description: Use for domain reading.
---

# Domain
`,
    ),
  ]);

  const checkBefore = await checkPluginWorkflowDirectories(pluginRoot);
  assert.equal(checkBefore.directoryCount, 1);
  assert.equal(checkBefore.diagnostics.length, 1);
  assert.equal(
    checkBefore.diagnostics[0]?.filePath,
    "skills/custom-entry/references/workflow-directory.md",
  );

  const firstSync = await syncPluginWorkflowDirectories(pluginRoot);
  assert.deepEqual(firstSync.diagnostics, []);
  assert.deepEqual(firstSync.updatedFilePaths, [
    "skills/custom-entry/references/workflow-directory.md",
  ]);
  assert.deepEqual(firstSync.unchangedFilePaths, []);

  const generatedPath = join(
    pluginRoot,
    "skills",
    "custom-entry",
    "references",
    "workflow-directory.md",
  );
  const generated = await readFile(generatedPath, "utf8");
  const links = collectLinks(generated);

  assert.deepEqual(
    links.map((link) => link.url),
    ["../../workflow-alpha/SKILL.md", "../../workflow-zeta/SKILL.md"],
  );
  assert.match(generated, /Use when running alpha checks\./);
  assert.match(generated, /Use when running zeta checks\./);
  assert.doesNotMatch(generated, /handbook-domain/);

  const secondSync = await syncPluginWorkflowDirectories(pluginRoot);
  assert.deepEqual(secondSync.diagnostics, []);
  assert.deepEqual(secondSync.updatedFilePaths, []);
  assert.deepEqual(secondSync.unchangedFilePaths, [
    "skills/custom-entry/references/workflow-directory.md",
  ]);

  const checkAfter = await checkPluginWorkflowDirectories(pluginRoot);
  assert.deepEqual(checkAfter.diagnostics, []);
});

test("checkPluginWorkflowDirectories detects drift when a Workflow description changes", async (t) => {
  const pluginRoot = await mkdtemp(join(tmpdir(), "workflow-dir-drift-"));
  t.after(() => rm(pluginRoot, { force: true, recursive: true }));

  await Promise.all([
    mkdir(join(pluginRoot, "skills", "ask-kb"), { recursive: true }),
    mkdir(join(pluginRoot, "skills", "workflow-review"), { recursive: true }),
  ]);
  await Promise.all([
    writeFile(
      join(pluginRoot, "skills", "ask-kb", "SKILL.md"),
      `---
name: ask-kb
description: Entry skill.
---

Read [Workflow directory](references/workflow-directory.md).
`,
    ),
    writeFile(
      join(pluginRoot, "skills", "workflow-review", "SKILL.md"),
      `---
name: workflow-review
description: Initial review trigger.
---

# Review
`,
    ),
  ]);

  await syncPluginWorkflowDirectories(pluginRoot);

  await writeFile(
    join(pluginRoot, "skills", "workflow-review", "SKILL.md"),
    `---
name: workflow-review
description: Updated review trigger.
---

# Review
`,
  );

  const checkResult = await checkPluginWorkflowDirectories(pluginRoot);
  assert.equal(checkResult.diagnostics.length, 1);
  assert.equal(
    checkResult.diagnostics[0]?.filePath,
    "skills/ask-kb/references/workflow-directory.md",
  );
  assert.match(checkResult.diagnostics[0]?.message ?? "", /out of sync/i);
});

test("syncPluginWorkflowDirectories fails closed without writing when a Workflow Skill has invalid or mismatched frontmatter", async (t) => {
  const pluginRoot = await mkdtemp(join(tmpdir(), "workflow-dir-invalid-"));
  t.after(() => rm(pluginRoot, { force: true, recursive: true }));

  await Promise.all([
    mkdir(join(pluginRoot, "skills", "ask-kb"), { recursive: true }),
    mkdir(join(pluginRoot, "skills", "workflow-mismatch"), { recursive: true }),
  ]);
  await Promise.all([
    writeFile(
      join(pluginRoot, "skills", "ask-kb", "SKILL.md"),
      `---
name: ask-kb
description: Entry skill.
---

Read [Workflow directory](references/workflow-directory.md).
`,
    ),
    writeFile(
      join(pluginRoot, "skills", "workflow-mismatch", "SKILL.md"),
      `---
name: workflow-other-name
description: Mismatched skill name.
---

# Mismatched
`,
    ),
  ]);

  const syncResult = await syncPluginWorkflowDirectories(pluginRoot);
  assert.equal(syncResult.diagnostics.length, 1);
  assert.equal(
    syncResult.diagnostics[0]?.filePath,
    "skills/workflow-mismatch/SKILL.md",
  );
  assert.deepEqual(syncResult.updatedFilePaths, []);

  await assert.rejects(
    readFile(
      join(
        pluginRoot,
        "skills",
        "ask-kb",
        "references",
        "workflow-directory.md",
      ),
      "utf8",
    ),
  );
});

test("syncPluginWorkflowDirectories and checkPluginWorkflowDirectories are no-ops for plugins without a Workflow directory", async (t) => {
  const pluginRoot = await mkdtemp(join(tmpdir(), "workflow-dir-noop-"));
  t.after(() => rm(pluginRoot, { force: true, recursive: true }));

  await mkdir(join(pluginRoot, "skills", "handbook-only"), {
    recursive: true,
  });
  await writeFile(
    join(pluginRoot, "skills", "handbook-only", "SKILL.md"),
    `---
name: handbook-only
description: Handbook only.
---

# Handbook
`,
  );

  const checkResult = await checkPluginWorkflowDirectories(pluginRoot);
  assert.deepEqual(checkResult, { directoryCount: 0, diagnostics: [] });

  const syncResult = await syncPluginWorkflowDirectories(pluginRoot);
  assert.deepEqual(syncResult, {
    diagnostics: [],
    unchangedFilePaths: [],
    updatedFilePaths: [],
  });
});

test("sync-workflow-directory CLI rejects missing required arguments with exit status 2", () => {
  const result = spawnSync(process.execPath, [syncCliPath], {
    encoding: "utf8",
  });

  assert.equal(result.status, 2);
  assert.match(result.stderr, /Usage:/);
});

test("check.ts fails on Workflow directory drift and passes after sync-workflow-directory CLI updates the marketplace", async (t) => {
  const temporaryRoot = await mkdtemp(join(tmpdir(), "workflow-dir-cli-"));
  const marketplaceDirectory = join(temporaryRoot, ".claude-plugin");
  const marketplaceFile = join(marketplaceDirectory, "marketplace.json");
  const basePlugin = join(temporaryRoot, "knowledge-base", "plugins", "base");
  t.after(() => rm(temporaryRoot, { force: true, recursive: true }));

  await Promise.all([
    mkdir(marketplaceDirectory, { recursive: true }),
    mkdir(join(basePlugin, "knowledge", "core"), { recursive: true }),
    mkdir(join(basePlugin, "skills", "ask-kb", "references"), {
      recursive: true,
    }),
    mkdir(join(basePlugin, "skills", "workflow-demo"), { recursive: true }),
  ]);
  await Promise.all([
    writeFile(
      marketplaceFile,
      JSON.stringify({
        name: "knowledge-base",
        plugins: [{ name: "base", source: "./knowledge-base/plugins/base" }],
      }),
    ),
    writeFile(
      join(basePlugin, "knowledge", "index.md"),
      `# Knowledge catalog

## Scope

This catalog lists Knowledge.

## When to update

Update this catalog when Knowledge changes.

## Documents

| File Path | Knowledge Type |
| --- | --- |
| [knowledge/core/guide.md](core/guide.md) | evergreen |
`,
    ),
    writeFile(
      join(basePlugin, "knowledge", "core", "guide.md"),
      `# Guide

## Scope

Guide scope.

## When to update

Update when guide changes.
`,
    ),
    writeFile(
      join(basePlugin, "skills", "ask-kb", "SKILL.md"),
      `---
name: ask-kb
description: Required for every task.
---

Read [Workflow directory](references/workflow-directory.md) and [Guide](../../knowledge/core/guide.md).
`,
    ),
    writeFile(
      join(
        basePlugin,
        "skills",
        "ask-kb",
        "references",
        "workflow-directory.md",
      ),
      "# Stale directory\n",
    ),
    writeFile(
      join(basePlugin, "skills", "workflow-demo", "SKILL.md"),
      `---
name: workflow-demo
description: Use when running demo workflow.
---

# Demo
`,
    ),
  ]);

  const checkDrifted = spawnSync(
    process.execPath,
    [checkerPath, "--marketplace", marketplaceFile, "--enforce-reachability"],
    { encoding: "utf8" },
  );
  assert.equal(checkDrifted.status, 1);
  assert.match(checkDrifted.stderr, /workflow-directory\.md.*out of sync/i);

  const syncCheckDrifted = spawnSync(
    process.execPath,
    [syncCliPath, "--marketplace", marketplaceFile, "--check"],
    { encoding: "utf8" },
  );
  assert.equal(syncCheckDrifted.status, 1);

  const syncRun = spawnSync(
    process.execPath,
    [syncCliPath, "--marketplace", marketplaceFile],
    { encoding: "utf8" },
  );
  assert.equal(syncRun.status, 0, syncRun.stderr);

  const checkSynced = spawnSync(
    process.execPath,
    [checkerPath, "--marketplace", marketplaceFile, "--enforce-reachability"],
    { encoding: "utf8" },
  );
  assert.equal(checkSynced.status, 0, checkSynced.stderr);
});

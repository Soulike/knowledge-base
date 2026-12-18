import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { fromMarkdown } from "mdast-util-from-markdown";
import { toString } from "mdast-util-to-string";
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

interface ParsedWorkflowEntry {
  linkText: string;
  url: string;
  itemText: string;
}

function findFirstLink(node: Nodes): Link | undefined {
  if (node.type === "link") {
    return node;
  }
  if ("children" in node) {
    for (const child of node.children) {
      const found = findFirstLink(child);
      if (found !== undefined) {
        return found;
      }
    }
  }
  return undefined;
}

function parsePackagedWorkflowEntries(markdown: string): ParsedWorkflowEntry[] {
  const document = fromMarkdown(markdown);
  const headingIndex = document.children.findIndex(
    (node) =>
      node.type === "heading" &&
      node.depth === 2 &&
      toString(node) === "Packaged Workflows",
  );
  assert.notEqual(
    headingIndex,
    -1,
    "Expected '## Packaged Workflows' heading in rendered directory.",
  );

  const listNode = document.children[headingIndex + 1];
  if (listNode === undefined || listNode.type !== "list") {
    assert.fail(
      "Expected a Markdown list immediately after '## Packaged Workflows'.",
    );
  }

  return listNode.children.map((item) => {
    const link = findFirstLink(item);
    assert.ok(
      link !== undefined,
      "Expected each workflow list item to contain a Markdown link.",
    );
    return {
      itemText: toString(item),
      linkText: toString(link),
      url: link.url,
    };
  });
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
  const paddedName = `---
name: "  workflow-padded  "
description: Valid description
---
`;
  const blockScalarName = `---
name: |
  workflow-block
description: Valid description
---
`;

  assert.equal(parseSkillFrontmatter(missingDescription).ok, false);
  assert.equal(parseSkillFrontmatter(numericDescription).ok, false);
  assert.equal(parseSkillFrontmatter(emptyName).ok, false);
  assert.equal(parseSkillFrontmatter(paddedName).ok, false);
  assert.equal(parseSkillFrontmatter(blockScalarName).ok, false);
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
  assert.deepEqual(checkBefore.diagnostics, [
    {
      filePath: "skills/custom-entry/references/workflow-directory.md",
      message:
        "Workflow directory is missing; run 'pnpm workflow-directory:sync' to generate it from packaged Workflow Skill frontmatter.",
    },
  ]);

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
  const entries = parsePackagedWorkflowEntries(generated);

  assert.deepEqual(entries, [
    {
      itemText: "workflow-alpha: Use when running alpha checks.",
      linkText: "workflow-alpha",
      url: "../../workflow-alpha/SKILL.md",
    },
    {
      itemText: "workflow-zeta: Use when running zeta checks.",
      linkText: "workflow-zeta",
      url: "../../workflow-zeta/SKILL.md",
    },
  ]);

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
  assert.deepEqual(checkResult.diagnostics, [
    {
      filePath: "skills/ask-kb/references/workflow-directory.md",
      message:
        "Workflow directory is out of sync with packaged Workflow Skill frontmatter; run 'pnpm workflow-directory:sync'.",
    },
  ]);
});

test("syncPluginWorkflowDirectories fails closed without overwriting an existing workflow-directory.md when sibling frontmatter is invalid or mismatched", async (t) => {
  const pluginRoot = await mkdtemp(join(tmpdir(), "workflow-dir-invalid-"));
  t.after(() => rm(pluginRoot, { force: true, recursive: true }));

  await Promise.all([
    mkdir(join(pluginRoot, "skills", "ask-kb", "references"), {
      recursive: true,
    }),
    mkdir(join(pluginRoot, "skills", "workflow-mismatch"), { recursive: true }),
    mkdir(join(pluginRoot, "skills", "misplaced-dir"), { recursive: true }),
  ]);
  const existingDirectoryPath = join(
    pluginRoot,
    "skills",
    "ask-kb",
    "references",
    "workflow-directory.md",
  );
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
    writeFile(existingDirectoryPath, "# Preserved content\n"),
    writeFile(
      join(pluginRoot, "skills", "workflow-mismatch", "SKILL.md"),
      `---
name: workflow-other-name
description: Mismatched skill name.
---

# Mismatched
`,
    ),
    writeFile(
      join(pluginRoot, "skills", "misplaced-dir", "SKILL.md"),
      `---
name: workflow-hidden
description: Workflow frontmatter inside non-workflow directory.
---

# Misplaced
`,
    ),
  ]);

  const syncResult = await syncPluginWorkflowDirectories(pluginRoot);
  assert.deepEqual(syncResult.diagnostics, [
    {
      filePath: "skills/misplaced-dir/SKILL.md",
      message:
        "Skill frontmatter name 'workflow-hidden' must match its directory name 'misplaced-dir'.",
    },
    {
      filePath: "skills/workflow-mismatch/SKILL.md",
      message:
        "Skill frontmatter name 'workflow-other-name' must match its directory name 'workflow-mismatch'.",
    },
  ]);
  assert.deepEqual(syncResult.updatedFilePaths, []);
  assert.equal(
    await readFile(existingDirectoryPath, "utf8"),
    "# Preserved content\n",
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

test("check.ts enforces Workflow directory sync on Skill-only Marketplace plugins without a knowledge directory", async (t) => {
  const temporaryRoot = await mkdtemp(
    join(tmpdir(), "workflow-dir-skillonly-"),
  );
  const marketplaceDirectory = join(temporaryRoot, ".claude-plugin");
  const marketplaceFile = join(marketplaceDirectory, "marketplace.json");
  const skillOnlyPlugin = join(
    temporaryRoot,
    "knowledge-base",
    "plugins",
    "utilities",
  );
  t.after(() => rm(temporaryRoot, { force: true, recursive: true }));

  await Promise.all([
    mkdir(marketplaceDirectory, { recursive: true }),
    mkdir(join(skillOnlyPlugin, "skills", "ask-util", "references"), {
      recursive: true,
    }),
    mkdir(join(skillOnlyPlugin, "skills", "workflow-proxy"), {
      recursive: true,
    }),
  ]);
  await Promise.all([
    writeFile(
      marketplaceFile,
      JSON.stringify({
        name: "knowledge-base",
        plugins: [
          { name: "utilities", source: "./knowledge-base/plugins/utilities" },
        ],
      }),
    ),
    writeFile(
      join(skillOnlyPlugin, "skills", "ask-util", "SKILL.md"),
      `---
name: ask-util
description: Utility entrypoint.
---

Read [Workflow directory](references/workflow-directory.md).
`,
    ),
    writeFile(
      join(
        skillOnlyPlugin,
        "skills",
        "ask-util",
        "references",
        "workflow-directory.md",
      ),
      "# Stale\n",
    ),
    writeFile(
      join(skillOnlyPlugin, "skills", "workflow-proxy", "SKILL.md"),
      `---
name: workflow-proxy
description: Use when retrying through a local proxy.
---

# Proxy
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

test("sync-workflow-directory CLI supports positional <plugin-directory> mode and rejects nonexistent or file paths", async (t) => {
  const temporaryRoot = await mkdtemp(join(tmpdir(), "workflow-dir-pos-"));
  const pluginRoot = join(temporaryRoot, "plugin");
  const notADirectory = join(temporaryRoot, "file.txt");
  t.after(() => rm(temporaryRoot, { force: true, recursive: true }));

  await Promise.all([
    mkdir(join(pluginRoot, "skills", "ask-kb"), { recursive: true }),
    mkdir(join(pluginRoot, "skills", "workflow-alpha"), { recursive: true }),
  ]);
  await Promise.all([
    writeFile(notADirectory, "not a directory\n"),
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
      join(pluginRoot, "skills", "workflow-alpha", "SKILL.md"),
      `---
name: workflow-alpha
description: Use for alpha.
---

# Alpha
`,
    ),
  ]);

  const missingCheck = spawnSync(
    process.execPath,
    [syncCliPath, join(temporaryRoot, "does-not-exist"), "--check"],
    { encoding: "utf8" },
  );
  assert.equal(missingCheck.status, 1);

  const fileCheck = spawnSync(
    process.execPath,
    [syncCliPath, notADirectory, "--check"],
    { encoding: "utf8" },
  );
  assert.equal(fileCheck.status, 1);

  const driftedCheck = spawnSync(
    process.execPath,
    [syncCliPath, pluginRoot, "--check"],
    { encoding: "utf8" },
  );
  assert.equal(driftedCheck.status, 1);

  const syncRun = spawnSync(process.execPath, [syncCliPath, pluginRoot], {
    encoding: "utf8",
  });
  assert.equal(syncRun.status, 0, syncRun.stderr);

  const cleanCheck = spawnSync(
    process.execPath,
    [syncCliPath, pluginRoot, "--check"],
    { encoding: "utf8" },
  );
  assert.equal(cleanCheck.status, 0, cleanCheck.stderr);
});

test("rejects symlink escapes, symlinked workflow-directory targets, ELOOP, EISDIR, and ENOTDIR without mutating outside targets", async (t) => {
  const temporaryRoot = await mkdtemp(join(tmpdir(), "workflow-dir-sec-"));
  const outsideDir = join(temporaryRoot, "outside");
  const outsideSecret = join(outsideDir, "secret.md");
  t.after(() => rm(temporaryRoot, { force: true, recursive: true }));

  await mkdir(outsideDir, { recursive: true });
  await writeFile(outsideSecret, "DO NOT OVERWRITE\n");

  // Case 1: references directory is a symlink escaping outside the plugin package
  const escapePlugin = join(temporaryRoot, "escape-plugin");
  await Promise.all([
    mkdir(join(escapePlugin, "skills", "ask-kb"), { recursive: true }),
    mkdir(join(escapePlugin, "skills", "workflow-a"), { recursive: true }),
  ]);
  await Promise.all([
    writeFile(
      join(escapePlugin, "skills", "ask-kb", "SKILL.md"),
      "---\nname: ask-kb\ndescription: Entry.\n---\nRead [Workflow directory](references/workflow-directory.md).\n",
    ),
    writeFile(
      join(escapePlugin, "skills", "workflow-a", "SKILL.md"),
      "---\nname: workflow-a\ndescription: Workflow A.\n---\n# A\n",
    ),
    symlink(outsideDir, join(escapePlugin, "skills", "ask-kb", "references")),
  ]);

  const escapeSync = await syncPluginWorkflowDirectories(escapePlugin);
  assert.deepEqual(escapeSync.diagnostics, [
    {
      filePath: "skills/ask-kb/references/workflow-directory.md",
      message:
        "Skill references directory resolves outside the plugin package.",
    },
  ]);
  assert.deepEqual(escapeSync.updatedFilePaths, []);
  await assert.rejects(
    readFile(join(outsideDir, "workflow-directory.md"), "utf8"),
  );

  // Case 2: workflow-directory.md is a symlink to another file
  const linkTargetPlugin = join(temporaryRoot, "link-target-plugin");
  await Promise.all([
    mkdir(join(linkTargetPlugin, "skills", "ask-kb", "references"), {
      recursive: true,
    }),
    mkdir(join(linkTargetPlugin, "skills", "workflow-a"), { recursive: true }),
  ]);
  await Promise.all([
    writeFile(
      join(linkTargetPlugin, "skills", "ask-kb", "SKILL.md"),
      "---\nname: ask-kb\ndescription: Entry.\n---\nRead [Workflow directory](references/workflow-directory.md).\n",
    ),
    writeFile(
      join(linkTargetPlugin, "skills", "workflow-a", "SKILL.md"),
      "---\nname: workflow-a\ndescription: Workflow A.\n---\n# A\n",
    ),
    symlink(
      outsideSecret,
      join(
        linkTargetPlugin,
        "skills",
        "ask-kb",
        "references",
        "workflow-directory.md",
      ),
    ),
  ]);

  const linkSync = await syncPluginWorkflowDirectories(linkTargetPlugin);
  assert.deepEqual(linkSync.diagnostics, [
    {
      filePath: "skills/ask-kb/references/workflow-directory.md",
      message:
        "Workflow directory must be a regular file, not a symbolic link.",
    },
  ]);
  assert.equal(await readFile(outsideSecret, "utf8"), "DO NOT OVERWRITE\n");

  // Case 3: ELOOP on SKILL.md, EISDIR on workflow-directory.md, ENOTDIR on references
  const malformedPlugin = join(temporaryRoot, "malformed-plugin");
  await Promise.all([
    mkdir(
      join(
        malformedPlugin,
        "skills",
        "ask-kb",
        "references",
        "workflow-directory.md",
      ),
      { recursive: true },
    ),
    mkdir(join(malformedPlugin, "skills", "ask-file-ref"), { recursive: true }),
    mkdir(join(malformedPlugin, "skills", "workflow-loop"), {
      recursive: true,
    }),
  ]);
  await Promise.all([
    writeFile(
      join(malformedPlugin, "skills", "ask-kb", "SKILL.md"),
      "---\nname: ask-kb\ndescription: Entry.\n---\nRead [Workflow directory](references/workflow-directory.md).\n",
    ),
    writeFile(
      join(malformedPlugin, "skills", "ask-file-ref", "SKILL.md"),
      "---\nname: ask-file-ref\ndescription: Entry.\n---\nRead [Workflow directory](references/workflow-directory.md).\n",
    ),
    writeFile(
      join(malformedPlugin, "skills", "ask-file-ref", "references"),
      "regular file instead of dir\n",
    ),
    symlink(
      "SKILL.md",
      join(malformedPlugin, "skills", "workflow-loop", "SKILL.md"),
    ),
  ]);

  const malformedCheck = await checkPluginWorkflowDirectories(malformedPlugin);
  assert.deepEqual(malformedCheck.diagnostics, [
    {
      filePath: "skills/workflow-loop/SKILL.md",
      message:
        "Installed Skill entrypoint 'skills/workflow-loop/SKILL.md' resolves through a symbolic-link loop.",
    },
  ]);

  // Remove looping workflow so check reaches the EISDIR and ENOTDIR targets
  await rm(join(malformedPlugin, "skills", "workflow-loop"), {
    force: true,
    recursive: true,
  });
  const targetCheck = await checkPluginWorkflowDirectories(malformedPlugin);
  assert.deepEqual(targetCheck.diagnostics, [
    {
      filePath: "skills/ask-file-ref/references/workflow-directory.md",
      message: "Skill references path is not a directory.",
    },
    {
      filePath: "skills/ask-kb/references/workflow-directory.md",
      message: "Workflow directory path is not a regular file.",
    },
  ]);
});

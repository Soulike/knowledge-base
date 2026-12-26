import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import {
  copyFile,
  mkdtemp,
  mkdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";

import {
  parseDocumentQualityManifest,
  type DocumentQualityManifest,
} from "./manifest-validation.ts";
import {
  parseDocumentQualitySelectionRequest,
  resolveDocumentQualitySelection,
} from "./selection.ts";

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

async function initTempRepo(): Promise<string> {
  const directory = await mkdtemp(
    join(tmpdir(), "document-quality-prepare-cli-"),
  );
  try {
    await runGit(directory, ["init", "-b", "main"]);
    await runGit(directory, ["config", "user.name", "Test"]);
    await runGit(directory, ["config", "user.email", "test@example.com"]);
    return directory;
  } catch (error) {
    await rm(directory, { force: true, recursive: true });
    throw error;
  }
}

async function writeRepoFiles(
  directory: string,
  files: Readonly<Record<string, string>>,
): Promise<void> {
  for (const [relativePath, content] of Object.entries(files)) {
    const fullPath = join(directory, relativePath);
    await mkdir(join(fullPath, ".."), { recursive: true });
    await writeFile(fullPath, content, "utf8");
  }
}

async function commitAt(
  directory: string,
  message: string,
  isoDate: string,
  files?: Readonly<Record<string, string>>,
): Promise<string> {
  if (files !== undefined) {
    await writeRepoFiles(directory, files);
  }
  await runGit(directory, ["add", "-A"]);
  await runGit(directory, ["commit", "-m", message], {
    GIT_AUTHOR_DATE: isoDate,
    GIT_COMMITTER_DATE: isoDate,
  });
  return runGit(directory, ["rev-parse", "HEAD"]);
}

async function runPrepare(
  workspace: string,
  extraEnv: Readonly<Record<string, string>> = {},
  outputOverride?: string,
): Promise<unknown> {
  const outputDirectory = await mkdtemp(
    join(tmpdir(), "document-quality-prepare-out-"),
  );
  const outputPath = outputOverride ?? join(outputDirectory, "manifest.json");
  try {
    await executeFile(process.execPath, [script], {
      env: {
        ...process.env,
        DOCUMENT_QUALITY_BASE_REF: "",
        DOCUMENT_QUALITY_MAX_FILES: "",
        DOCUMENT_QUALITY_NOW: "",
        DOCUMENT_QUALITY_SELECTION_MODE: "",
        DOCUMENT_QUALITY_SINCE_DAYS: "",
        DOCUMENT_QUALITY_TARGET_MANIFEST: outputPath,
        GITHUB_WORKSPACE: workspace,
        ...extraEnv,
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

function assertManifest(
  value: unknown,
  expectedRevision: string,
): DocumentQualityManifest {
  return parseDocumentQualityManifest(value, expectedRevision);
}

function documentLines(topic: string, count: number): string {
  return Array.from(
    { length: count },
    (_, index) => `${topic} ${String(index + 1)}\n`,
  ).join("");
}

describe("document-quality prepare-cli", { concurrency: 4 }, () => {
  it("keeps an isolated minor edit, a pure rename, and a pure copy out of a quiet window", async (t) => {
    const directory = await initTempRepo();
    const artifacts = await mkdtemp(join(tmpdir(), "document-quality-noop-"));
    t.after(() => rm(directory, { force: true, recursive: true }));
    t.after(() => rm(artifacts, { force: true, recursive: true }));

    await commitAt(directory, "baseline", "2026-12-01T00:00:00Z", {
      "README.md": "# Root\n",
      "AGENTS.md": "# Instructions\n".repeat(60),
      ".agents/skills/before/SKILL.md": documentLines(
        "Long instruction ".repeat(8),
        60,
      ),
      "knowledge-base/plugins/knowledge-base/knowledge/index.md":
        catalogMarkdown([["a.md", "evergreen"]]),
      "knowledge-base/plugins/knowledge-base/knowledge/a.md": "# A\n",
    });
    await runGit(directory, [
      "mv",
      ".agents/skills/before",
      ".agents/skills/after",
    ]);
    await copyFile(
      join(directory, "AGENTS.md"),
      join(directory, "knowledge-base/AGENTS.md"),
    );
    const revision = await commitAt(
      directory,
      "move, copy and typo fix",
      "2026-12-18T12:00:00Z",
      { "README.md": "# Root.\n" },
    );

    const manifest = assertManifest(
      await runPrepare(
        directory,
        { DOCUMENT_QUALITY_NOW: "2026-12-19T12:00:00Z" },
        join(artifacts, "document-quality-targets.json"),
      ),
      revision,
    );
    assert.deepEqual(manifest.reviewTargetIds, []);
    assert.ok("targetChanges" in manifest);
    assert.deepEqual(manifest.targetChanges, []);
    assert.equal(manifest.selection.admittedFileCount, 0);
    assert.equal(manifest.selection.selectedFileCount, 0);

    await writeFile(
      join(artifacts, "agent_output.json"),
      JSON.stringify({
        errors: [],
        items: [{ type: "noop", message: "No file met the admission floor." }],
      }),
    );
    const { stdout } = await executeFile(
      process.execPath,
      [fileURLToPath(new URL("./gate-cli.ts", import.meta.url))],
      {
        env: {
          ...process.env,
          DOCUMENT_QUALITY_AGENT_RESULT: "success",
          DOCUMENT_QUALITY_ARTIFACT_DIRECTORY: artifacts,
          DOCUMENT_QUALITY_EXPECTED_REVISION: revision,
        },
      },
    );
    assert.match(stdout, /0 finding\(s\)/u);
  });

  it("admits files at each line or UTF-8 pressure floor without pooling churn within a Skill", async (t) => {
    const directory = await initTempRepo();
    t.after(() => rm(directory, { force: true, recursive: true }));
    const skill = ".agents/skills/large/SKILL.md";
    const yaml = ".agents/skills/large/agents/openai.yaml";
    const busy = ".agents/skills/busy/SKILL.md";
    const quietReference = ".agents/skills/busy/references/detail.md";
    const knowledge = "knowledge-base/plugins/knowledge-base/knowledge";
    const generalDoc = `${knowledge}/pressure.md`;
    const belowPressure = `${knowledge}/below.md`;
    const workflowReadme = ".github/workflows/README.md";
    const skillContent = "\u4e2d".repeat(2266);
    const generalContent = "\u4e2d".repeat(5802);

    await commitAt(directory, "baseline", "2026-12-01T00:00:00Z", {
      [skill]: `${skillContent}x\n`,
      [yaml]: `${"y".repeat(25_000)}x\n`,
      [busy]: "# Busy\n",
      [quietReference]: "# Detail\n",
      [workflowReadme]: `${"w".repeat(25_000)}x\n`,
      [`${knowledge}/index.md`]: catalogMarkdown([
        ["below.md", "evergreen"],
        ["pressure.md", "evergreen"],
      ]),
      [generalDoc]: `${generalContent}x\n`,
      [belowPressure]: `${generalContent}x`,
      "README.md": "# Root\n",
      "AGENTS.md": "# Instructions\n",
    });
    await commitAt(directory, "first edit", "2026-12-17T12:00:00Z", {
      [busy]: `# Busy\n${documentLines("First section", 10)}`,
      [quietReference]: `# Detail\n${documentLines("First note", 10)}`,
    });
    const revision = await commitAt(
      directory,
      "second edit",
      "2026-12-18T12:00:00Z",
      {
        [skill]: `${skillContent}z\n`,
        [yaml]: `${"y".repeat(25_000)}z\n`,
        [busy]: `# Busy\n${documentLines("First section", 10)}${documentLines("Second section", 10)}`,
        [quietReference]: `# Detail\n${documentLines("First note", 10)}${documentLines("Second note", 9)}`,
        [workflowReadme]: `${"w".repeat(25_000)}z\n`,
        [generalDoc]: `${generalContent}z\n`,
        [belowPressure]: `${generalContent}z`,
        "README.md": `# Root\n${documentLines("New documentation", 50)}`,
        "AGENTS.md": `# Instructions\n${documentLines("New instruction", 49)}`,
      },
    );

    const manifest = assertManifest(
      await runPrepare(directory, {
        DOCUMENT_QUALITY_NOW: "2026-12-19T12:00:00Z",
      }),
      revision,
    );
    assert.ok("targetChanges" in manifest);
    assert.deepEqual(
      manifest.targetChanges.map((change) => change.changedFiles),
      [[busy], [skill], [generalDoc], ["README.md"]],
    );
  });

  it("selects changed target bundles inside the 8-day window while ignoring older and non-target commits", async () => {
    const directory = await initTempRepo();
    try {
      await commitAt(directory, "initial catalog", "2026-12-01T00:00:00Z", {
        "README.md": "# Root\n",
        "AGENTS.md": "# Agents\n",
        ".agents/skills/check/SKILL.md": "# Check\n",
        ".agents/skills/check/references/local.md": "# Local\n",
        ".agents/skills/check/tests/case.md": "# Test\n",
        ".github/scripts/ai-review/prompts/review.md": "# Review\n",
        ".github/scripts/ai-review/prompts/extra.md": "# Extra\n",
        "docs/adr/0001-record.md": "# ADR\n",
        "knowledge-base/docs/research/note.md": "# Research\n",
        "knowledge-base/plugins/knowledge-base/plugin.json":
          '{"version":"1"}\n',
        "knowledge-base/plugins/knowledge-base/knowledge/index.md":
          catalogMarkdown([["a.md", "evergreen"]]),
        "knowledge-base/plugins/knowledge-base/knowledge/a.md": "# A\n",
      });
      await commitAt(directory, "just before cutoff", "2026-12-11T11:59:59Z", {
        "AGENTS.md": `# Agents\n${documentLines("Older instructions", 50)}`,
      });
      const readmeSha = await commitAt(
        directory,
        "docs: exact cutoff update",
        "2026-12-11T12:00:00Z",
        {
          "README.md": `# Root\n${documentLines("Root docs", 50)}`,
        },
      );
      const skillSha = await commitAt(
        directory,
        "refactor: revise skill bundle",
        "2026-12-15T10:00:00Z",
        {
          ".agents/skills/check/SKILL.md": `# Check\n${documentLines("Skill instructions", 50)}`,
          ".agents/skills/check/references/local.md": `# Local\n${documentLines("Skill details", 50)}`,
        },
      );
      const promptSha = await commitAt(
        directory,
        "chore: revise prompt file",
        "2026-12-16T10:00:00Z",
        {
          ".github/scripts/ai-review/prompts/extra.md": `# Extra\n${documentLines("Prompt criteria", 50)}`,
        },
      );
      const headRevision = await commitAt(
        directory,
        "chore: touch only non-target files",
        "2026-12-17T10:00:00Z",
        {
          ".agents/skills/check/tests/case.md": `# Test\n${documentLines("Test cases", 50)}`,
          "docs/adr/0001-record.md": `# ADR\n${documentLines("Decision records", 50)}`,
          "knowledge-base/docs/research/note.md": `# Research\n${documentLines("Research notes", 50)}`,
          "knowledge-base/plugins/knowledge-base/plugin.json":
            '{"version":"2"}\n',
          "knowledge-base/plugins/knowledge-base/knowledge/index.md": `${catalogMarkdown([["a.md", "evergreen"]])}\n`,
        },
      );

      const manifest = assertManifest(
        await runPrepare(directory, {
          DOCUMENT_QUALITY_NOW: "2026-12-19T12:00:00Z",
        }),
        headRevision,
      );
      assert.deepEqual(manifest.selection, {
        admittedFileCount: 4,
        basis: "since-days",
        maxFiles: 10,
        mode: "changed",
        selectedFileCount: 4,
        sinceDays: 8,
        windowEnd: "2026-12-19T12:00:00Z",
        windowStart: "2026-12-11T12:00:00Z",
      });
      assert.deepEqual(manifest.reviewTargetIds, [
        ".agents/skills/check/SKILL.md",
        ".github/scripts/ai-review/prompts",
        "README.md",
      ]);
      assert.ok("targetChanges" in manifest);
      assert.deepEqual(manifest.targetChanges, [
        {
          changedFiles: [
            ".agents/skills/check/SKILL.md",
            ".agents/skills/check/references/local.md",
          ],
          changedLines: 100,
          commitCount: 1,
          commits: [
            {
              committedAt: "2026-12-15T10:00:00Z",
              sha: skillSha,
              subject: "refactor: revise skill bundle",
            },
          ],
          targetId: ".agents/skills/check/SKILL.md",
        },
        {
          changedFiles: [".github/scripts/ai-review/prompts/extra.md"],
          changedLines: 50,
          commitCount: 1,
          commits: [
            {
              committedAt: "2026-12-16T10:00:00Z",
              sha: promptSha,
              subject: "chore: revise prompt file",
            },
          ],
          targetId: ".github/scripts/ai-review/prompts",
        },
        {
          changedFiles: ["README.md"],
          changedLines: 50,
          commitCount: 1,
          commits: [
            {
              committedAt: "2026-12-11T12:00:00Z",
              sha: readmeSha,
              subject: "docs: exact cutoff update",
            },
          ],
          targetId: "README.md",
        },
      ]);
    } finally {
      await rm(directory, { force: true, recursive: true });
    }
  });

  it("handles root commits, renames, copies, delete-only commits, and first-parent merges accurately", async () => {
    const rootRepo = await initTempRepo();
    const historyRepo = await initTempRepo();
    try {
      const rootSha = await commitAt(
        rootRepo,
        "initial root commit",
        "2026-12-18T12:00:00Z",
        {
          "README.md": documentLines("Initial project docs", 50),
          "knowledge-base/plugins/knowledge-base/knowledge/index.md":
            catalogMarkdown([["a.md", "evergreen"]]),
          "knowledge-base/plugins/knowledge-base/knowledge/a.md": documentLines(
            "Initial knowledge",
            50,
          ),
        },
      );
      const rootManifest = assertManifest(
        await runPrepare(rootRepo, {
          DOCUMENT_QUALITY_NOW: "2026-12-19T12:00:00Z",
        }),
        rootSha,
      );
      assert.deepEqual(rootManifest.reviewTargetIds, [
        "knowledge-base/plugins/knowledge-base/knowledge/a.md",
        "README.md",
      ]);

      const originalInstructions = documentLines(
        "Original root instructions",
        100,
      );
      const originalPluginDocs = documentLines(
        "Original plugin documentation",
        100,
      );
      await commitAt(historyRepo, "baseline", "2026-12-01T00:00:00Z", {
        "AGENTS.md": originalInstructions,
        "knowledge-base/plugins/alpha/README.md": originalPluginDocs,
        "knowledge-base/plugins/knowledge-base/knowledge/index.md":
          catalogMarkdown([["a.md", "evergreen"]]),
        "knowledge-base/plugins/knowledge-base/knowledge/a.md": "# A\n",
        "obsolete.md": "# To be removed\n",
      });

      await runGit(historyRepo, ["checkout", "-b", "feature"]);
      await commitAt(
        historyRepo,
        "feature edit authored earlier",
        "2026-12-05T00:00:00Z",
        {
          "knowledge-base/plugins/knowledge-base/knowledge/a.md": `# A\n${documentLines("Merged feature details", 50)}`,
        },
      );
      await runGit(historyRepo, ["checkout", "main"]);

      await runGit(historyRepo, ["rm", "obsolete.md"]);
      await commitAt(
        historyRepo,
        "delete obsolete file",
        "2026-12-14T10:00:00Z",
      );

      await runGit(
        historyRepo,
        ["commit", "--allow-empty", "-m", "empty bookkeeping commit"],
        {
          GIT_AUTHOR_DATE: "2026-12-14T12:00:00Z",
          GIT_COMMITTER_DATE: "2026-12-14T12:00:00Z",
        },
      );

      await mkdir(join(historyRepo, "knowledge-base/plugins/beta"), {
        recursive: true,
      });
      await runGit(historyRepo, [
        "mv",
        "knowledge-base/plugins/alpha/README.md",
        "knowledge-base/plugins/beta/README.md",
      ]);
      const renameSha = await commitAt(
        historyRepo,
        "docs: rename and revise plugin README",
        "2026-12-15T10:00:00Z",
        {
          "knowledge-base/plugins/beta/README.md":
            originalPluginDocs + documentLines("New plugin docs", 50),
          "knowledge-base/README.md": documentLines("Source module docs", 50),
        },
      );

      const copySha = await commitAt(
        historyRepo,
        "docs: copy and evolve AGENTS",
        "2026-12-16T10:00:00Z",
        {
          "knowledge-base/AGENTS.md":
            originalInstructions + documentLines("Module instructions", 50),
        },
      );

      const copyStatusOutput = await runGit(historyRepo, [
        "diff-tree",
        "--no-commit-id",
        "--name-status",
        "-r",
        "-M",
        "-C",
        "--find-copies-harder",
        copySha,
      ]);
      assert.match(
        copyStatusOutput,
        /^C\d+\tAGENTS\.md\tknowledge-base\/AGENTS\.md$/mu,
      );

      await runGit(
        historyRepo,
        ["merge", "--no-ff", "feature", "-m", "merge feature branch"],
        {
          GIT_AUTHOR_DATE: "2026-12-18T10:00:00Z",
          GIT_COMMITTER_DATE: "2026-12-18T10:00:00Z",
        },
      );
      const mergeSha = await runGit(historyRepo, ["rev-parse", "HEAD"]);

      const manifest = assertManifest(
        await runPrepare(historyRepo, {
          DOCUMENT_QUALITY_NOW: "2026-12-19T12:00:00Z",
        }),
        mergeSha,
      );
      assert.deepEqual(manifest.reviewTargetIds, [
        "knowledge-base/AGENTS.md",
        "knowledge-base/plugins/beta/README.md",
        "knowledge-base/plugins/knowledge-base/knowledge/a.md",
        "knowledge-base/README.md",
      ]);
      assert.ok("targetChanges" in manifest);
      assert.deepEqual(
        manifest.targetChanges.map((change) => ({
          changedFiles: change.changedFiles,
          changedLines: change.changedLines,
          commitCount: change.commitCount,
          latestSha: change.commits[0]?.sha,
          targetId: change.targetId,
        })),
        [
          {
            changedFiles: ["knowledge-base/AGENTS.md"],
            changedLines: 50,
            commitCount: 1,
            latestSha: copySha,
            targetId: "knowledge-base/AGENTS.md",
          },
          {
            changedFiles: ["knowledge-base/plugins/beta/README.md"],
            changedLines: 50,
            commitCount: 1,
            latestSha: renameSha,
            targetId: "knowledge-base/plugins/beta/README.md",
          },
          {
            changedFiles: [
              "knowledge-base/plugins/knowledge-base/knowledge/a.md",
            ],
            changedLines: 50,
            commitCount: 1,
            latestSha: mergeSha,
            targetId: "knowledge-base/plugins/knowledge-base/knowledge/a.md",
          },
          {
            changedFiles: ["knowledge-base/README.md"],
            changedLines: 50,
            commitCount: 1,
            latestSha: renameSha,
            targetId: "knowledge-base/README.md",
          },
        ],
      );
    } finally {
      await rm(rootRepo, { force: true, recursive: true });
      await rm(historyRepo, { force: true, recursive: true });
    }
  });

  it("preserves qualifying churn across subsequent renames without transferring copy-source history", async (t) => {
    const directory = await initTempRepo();
    t.after(() => rm(directory, { force: true, recursive: true }));

    const skill = "knowledge-base/plugins/knowledge-base/skills/rename-churn";
    const skillTargetId = `${skill}/SKILL.md`;
    const knowledge = "knowledge-base/plugins/knowledge-base/knowledge";
    const substantiveOld = `${skill}/references/old-guide.md`;
    const substantiveNew = `${skill}/references/new-guide.md`;
    const splitOld = `${knowledge}/split-old.md`;
    const splitNew = `${knowledge}/split-new.md`;
    const copySource = `${knowledge}/copy-source.md`;
    const copyTarget = `${knowledge}/copy-target.md`;

    await commitAt(directory, "baseline", "2026-12-01T00:00:00Z", {
      [skillTargetId]: "# Skill\n",
      [substantiveOld]: "# Guide\n",
      [splitOld]: "# Split\n",
      [copySource]: "# Source\n",
      [`${knowledge}/index.md`]: catalogMarkdown([
        ["split-old.md", "evergreen"],
        ["copy-source.md", "evergreen"],
      ]),
    });

    const editBeforePureRenameSha = await commitAt(
      directory,
      "docs: expand guide and source before rename/copy",
      "2026-12-13T10:00:00Z",
      {
        [substantiveOld]: `# Guide\n${documentLines("Substantive guide", 60)}`,
        [splitOld]: `# Split\n${documentLines("Split before rename", 12)}`,
        [copySource]: `# Source\n${documentLines("Copy source body", 60)}`,
      },
    );

    await runGit(directory, ["mv", substantiveOld, substantiveNew]);
    await runGit(directory, ["mv", splitOld, splitNew]);
    await copyFile(join(directory, copySource), join(directory, copyTarget));
    const renameAndCopySha = await commitAt(
      directory,
      "chore: pure rename and pure copy",
      "2026-12-15T10:00:00Z",
      {
        [`${knowledge}/index.md`]: catalogMarkdown([
          ["split-new.md", "evergreen"],
          ["copy-source.md", "evergreen"],
          ["copy-target.md", "evergreen"],
        ]),
      },
    );
    const renameCopyStatus = await runGit(directory, [
      "diff-tree",
      "--no-commit-id",
      "--name-status",
      "-r",
      "-M",
      "-C",
      "--find-copies-harder",
      renameAndCopySha,
    ]);
    assert.match(
      renameCopyStatus,
      new RegExp(`^C100\\t${copySource}\\t${copyTarget}$`, "mu"),
    );

    const editAfterRenameSha = await commitAt(
      directory,
      "docs: follow-up edit after rename",
      "2026-12-16T10:00:00Z",
      {
        [splitNew]: `# Split\n${documentLines("Split before rename", 12)}${documentLines("Split after rename", 10)}`,
      },
    );

    const manifest = assertManifest(
      await runPrepare(directory, {
        DOCUMENT_QUALITY_NOW: "2026-12-19T12:00:00Z",
      }),
      editAfterRenameSha,
    );
    assert.deepEqual(manifest.reviewTargetIds, [
      copySource,
      splitNew,
      skillTargetId,
    ]);
    assert.ok("targetChanges" in manifest);
    assert.deepEqual(
      manifest.targetChanges.map((change) => ({
        changedFiles: change.changedFiles,
        changedLines: change.changedLines,
        commitCount: change.commitCount,
        commitShas: change.commits.map((commit) => commit.sha),
        targetId: change.targetId,
      })),
      [
        {
          changedFiles: [copySource],
          changedLines: 60,
          commitCount: 1,
          commitShas: [editBeforePureRenameSha],
          targetId: copySource,
        },
        {
          changedFiles: [splitNew],
          changedLines: 22,
          commitCount: 2,
          commitShas: [editAfterRenameSha, editBeforePureRenameSha],
          targetId: splitNew,
        },
        {
          changedFiles: [substantiveNew],
          changedLines: 60,
          commitCount: 1,
          commitShas: [editBeforePureRenameSha],
          targetId: skillTargetId,
        },
      ],
    );
  });

  it("ranks files before capping and rolling up Skill bundles in catalog order", async (t) => {
    const directory = await initTempRepo();
    t.after(() => rm(directory, { force: true, recursive: true }));
    const knowledge = "knowledge-base/plugins/knowledge-base/knowledge";
    const skill = "knowledge-base/plugins/knowledge-base/skills/rank";
    const entrypoint = `${skill}/SKILL.md`;
    const higherRatio = `${skill}/references/large.md`;
    const lowerRanked = `${skill}/references/small.md`;
    const leafNames = Array.from(
      { length: 8 },
      (_, index) => `doc-${String(index + 1)}.md`,
    );
    const leafPaths = leafNames.map((name) => `${knowledge}/${name}`);
    const mostRecentLeaf = leafPaths.at(-1);
    assert.ok(mostRecentLeaf !== undefined);
    const initialFiles = Object.fromEntries(
      [entrypoint, higherRatio, lowerRanked, ...leafPaths].map((path) => [
        path,
        `# ${path}\n`,
      ]),
    );
    const baseRevision = await commitAt(
      directory,
      "baseline",
      "2026-12-01T00:00:00Z",
      {
        ...initialFiles,
        "README.md": "# Root 0\n",
        [`${knowledge}/index.md`]: catalogMarkdown(
          leafNames.map((name) => [name, "evergreen"]),
        ),
      },
    );
    let latestReadmeSha = "";
    for (let index = 1; index <= 21; index += 1) {
      latestReadmeSha = await commitAt(
        directory,
        `README revision ${String(index)}`,
        "2026-12-16T12:00:00Z",
        {
          "README.md": `# Root ${String(index)}\n`,
        },
      );
    }
    const bundleSha = await commitAt(
      directory,
      "revise Skill and Knowledge",
      "2026-12-17T12:00:00Z",
      {
        [entrypoint]: `# ${entrypoint}\n${documentLines("Skill entrypoint", 60)}`,
        [higherRatio]: `# ${higherRatio}\n${documentLines("Long reference ".repeat(12), 60)}`,
        [lowerRanked]: `# ${lowerRanked}\n${documentLines("Small note", 50)}`,
        ...Object.fromEntries(
          leafPaths
            .slice(0, 7)
            .map((path) => [
              path,
              `# ${path}\n${documentLines("Knowledge content ".repeat(7), 50)}`,
            ]),
        ),
      },
    );
    const revision = await commitAt(
      directory,
      "revise latest leaf",
      "2026-12-18T12:00:00Z",
      {
        [mostRecentLeaf]: `# ${mostRecentLeaf}\n${documentLines("Knowledge content ".repeat(7), 50)}`,
      },
    );

    const [defaultCap, twoFiles, threeFiles] = await Promise.all([
      runPrepare(directory, { DOCUMENT_QUALITY_NOW: "2026-12-19T12:00:00Z" }),
      runPrepare(directory, {
        DOCUMENT_QUALITY_BASE_REF: baseRevision,
        DOCUMENT_QUALITY_MAX_FILES: "2",
      }),
      runPrepare(directory, {
        DOCUMENT_QUALITY_NOW: "2026-12-19T12:00:00Z",
        DOCUMENT_QUALITY_MAX_FILES: "3",
      }),
    ]);
    const defaultManifest = assertManifest(defaultCap, revision);
    assert.deepEqual(defaultManifest.reviewTargetIds, [
      ...leafPaths.slice(0, 7),
      entrypoint,
      "README.md",
    ]);
    assert.ok("targetChanges" in defaultManifest);
    assert.equal(defaultManifest.selection.admittedFileCount, 12);
    assert.equal(defaultManifest.selection.selectedFileCount, 10);
    assert.equal(defaultManifest.selection.maxFiles, 10);
    const readmeChange = defaultManifest.targetChanges.find(
      (change) => change.targetId === "README.md",
    );
    assert.ok(readmeChange !== undefined);
    assert.equal(readmeChange.changedLines, 42);
    assert.equal(readmeChange.commitCount, 21);
    assert.equal(readmeChange.commits.length, 20);
    assert.equal(readmeChange.commits[0]?.sha, latestReadmeSha);

    const twoFileManifest = assertManifest(twoFiles, revision);
    assert.ok("targetChanges" in twoFileManifest);
    assert.deepEqual(
      twoFileManifest.targetChanges.map((change) => change.changedFiles),
      [[higherRatio], ["README.md"]],
    );
    const threeFileManifest = assertManifest(threeFiles, revision);
    assert.ok("targetChanges" in threeFileManifest);
    assert.equal(threeFileManifest.selection.selectedFileCount, 3);
    assert.deepEqual(threeFileManifest.reviewTargetIds, [
      entrypoint,
      "README.md",
    ]);
    assert.deepEqual(threeFileManifest.targetChanges[0], {
      targetId: entrypoint,
      changedFiles: [entrypoint, higherRatio],
      changedLines: 120,
      commitCount: 1,
      commits: [
        {
          committedAt: "2026-12-17T12:00:00Z",
          sha: bundleSha,
          subject: "revise Skill and Knowledge",
        },
      ],
    });
  });

  it("honors since, base_ref, and mode=all overrides including mode=all on a shallow clone", async () => {
    const directory = await initTempRepo();
    const shallowDirectory = await mkdtemp(
      join(tmpdir(), "document-quality-prepare-shallow-"),
    );
    try {
      const baseSha = await commitAt(
        directory,
        "initial",
        "2026-12-01T00:00:00Z",
        {
          "README.md": "# Root\n",
          "AGENTS.md": "# Agents\n",
          "knowledge-base/plugins/knowledge-base/knowledge/index.md":
            catalogMarkdown([["a.md", "evergreen"]]),
          "knowledge-base/plugins/knowledge-base/knowledge/a.md": "# A\n",
        },
      );
      await runGit(
        directory,
        ["tag", "-a", "v-baseline", "-m", "baseline tag"],
        {
          GIT_AUTHOR_DATE: "2026-12-01T00:00:00Z",
          GIT_COMMITTER_DATE: "2026-12-01T00:00:00Z",
        },
      );
      const midSha = await commitAt(
        directory,
        "mid update",
        "2026-12-05T00:00:00Z",
        {
          "AGENTS.md": `# Agents\n${documentLines("Earlier instructions", 50)}`,
        },
      );
      const headSha = await commitAt(
        directory,
        "recent update",
        "2026-12-18T00:00:00Z",
        {
          "README.md": `# Root\n${documentLines("Recent root docs", 50)}`,
        },
      );

      const extendedWindow = assertManifest(
        await runPrepare(directory, {
          DOCUMENT_QUALITY_NOW: "2026-12-19T12:00:00Z",
          DOCUMENT_QUALITY_SINCE_DAYS: "15",
        }),
        headSha,
      );
      assert.deepEqual(extendedWindow.reviewTargetIds, [
        "AGENTS.md",
        "README.md",
      ]);

      const fromTag = assertManifest(
        await runPrepare(directory, {
          DOCUMENT_QUALITY_BASE_REF: "v-baseline",
        }),
        headSha,
      );
      assert.deepEqual(fromTag.selection, {
        admittedFileCount: 2,
        baseRef: "v-baseline",
        baseRevision: baseSha,
        basis: "base-ref",
        maxFiles: 10,
        mode: "changed",
        selectedFileCount: 2,
      });
      assert.deepEqual(fromTag.reviewTargetIds, ["AGENTS.md", "README.md"]);

      const fromMid = assertManifest(
        await runPrepare(directory, {
          DOCUMENT_QUALITY_BASE_REF: midSha,
          DOCUMENT_QUALITY_MAX_FILES: "1",
        }),
        headSha,
      );
      assert.deepEqual(fromMid.reviewTargetIds, ["README.md"]);

      const fromHead = assertManifest(
        await runPrepare(directory, {
          DOCUMENT_QUALITY_BASE_REF: "HEAD",
        }),
        headSha,
      );
      assert.deepEqual(fromHead.reviewTargetIds, []);

      await runGit(shallowDirectory, [
        "clone",
        "--depth=1",
        pathToFileURL(directory).href,
        ".",
      ]);
      const fullSweep = assertManifest(
        await runPrepare(shallowDirectory, {
          DOCUMENT_QUALITY_SELECTION_MODE: "all",
        }),
        headSha,
      );
      assert.deepEqual(fullSweep.selection, { mode: "all" });
      assert.equal("targetChanges" in fullSweep, false);
      assert.deepEqual(fullSweep.reviewTargetIds, [
        "AGENTS.md",
        "knowledge-base/plugins/knowledge-base/knowledge/a.md",
        "README.md",
      ]);
    } finally {
      await rm(directory, { force: true, recursive: true });
      await rm(shallowDirectory, { force: true, recursive: true });
    }
  });

  it("enforces first-parent ancestry for base_ref across --no-ff merge history", async () => {
    const directory = await initTempRepo();
    try {
      await commitAt(directory, "initial", "2026-12-01T00:00:00Z", {
        "README.md": "# Root\n",
        "AGENTS.md": "# Agents\n",
        "knowledge-base/plugins/knowledge-base/knowledge/index.md":
          catalogMarkdown([["a.md", "evergreen"]]),
        "knowledge-base/plugins/knowledge-base/knowledge/a.md": "# A\n",
      });

      await runGit(directory, ["checkout", "-b", "side"]);
      const sideCommitSha = await commitAt(
        directory,
        "docs: edit knowledge on side branch",
        "2026-12-05T00:00:00Z",
        {
          "knowledge-base/plugins/knowledge-base/knowledge/a.md": `# A\n${documentLines("Feature branch work", 50)}`,
        },
      );

      await runGit(directory, ["checkout", "main"]);
      const firstParentBeforeMergeSha = await commitAt(
        directory,
        "docs: edit AGENTS on main before merge",
        "2026-12-06T00:00:00Z",
        {
          "AGENTS.md": `# Agents\n${documentLines("Main branch work", 50)}`,
        },
      );

      await runGit(
        directory,
        ["merge", "--no-ff", "side", "-m", "merge side branch"],
        {
          GIT_AUTHOR_DATE: "2026-12-10T00:00:00Z",
          GIT_COMMITTER_DATE: "2026-12-10T00:00:00Z",
        },
      );
      const mergeSha = await runGit(directory, ["rev-parse", "HEAD"]);

      const headSha = await commitAt(
        directory,
        "docs: edit README after merge",
        "2026-12-15T00:00:00Z",
        {
          "README.md": `# Root\n${documentLines("Post-merge work", 50)}`,
        },
      );

      const fromFirstParentAncestor = assertManifest(
        await runPrepare(directory, {
          DOCUMENT_QUALITY_BASE_REF: firstParentBeforeMergeSha,
        }),
        headSha,
      );
      assert.deepEqual(fromFirstParentAncestor.selection, {
        admittedFileCount: 2,
        baseRef: firstParentBeforeMergeSha,
        baseRevision: firstParentBeforeMergeSha,
        basis: "base-ref",
        maxFiles: 10,
        mode: "changed",
        selectedFileCount: 2,
      });
      assert.deepEqual(fromFirstParentAncestor.reviewTargetIds, [
        "knowledge-base/plugins/knowledge-base/knowledge/a.md",
        "README.md",
      ]);
      assert.ok("targetChanges" in fromFirstParentAncestor);
      assert.deepEqual(
        fromFirstParentAncestor.targetChanges.map((change) => ({
          commitShas: change.commits.map((commit) => commit.sha),
          targetId: change.targetId,
        })),
        [
          {
            commitShas: [mergeSha],
            targetId: "knowledge-base/plugins/knowledge-base/knowledge/a.md",
          },
          {
            commitShas: [headSha],
            targetId: "README.md",
          },
        ],
      );

      const fromMergeCommit = assertManifest(
        await runPrepare(directory, {
          DOCUMENT_QUALITY_BASE_REF: mergeSha,
        }),
        headSha,
      );
      assert.deepEqual(fromMergeCommit.reviewTargetIds, ["README.md"]);

      await assert.rejects(
        () =>
          runPrepare(directory, {
            DOCUMENT_QUALITY_BASE_REF: sideCommitSha,
          }),
        /is not a first-parent ancestor of HEAD/u,
      );
    } finally {
      await rm(directory, { force: true, recursive: true });
    }
  });

  it("enforces windowEnd as an upper bound in since-days mode while keeping exact-boundary commits", async () => {
    const directory = await initTempRepo();
    try {
      await commitAt(directory, "initial", "2026-12-01T00:00:00Z", {
        "README.md": "# Root\n",
        "AGENTS.md": "# Agents\n",
        "knowledge-base/plugins/knowledge-base/knowledge/index.md":
          catalogMarkdown([["a.md", "evergreen"]]),
        "knowledge-base/plugins/knowledge-base/knowledge/a.md": "# A\n",
      });
      await commitAt(directory, "inside window", "2026-12-15T10:00:00Z", {
        "AGENTS.md": `# Agents\n${documentLines("In-window instructions", 50)}`,
      });
      await commitAt(directory, "exact windowEnd", "2026-12-19T12:00:00Z", {
        "README.md": `# Root\n${documentLines("Window-end docs", 50)}`,
      });
      const afterWindowHeadSha = await commitAt(
        directory,
        "after windowEnd",
        "2026-12-19T12:00:01Z",
        {
          "knowledge-base/plugins/knowledge-base/knowledge/a.md": `# A\n${documentLines("Future knowledge", 50)}`,
        },
      );

      const manifest = assertManifest(
        await runPrepare(directory, {
          DOCUMENT_QUALITY_NOW: "2026-12-19T12:00:00Z",
        }),
        afterWindowHeadSha,
      );
      assert.deepEqual(manifest.selection, {
        admittedFileCount: 2,
        basis: "since-days",
        maxFiles: 10,
        mode: "changed",
        selectedFileCount: 2,
        sinceDays: 8,
        windowEnd: "2026-12-19T12:00:00Z",
        windowStart: "2026-12-11T12:00:00Z",
      });
      assert.deepEqual(manifest.reviewTargetIds, ["AGENTS.md", "README.md"]);
    } finally {
      await rm(directory, { force: true, recursive: true });
    }
  });

  it("retains qualifying ancestors behind backdated commits when filtering by since-days", async () => {
    const directory = await initTempRepo();
    try {
      await commitAt(directory, "initial", "2026-12-01T00:00:00Z", {
        "README.md": "# Root\n",
        ".agents/skills/check/SKILL.md": "# Check\n",
        ".agents/skills/check/references/local.md": "# Local v1\n",
        "knowledge-base/plugins/knowledge-base/knowledge/index.md":
          catalogMarkdown([["a.md", "evergreen"]]),
        "knowledge-base/plugins/knowledge-base/knowledge/a.md": "# A\n",
      });
      const qualifyingSha = await commitAt(
        directory,
        "docs: edit readme and skill reference in window",
        "2026-12-15T10:00:00Z",
        {
          "README.md": `# Root\n${documentLines("Root docs", 50)}`,
          ".agents/skills/check/references/local.md": `# Local v1\n${documentLines("Reference details", 50)}`,
        },
      );
      const backdatedHeadSha = await commitAt(
        directory,
        "chore: backdated non-target bookkeeping",
        "2026-12-10T09:00:00Z",
        {
          "notes.txt": "bookkeeping\n",
        },
      );

      const manifest = assertManifest(
        await runPrepare(directory, {
          DOCUMENT_QUALITY_NOW: "2026-12-19T12:00:00Z",
        }),
        backdatedHeadSha,
      );
      assert.deepEqual(manifest.reviewTargetIds, [
        ".agents/skills/check/SKILL.md",
        "README.md",
      ]);
      const skillTarget = manifest.targetCatalog.find(
        (target) => target.id === ".agents/skills/check/SKILL.md",
      );
      assert.deepEqual(skillTarget, {
        files: [
          ".agents/skills/check/SKILL.md",
          ".agents/skills/check/references/local.md",
        ],
        id: ".agents/skills/check/SKILL.md",
        kind: "skill",
      });
      assert.ok("targetChanges" in manifest);
      assert.deepEqual(manifest.targetChanges, [
        {
          changedFiles: [".agents/skills/check/references/local.md"],
          changedLines: 50,
          commitCount: 1,
          commits: [
            {
              committedAt: "2026-12-15T10:00:00Z",
              sha: qualifyingSha,
              subject: "docs: edit readme and skill reference in window",
            },
          ],
          targetId: ".agents/skills/check/SKILL.md",
        },
        {
          changedFiles: ["README.md"],
          changedLines: 50,
          commitCount: 1,
          commits: [
            {
              committedAt: "2026-12-15T10:00:00Z",
              sha: qualifyingSha,
              subject: "docs: edit readme and skill reference in window",
            },
          ],
          targetId: "README.md",
        },
      ]);
    } finally {
      await rm(directory, { force: true, recursive: true });
    }
  });

  it("selects the complete Skill bundle when only a Skill reference file changes", async () => {
    const directory = await initTempRepo();
    try {
      await commitAt(directory, "initial", "2026-12-01T00:00:00Z", {
        "README.md": "# Root\n",
        ".agents/skills/check/SKILL.md": "# Check\n",
        ".agents/skills/check/references/local.md": "# Local v1\n",
        "knowledge-base/plugins/knowledge-base/knowledge/index.md":
          catalogMarkdown([["a.md", "evergreen"]]),
        "knowledge-base/plugins/knowledge-base/knowledge/a.md": "# A\n",
      });
      const referenceEditSha = await commitAt(
        directory,
        "docs: edit only skill reference",
        "2026-12-16T10:00:00Z",
        {
          ".agents/skills/check/references/local.md": `# Local v1\n${documentLines("Reference details", 50)}`,
        },
      );

      const manifest = assertManifest(
        await runPrepare(directory, {
          DOCUMENT_QUALITY_NOW: "2026-12-19T12:00:00Z",
        }),
        referenceEditSha,
      );
      assert.deepEqual(manifest.reviewTargetIds, [
        ".agents/skills/check/SKILL.md",
      ]);
      const skillTarget = manifest.targetCatalog.find(
        (target) => target.id === ".agents/skills/check/SKILL.md",
      );
      assert.deepEqual(skillTarget, {
        files: [
          ".agents/skills/check/SKILL.md",
          ".agents/skills/check/references/local.md",
        ],
        id: ".agents/skills/check/SKILL.md",
        kind: "skill",
      });
      assert.ok("targetChanges" in manifest);
      assert.deepEqual(manifest.targetChanges, [
        {
          changedFiles: [".agents/skills/check/references/local.md"],
          changedLines: 50,
          commitCount: 1,
          commits: [
            {
              committedAt: "2026-12-16T10:00:00Z",
              sha: referenceEditSha,
              subject: "docs: edit only skill reference",
            },
          ],
          targetId: ".agents/skills/check/SKILL.md",
        },
      ]);
    } finally {
      await rm(directory, { force: true, recursive: true });
    }
  });

  it("fails closed on shallow changed runs, invalid/conflicting overrides, relative output paths, and unresolvable or non-ancestor base_ref", async () => {
    const directory = await initTempRepo();
    const shallowDirectory = await mkdtemp(
      join(tmpdir(), "document-quality-prepare-shallow-fail-"),
    );
    try {
      await commitAt(directory, "initial", "2026-12-01T00:00:00Z", {
        "README.md": "# Root\n",
        "knowledge-base/plugins/knowledge-base/knowledge/index.md":
          catalogMarkdown([["a.md", "evergreen"]]),
        "knowledge-base/plugins/knowledge-base/knowledge/a.md": "# A\n",
      });
      await runGit(directory, ["checkout", "-b", "diverged"]);
      const divergedSha = await commitAt(
        directory,
        "diverged branch commit",
        "2026-12-10T00:00:00Z",
        { "README.md": "# Diverged\n" },
      );
      await runGit(directory, ["checkout", "main"]);
      await commitAt(directory, "main advance", "2026-12-18T00:00:00Z", {
        "README.md": "# Main\n",
      });

      await runGit(shallowDirectory, [
        "clone",
        "--depth=1",
        pathToFileURL(directory).href,
        ".",
      ]);

      await assert.rejects(
        () => runPrepare(shallowDirectory),
        /shallow Git repository/u,
      );
      await assert.rejects(
        () =>
          runPrepare(directory, {
            DOCUMENT_QUALITY_BASE_REF: divergedSha,
          }),
        /is not a first-parent ancestor of HEAD/u,
      );
      for (const badRef of [
        "refs/heads/does-not-exist",
        "--all",
        "HEAD^{tree}",
      ]) {
        await assert.rejects(
          () =>
            runPrepare(directory, {
              DOCUMENT_QUALITY_BASE_REF: badRef,
            }),
          /DOCUMENT_QUALITY_BASE_REF/u,
        );
      }

      await assert.rejects(
        () => runPrepare(directory, {}, "relative-manifest.json"),
        /DOCUMENT_QUALITY_TARGET_MANIFEST must be absolute/u,
      );

      const invalidOverrides: Array<{
        env: Record<string, string>;
        pattern: RegExp;
      }> = [
        ...["0", "-1", "1.5", "1e1", "9007199254740992"].map((value) => ({
          env: { DOCUMENT_QUALITY_MAX_FILES: value },
          pattern: /DOCUMENT_QUALITY_MAX_FILES must be a positive integer/u,
        })),
        {
          env: {
            DOCUMENT_QUALITY_SELECTION_MODE: "all",
            DOCUMENT_QUALITY_MAX_FILES: "10",
          },
          pattern: /cannot be combined with DOCUMENT_QUALITY_MAX_FILES/u,
        },
        {
          env: { DOCUMENT_QUALITY_SELECTION_MODE: "partial" },
          pattern: /DOCUMENT_QUALITY_SELECTION_MODE must be/u,
        },
        {
          env: { DOCUMENT_QUALITY_SINCE_DAYS: "0" },
          pattern: /DOCUMENT_QUALITY_SINCE_DAYS must be a positive integer/u,
        },
        {
          env: { DOCUMENT_QUALITY_SINCE_DAYS: "1.5" },
          pattern: /DOCUMENT_QUALITY_SINCE_DAYS must be a positive integer/u,
        },
        {
          env: {
            DOCUMENT_QUALITY_NOW: "2026-12-19T12:00:00Z",
            DOCUMENT_QUALITY_SINCE_DAYS: "1000000",
          },
          pattern:
            /DOCUMENT_QUALITY_SINCE_DAYS must be a positive integer within a representable date range/u,
        },
        {
          env: { DOCUMENT_QUALITY_NOW: "2026-02-30T00:00:00Z" },
          pattern: /DOCUMENT_QUALITY_NOW must be a valid ISO-8601/u,
        },
        {
          env: {
            DOCUMENT_QUALITY_SELECTION_MODE: "all",
            DOCUMENT_QUALITY_SINCE_DAYS: "8",
          },
          pattern: /cannot be combined/u,
        },
        {
          env: {
            DOCUMENT_QUALITY_BASE_REF: "HEAD",
            DOCUMENT_QUALITY_SELECTION_MODE: "all",
          },
          pattern: /cannot be combined/u,
        },
        {
          env: {
            DOCUMENT_QUALITY_BASE_REF: "HEAD",
            DOCUMENT_QUALITY_SINCE_DAYS: "8",
          },
          pattern: /cannot be set together/u,
        },
      ];

      for (const { env, pattern } of invalidOverrides) {
        await assert.rejects(() => runPrepare(directory, env), pattern);
      }
    } finally {
      await rm(directory, { force: true, recursive: true });
      await rm(shallowDirectory, { force: true, recursive: true });
    }
  });

  it("measures size-pressure blob bytes at the requested Git revision rather than the working tree", async (t) => {
    const directory = await initTempRepo();
    t.after(() => rm(directory, { force: true, recursive: true }));

    const skillPath = ".agents/skills/pressure/SKILL.md";
    const knowledgeDir = "knowledge-base/plugins/knowledge-base/knowledge";
    const tinyDocPath = `${knowledgeDir}/tiny.md`;
    const pressureBody = "\u4e2d".repeat(2266);

    const baselineSha = await commitAt(
      directory,
      "baseline",
      "2026-12-01T00:00:00Z",
      {
        [skillPath]: `${pressureBody}x\n`,
        [`${knowledgeDir}/index.md`]: catalogMarkdown([
          ["tiny.md", "evergreen"],
        ]),
        [tinyDocPath]: "# Tiny\n",
      },
    );
    const pressureRevision = await commitAt(
      directory,
      "touch large skill at target revision",
      "2026-12-17T12:00:00Z",
      {
        [skillPath]: `${pressureBody}z\n`,
        [tinyDocPath]: "# Tiny v2\n",
      },
    );
    const shrunkHead = await commitAt(
      directory,
      "shrink skill at HEAD",
      "2026-12-18T12:00:00Z",
      {
        [skillPath]: "# Small\n",
      },
    );
    // Dirty working tree: make tiny.md exceed 85% while skill remains small.
    await writeRepoFiles(directory, {
      [tinyDocPath]: `${"\u4e2d".repeat(5803)}\n`,
    });

    const targetCatalog = [
      { files: [skillPath], id: skillPath, kind: "skill" as const },
      {
        files: [tinyDocPath],
        id: tinyDocPath,
        kind: "knowledge" as const,
        knowledgeType: "evergreen" as const,
      },
    ];

    const atPressureRevision = await resolveDocumentQualitySelection(
      directory,
      pressureRevision,
      targetCatalog,
      parseDocumentQualitySelectionRequest({
        DOCUMENT_QUALITY_BASE_REF: baselineSha,
      }),
    );
    assert.ok("targetChanges" in atPressureRevision);
    assert.deepEqual(
      atPressureRevision.targetChanges.map((change) => change.targetId),
      [skillPath],
    );

    const atDirtyHead = await resolveDocumentQualitySelection(
      directory,
      shrunkHead,
      targetCatalog,
      parseDocumentQualitySelectionRequest({
        DOCUMENT_QUALITY_BASE_REF: baselineSha,
      }),
    );
    assert.ok("targetChanges" in atDirtyHead);
    assert.deepEqual(atDirtyHead.targetChanges, []);
  });
});

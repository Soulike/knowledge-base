import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";

import {
  parseDocumentQualityManifest,
  type DocumentQualityManifest,
} from "./manifest-validation.ts";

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

describe("document-quality prepare-cli", { concurrency: 4 }, () => {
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
        "AGENTS.md": "# Agents updated outside window\n",
      });
      const readmeSha = await commitAt(
        directory,
        "docs: exact cutoff update",
        "2026-12-11T12:00:00Z",
        {
          "README.md": "# Root revised\n",
        },
      );
      const skillSha = await commitAt(
        directory,
        "refactor: revise skill bundle",
        "2026-12-15T10:00:00Z",
        {
          ".agents/skills/check/SKILL.md": "# Check v2\n",
          ".agents/skills/check/references/local.md": "# Local v2\n",
        },
      );
      const promptSha = await commitAt(
        directory,
        "chore: revise prompt file",
        "2026-12-16T10:00:00Z",
        {
          ".github/scripts/ai-review/prompts/extra.md": "# Extra v2\n",
        },
      );
      const headRevision = await commitAt(
        directory,
        "chore: touch only non-target files",
        "2026-12-17T10:00:00Z",
        {
          ".agents/skills/check/tests/case.md": "# Test v2\n",
          "docs/adr/0001-record.md": "# ADR note\n",
          "knowledge-base/docs/research/note.md": "# Research v2\n",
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
        basis: "since-days",
        mode: "changed",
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
          "README.md": "# Fresh Repo\n",
          "knowledge-base/plugins/knowledge-base/knowledge/index.md":
            catalogMarkdown([["a.md", "evergreen"]]),
          "knowledge-base/plugins/knowledge-base/knowledge/a.md": "# A\n",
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

      const sharedLongContent = Array.from(
        { length: 20 },
        (_, index) =>
          `Line ${String(index + 1)} of shared prose for similarity.`,
      ).join("\n");
      await commitAt(historyRepo, "baseline", "2026-12-01T00:00:00Z", {
        "AGENTS.md": `${sharedLongContent}\n`,
        "knowledge-base/plugins/alpha/README.md": `${sharedLongContent}\n`,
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
          "knowledge-base/plugins/knowledge-base/knowledge/a.md":
            "# A from feature\n",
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
        "docs: rename plugin README alongside root README",
        "2026-12-15T10:00:00Z",
        {
          "knowledge-base/README.md": "# Knowledge Base\n",
        },
      );

      const copySha = await commitAt(
        historyRepo,
        "docs: copy and evolve AGENTS",
        "2026-12-16T10:00:00Z",
        {
          "AGENTS.md": `${sharedLongContent}\nUpdated root line.\n`,
          "knowledge-base/AGENTS.md": `${sharedLongContent}\n`,
        },
      );

      const copyStatusOutput = await runGit(historyRepo, [
        "diff-tree",
        "--no-commit-id",
        "--name-status",
        "-r",
        "-M",
        "-C",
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
        "AGENTS.md",
        "knowledge-base/AGENTS.md",
        "knowledge-base/plugins/beta/README.md",
        "knowledge-base/plugins/knowledge-base/knowledge/a.md",
        "knowledge-base/README.md",
      ]);
      assert.ok("targetChanges" in manifest);
      assert.deepEqual(
        manifest.targetChanges.map((change) => ({
          changedFiles: change.changedFiles,
          commitCount: change.commitCount,
          latestSha: change.commits[0]?.sha,
          targetId: change.targetId,
        })),
        [
          {
            changedFiles: ["AGENTS.md"],
            commitCount: 1,
            latestSha: copySha,
            targetId: "AGENTS.md",
          },
          {
            changedFiles: ["knowledge-base/AGENTS.md"],
            commitCount: 1,
            latestSha: copySha,
            targetId: "knowledge-base/AGENTS.md",
          },
          {
            changedFiles: ["knowledge-base/plugins/beta/README.md"],
            commitCount: 1,
            latestSha: renameSha,
            targetId: "knowledge-base/plugins/beta/README.md",
          },
          {
            changedFiles: [
              "knowledge-base/plugins/knowledge-base/knowledge/a.md",
            ],
            commitCount: 1,
            latestSha: mergeSha,
            targetId: "knowledge-base/plugins/knowledge-base/knowledge/a.md",
          },
          {
            changedFiles: ["knowledge-base/README.md"],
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

  it("emits a valid empty review subset on quiet windows and does not truncate high-churn weeks", async () => {
    const quietRepo = await initTempRepo();
    const churnRepo = await initTempRepo();
    try {
      await commitAt(quietRepo, "old docs", "2026-12-01T00:00:00Z", {
        "README.md": "# Root\n",
        "knowledge-base/plugins/knowledge-base/knowledge/index.md":
          catalogMarkdown([["a.md", "evergreen"]]),
        "knowledge-base/plugins/knowledge-base/knowledge/a.md": "# A\n",
      });
      const quietRevision = await commitAt(
        quietRepo,
        "chore: bump manifest",
        "2026-12-18T12:00:00Z",
        {
          "knowledge-base/plugins/knowledge-base/plugin.json":
            '{"version":"2"}\n',
        },
      );
      const quietManifest = assertManifest(
        await runPrepare(quietRepo, {
          DOCUMENT_QUALITY_NOW: "2026-12-19T12:00:00Z",
        }),
        quietRevision,
      );
      assert.deepEqual(quietManifest.reviewTargetIds, []);
      assert.ok("targetChanges" in quietManifest);
      assert.deepEqual(quietManifest.targetChanges, []);

      const leafNames = Array.from(
        { length: 25 },
        (_, index) => `doc-${String(index + 1).padStart(2, "0")}.md`,
      );
      const initialFiles: Record<string, string> = {
        "README.md": "# Root 0\n",
        "knowledge-base/plugins/knowledge-base/knowledge/index.md":
          catalogMarkdown(leafNames.map((name) => [name, "evergreen"])),
      };
      for (const name of leafNames) {
        initialFiles[
          `knowledge-base/plugins/knowledge-base/knowledge/${name}`
        ] = `# ${name} v0\n`;
      }
      await commitAt(
        churnRepo,
        "baseline",
        "2026-12-01T00:00:00Z",
        initialFiles,
      );

      let latestSha = "";
      for (let index = 1; index <= 25; index += 1) {
        const leafName = leafNames[index - 1];
        assert.ok(leafName !== undefined);
        const day = 12 + Math.floor((index - 1) / 4);
        const hour = (index - 1) % 4;
        const isoDate = `2026-12-${String(day).padStart(2, "0")}T${String(hour).padStart(2, "0")}:00:00Z`;
        latestSha = await commitAt(
          churnRepo,
          `docs: churn revision ${String(index)}`,
          isoDate,
          {
            "README.md": `# Root ${String(index)}\n`,
            [`knowledge-base/plugins/knowledge-base/knowledge/${leafName}`]: `# ${leafName} v1\n`,
          },
        );
      }

      const churnManifest = assertManifest(
        await runPrepare(churnRepo, {
          DOCUMENT_QUALITY_NOW: "2026-12-19T12:00:00Z",
        }),
        latestSha,
      );
      assert.equal(churnManifest.reviewTargetIds.length, 26);
      assert.ok("targetChanges" in churnManifest);
      const readmeChange = churnManifest.targetChanges.find(
        (change) => change.targetId === "README.md",
      );
      assert.ok(readmeChange !== undefined);
      assert.equal(readmeChange.commitCount, 25);
      assert.equal(readmeChange.commits.length, 20);
      assert.equal(readmeChange.commits[0]?.sha, latestSha);
      assert.equal(readmeChange.commits[0]?.subject, "docs: churn revision 25");
    } finally {
      await rm(quietRepo, { force: true, recursive: true });
      await rm(churnRepo, { force: true, recursive: true });
    }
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
          "AGENTS.md": "# Agents v2\n",
        },
      );
      const headSha = await commitAt(
        directory,
        "recent update",
        "2026-12-18T00:00:00Z",
        {
          "README.md": "# Root v2\n",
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
        baseRef: "v-baseline",
        baseRevision: baseSha,
        basis: "base-ref",
        mode: "changed",
      });
      assert.deepEqual(fromTag.reviewTargetIds, ["AGENTS.md", "README.md"]);

      const fromMid = assertManifest(
        await runPrepare(directory, {
          DOCUMENT_QUALITY_BASE_REF: midSha,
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
          "knowledge-base/plugins/knowledge-base/knowledge/a.md": "# A v2\n",
        },
      );

      await runGit(directory, ["checkout", "main"]);
      const firstParentBeforeMergeSha = await commitAt(
        directory,
        "docs: edit AGENTS on main before merge",
        "2026-12-06T00:00:00Z",
        {
          "AGENTS.md": "# Agents v2\n",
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
          "README.md": "# Root v2\n",
        },
      );

      const fromFirstParentAncestor = assertManifest(
        await runPrepare(directory, {
          DOCUMENT_QUALITY_BASE_REF: firstParentBeforeMergeSha,
        }),
        headSha,
      );
      assert.deepEqual(fromFirstParentAncestor.selection, {
        baseRef: firstParentBeforeMergeSha,
        baseRevision: firstParentBeforeMergeSha,
        basis: "base-ref",
        mode: "changed",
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
        "AGENTS.md": "# Agents v2\n",
      });
      await commitAt(directory, "exact windowEnd", "2026-12-19T12:00:00Z", {
        "README.md": "# Root v2\n",
      });
      const afterWindowHeadSha = await commitAt(
        directory,
        "after windowEnd",
        "2026-12-19T12:00:01Z",
        {
          "knowledge-base/plugins/knowledge-base/knowledge/a.md": "# A v2\n",
        },
      );

      const manifest = assertManifest(
        await runPrepare(directory, {
          DOCUMENT_QUALITY_NOW: "2026-12-19T12:00:00Z",
        }),
        afterWindowHeadSha,
      );
      assert.deepEqual(manifest.selection, {
        basis: "since-days",
        mode: "changed",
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
          "README.md": "# Root v2\n",
          ".agents/skills/check/references/local.md": "# Local v2\n",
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
          ".agents/skills/check/references/local.md": "# Local v2\n",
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
});

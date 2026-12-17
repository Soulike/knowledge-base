import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  chmod,
  mkdir,
  mkdtemp,
  readFile,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { releasePluginVersions } from "./release.ts";
import {
  commitAll,
  configureGitUser,
  defaultCorePlugin,
  git,
  gitBare,
  type PluginSpec,
  seedPlugins,
  writeMarketplace,
  writePluginManifest,
} from "./test-helpers.ts";

const releaseCliPath = fileURLToPath(new URL("./release.ts", import.meta.url));

async function createRemoteAndClone(
  t: test.TestContext,
  plugins: readonly PluginSpec[] = [defaultCorePlugin],
): Promise<{
  root: string;
  remote: string;
  clone: string;
  initialSha: string;
}> {
  const root = await mkdtemp(join(tmpdir(), "knowledge-base-version-release-"));
  t.after(() => rm(root, { force: true, recursive: true }));

  const remote = join(root, "origin.git");
  const clone = join(root, "work");
  execFileSync("git", ["init", "--bare", "--initial-branch=main", remote], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  execFileSync("git", ["clone", remote, clone], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  configureGitUser(
    clone,
    "Plugin Release Bot",
    "plugin-release-bot@users.noreply.github.com",
  );

  await seedPlugins(clone, plugins);
  const initialSha = commitAll(clone, "initial release");
  git(clone, ["push", "origin", "HEAD:refs/heads/main"]);

  return { root, remote, clone, initialSha };
}

test("requires a target branch argument on the CLI", () => {
  const result = spawnSync(process.execPath, [releaseCliPath], {
    encoding: "utf8",
  });

  assert.equal(result.status, 2);
  assert.equal(result.stderr, "Usage: node release.ts <branch> [remote]\n");
});

test("returns noop when only non-versioned files or manifest metadata changed", async (t) => {
  const core: PluginSpec = {
    name: "knowledge-base",
    directory: "knowledge-base/plugins/knowledge-base",
    version: "2026.8.15-1",
    description: "Initial",
  };
  const { remote, clone } = await createRemoteAndClone(t, [core]);

  await writeFile(join(clone, "README.md"), "# Updated README\n");
  await writePluginManifest(clone, { ...core, description: "Updated" });
  const baseSha = commitAll(clone, "docs and metadata update");
  git(clone, ["push", "origin", "HEAD:refs/heads/main"]);

  const result = await releasePluginVersions({
    repository: clone,
    branch: "main",
    now: new Date("2026-08-15T12:00:00+08:00"),
    retryDelayMs: 0,
  });

  assert.deepEqual(result, {
    status: "noop",
    baseSha,
    plugins: [],
  });
  assert.equal(gitBare(remote, ["rev-parse", "refs/heads/main"]), baseSha);
});

test("backtracks across stacked commits, publishes one [skip ci] commit, and is idempotent on rerun", async (t) => {
  const core: PluginSpec = {
    name: "knowledge-base",
    directory: "knowledge-base/plugins/knowledge-base",
    version: "2026.8.15-1",
  };
  const { remote, clone } = await createRemoteAndClone(t, [core]);

  await writeFile(
    join(clone, core.directory, "knowledge/index.md"),
    "# First PR update\n",
  );
  commitAll(clone, "pr 1: update knowledge");

  await writeFile(join(clone, "README.md"), "# Second PR non-plugin update\n");
  const headBeforeRelease = commitAll(clone, "pr 2: update readme");
  git(clone, ["push", "origin", "HEAD:refs/heads/main"]);

  const published = await releasePluginVersions({
    repository: clone,
    branch: "main",
    now: new Date("2026-08-15T18:00:00+08:00"),
    retryDelayMs: 0,
  });

  assert.equal(published.status, "published");
  assert.equal(published.baseSha, headBeforeRelease);
  assert.equal(published.attempts, 1);
  assert.deepEqual(published.plugins, [
    {
      name: "knowledge-base",
      manifestPath: "knowledge-base/plugins/knowledge-base/plugin.json",
      previousVersion: "2026.8.15-1",
      version: "2026.8.15-2",
    },
  ]);

  const remoteTip = gitBare(remote, ["rev-parse", "refs/heads/main"]);
  assert.equal(remoteTip, published.commitSha);
  const subject = gitBare(remote, ["show", "-s", "--format=%s", remoteTip]);
  assert.match(subject, /knowledge-base 2026\.8\.15-2/u);
  assert.ok(subject.endsWith("[skip ci]"), `Expected [skip ci] in: ${subject}`);
  const manifestContent = await readFile(
    join(clone, core.directory, "plugin.json"),
    "utf8",
  );
  assert.equal(JSON.parse(manifestContent).version, "2026.8.15-2");

  const rerun = await releasePluginVersions({
    repository: clone,
    branch: "main",
    now: new Date("2026-08-15T18:05:00+08:00"),
    retryDelayMs: 0,
  });
  assert.deepEqual(rerun, {
    status: "noop",
    baseSha: published.commitSha,
    plugins: [],
  });
});

test("treats edited-and-reverted versioned content as a clean noop", async (t) => {
  const core: PluginSpec = {
    name: "knowledge-base",
    directory: "knowledge-base/plugins/knowledge-base",
    version: "2026.8.15-1",
  };
  const { remote, clone } = await createRemoteAndClone(t, [core]);

  await writeFile(
    join(clone, core.directory, "knowledge/index.md"),
    "# Temporary change\n",
  );
  commitAll(clone, "edit knowledge");

  await writeFile(
    join(clone, core.directory, "knowledge/index.md"),
    `# ${core.name}\n`,
  );
  const revertedSha = commitAll(clone, "revert knowledge");
  git(clone, ["push", "origin", "HEAD:refs/heads/main"]);

  const result = await releasePluginVersions({
    repository: clone,
    branch: "main",
    now: new Date("2026-08-15T18:00:00+08:00"),
    retryDelayMs: 0,
  });

  assert.deepEqual(result, {
    status: "noop",
    baseSha: revertedSha,
    plugins: [],
  });
  assert.equal(gitBare(remote, ["rev-parse", "refs/heads/main"]), revertedSha);
});

test("aggregates multi-plugin changes and unconditionally releases new 0.0.0 plugins in one [skip ci] commit", async (t) => {
  const core: PluginSpec = {
    name: "knowledge-base",
    directory: "knowledge-base/plugins/knowledge-base",
    version: "2026.8.15-1",
  };
  const chromium: PluginSpec = {
    name: "chromium",
    directory: "knowledge-base/plugins/chromium",
    version: "2026.8.15-2",
  };
  const utilities: PluginSpec = {
    name: "utilities",
    directory: "knowledge-base/plugins/utilities",
    version: "2026.8.14-1",
  };
  const { remote, clone } = await createRemoteAndClone(t, [
    core,
    chromium,
    utilities,
  ]);

  await mkdir(join(clone, chromium.directory, "skills/s"), { recursive: true });
  await writeFile(
    join(clone, chromium.directory, "skills/s/SKILL.md"),
    "# Chromium Skill\n",
  );
  commitAll(clone, "update chromium skill");

  const codex: PluginSpec = {
    name: "codex",
    directory: "knowledge-base/plugins/codex",
    version: "0.0.0",
  };
  await writeMarketplace(clone, [core, chromium, utilities, codex]);
  await writePluginManifest(clone, codex);
  await mkdir(join(clone, codex.directory, "knowledge"), { recursive: true });
  await writeFile(
    join(clone, codex.directory, "knowledge/index.md"),
    "# Codex\n",
  );
  await mkdir(join(clone, core.directory, "references/shared"), {
    recursive: true,
  });
  await writeFile(
    join(clone, core.directory, "references/shared/guide.md"),
    "# Guide\n",
  );
  commitAll(clone, "add codex plugin and update core reference");
  git(clone, ["push", "origin", "HEAD:refs/heads/main"]);

  const originalUtilitiesManifest = await readFile(
    join(clone, utilities.directory, "plugin.json"),
    "utf8",
  );

  const published = await releasePluginVersions({
    repository: clone,
    branch: "main",
    now: new Date("2026-08-15T20:00:00+08:00"),
    retryDelayMs: 0,
  });

  assert.equal(published.status, "published");
  assert.deepEqual(published.plugins, [
    {
      name: "knowledge-base",
      manifestPath: "knowledge-base/plugins/knowledge-base/plugin.json",
      previousVersion: "2026.8.15-1",
      version: "2026.8.15-2",
    },
    {
      name: "chromium",
      manifestPath: "knowledge-base/plugins/chromium/plugin.json",
      previousVersion: "2026.8.15-2",
      version: "2026.8.15-3",
    },
    {
      name: "codex",
      manifestPath: "knowledge-base/plugins/codex/plugin.json",
      previousVersion: "0.0.0",
      version: "2026.8.15-1",
    },
  ]);

  const remoteTip = gitBare(remote, ["rev-parse", "refs/heads/main"]);
  assert.equal(remoteTip, published.commitSha);
  const subject = gitBare(remote, ["show", "-s", "--format=%s", remoteTip]);
  assert.match(subject, /knowledge-base 2026\.8\.15-2/u);
  assert.match(subject, /chromium 2026\.8\.15-3/u);
  assert.match(subject, /codex 2026\.8\.15-1/u);
  assert.doesNotMatch(subject, /utilities/u);
  assert.ok(subject.endsWith("[skip ci]"));

  assert.equal(
    await readFile(join(clone, utilities.directory, "plugin.json"), "utf8"),
    originalUtilitiesManifest,
  );
});

test("tracks a relocated plugin across marketplace history without bumping untouched siblings", async (t) => {
  const oldCore: PluginSpec = {
    name: "knowledge-base",
    directory: "knowledge-base/plugin",
    version: "2026.8.15-1",
  };
  const codex: PluginSpec = {
    name: "codex",
    directory: "knowledge-base/plugins/codex",
    version: "2026.8.15-1",
  };
  const { clone } = await createRemoteAndClone(t, [oldCore, codex]);

  const newCore: PluginSpec = {
    name: "knowledge-base",
    directory: "knowledge-base/plugins/knowledge-base",
    version: "2026.8.15-1",
  };
  await mkdir(join(clone, "knowledge-base/plugins"), { recursive: true });
  await rename(join(clone, oldCore.directory), join(clone, newCore.directory));
  await writeMarketplace(clone, [newCore, codex]);
  commitAll(clone, "relocate knowledge-base plugin");
  git(clone, ["push", "origin", "HEAD:refs/heads/main"]);

  const published = await releasePluginVersions({
    repository: clone,
    branch: "main",
    now: new Date("2026-08-16T09:00:00+08:00"),
    retryDelayMs: 0,
  });

  assert.equal(published.status, "published");
  assert.deepEqual(published.plugins, [
    {
      name: "knowledge-base",
      manifestPath: "knowledge-base/plugins/knowledge-base/plugin.json",
      previousVersion: "2026.8.15-1",
      version: "2026.8.16-1",
    },
  ]);
});

test("follows first-parent mainline history across merge commits", async (t) => {
  const core: PluginSpec = {
    name: "knowledge-base",
    directory: "knowledge-base/plugins/knowledge-base",
    version: "2026.8.15-1",
  };
  const { clone, initialSha } = await createRemoteAndClone(t, [core]);

  git(clone, ["switch", "--create", "feature-docs", initialSha]);
  await writeFile(join(clone, "README.md"), "# Feature docs only\n");
  const featureSha = commitAll(clone, "feature: docs only");

  git(clone, ["switch", "main"]);
  await writeFile(
    join(clone, core.directory, "knowledge/index.md"),
    "# Mainline knowledge update\n",
  );
  commitAll(clone, "mainline knowledge change");
  git(clone, ["push", "origin", "HEAD:refs/heads/main"]);

  const firstRelease = await releasePluginVersions({
    repository: clone,
    branch: "main",
    now: new Date("2026-08-15T12:00:00+08:00"),
    retryDelayMs: 0,
  });
  assert.equal(firstRelease.status, "published");

  git(clone, ["merge", "--no-ff", "-m", "merge feature-docs", featureSha]);
  git(clone, ["push", "origin", "HEAD:refs/heads/main"]);

  const afterMerge = await releasePluginVersions({
    repository: clone,
    branch: "main",
    now: new Date("2026-08-15T13:00:00+08:00"),
    retryDelayMs: 0,
  });
  assert.equal(afterMerge.status, "noop");
});

test("fails closed without writing or committing when execution clock predates existing version", async (t) => {
  const { remote, clone } = await createRemoteAndClone(t);

  await writeFile(
    join(clone, defaultCorePlugin.directory, "knowledge/index.md"),
    "# Core updated\n",
  );
  const headSha = commitAll(clone, "update core");
  git(clone, ["push", "origin", "HEAD:refs/heads/main"]);

  const originalManifest = await readFile(
    join(clone, defaultCorePlugin.directory, "plugin.json"),
    "utf8",
  );

  await assert.rejects(
    () =>
      releasePluginVersions({
        repository: clone,
        branch: "main",
        now: new Date("2026-08-14T10:00:00+08:00"),
        retryDelayMs: 0,
      }),
    /predates base version/u,
  );
  assert.equal(
    await readFile(
      join(clone, defaultCorePlugin.directory, "plugin.json"),
      "utf8",
    ),
    originalManifest,
  );
  assert.equal(git(clone, ["rev-parse", "HEAD"]), headSha);
  assert.equal(gitBare(remote, ["rev-parse", "refs/heads/main"]), headSha);
});

test("prevalidates all manifests before writing and exits 1 on CLI when a later manifest is malformed", async (t) => {
  const alpha: PluginSpec = {
    name: "alpha",
    directory: "knowledge-base/plugins/alpha",
    version: "2026.8.15-1",
  };
  const beta: PluginSpec = {
    name: "beta",
    directory: "knowledge-base/plugins/beta",
    version: "2026.8.15-1",
  };
  const { clone } = await createRemoteAndClone(t, [alpha, beta]);

  await writeFile(
    join(clone, alpha.directory, "knowledge/index.md"),
    "# Alpha updated\n",
  );
  await writeFile(
    join(clone, beta.directory, "plugin.json"),
    "{ invalid json\n",
  );
  const malformedSha = commitAll(clone, "corrupt beta manifest");
  git(clone, ["push", "origin", "HEAD:refs/heads/main"]);

  const originalAlpha = await readFile(
    join(clone, alpha.directory, "plugin.json"),
    "utf8",
  );

  const cliFailure = spawnSync(
    process.execPath,
    [releaseCliPath, "main", "origin"],
    { cwd: clone, encoding: "utf8" },
  );
  assert.equal(cliFailure.status, 1);
  assert.match(cliFailure.stderr, /beta\/plugin\.json/u);
  assert.equal(
    await readFile(join(clone, alpha.directory, "plugin.json"), "utf8"),
    originalAlpha,
  );
  assert.equal(git(clone, ["rev-parse", "HEAD"]), malformedSha);
});

test("classifies a competing clone non-fast-forward push as superseded without retrying and exits 0 on CLI", async (t) => {
  const core: PluginSpec = {
    name: "knowledge-base",
    directory: "knowledge-base/plugins/knowledge-base",
    version: "2026.8.15-1",
  };
  const { root, remote, clone } = await createRemoteAndClone(t, [core]);

  await writeFile(
    join(clone, core.directory, "knowledge/index.md"),
    "# PR 1 update\n",
  );
  const baseSha = commitAll(clone, "pr 1");
  git(clone, ["push", "origin", "HEAD:refs/heads/main"]);

  // Competing clone pushes PR 2 to origin while our runner is still at baseSha.
  const competingClone = join(root, "competing");
  execFileSync("git", ["clone", remote, competingClone], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  configureGitUser(competingClone);
  await writeFile(join(competingClone, "README.md"), "# PR 2 landed\n");
  const competingSha = commitAll(competingClone, "pr 2");
  git(competingClone, ["push", "origin", "HEAD:refs/heads/main"]);

  const superseded = await releasePluginVersions({
    repository: clone,
    branch: "main",
    now: new Date("2026-08-15T18:00:00+08:00"),
    retryDelayMs: 0,
  });

  assert.equal(superseded.status, "superseded");
  assert.equal(superseded.baseSha, baseSha);
  assert.equal(superseded.remoteSha, competingSha);
  assert.equal(superseded.attempts, 1);
  assert.equal(gitBare(remote, ["rev-parse", "refs/heads/main"]), competingSha);

  // Verify the CLI exits 0 on the same superseded race from a fresh clone at baseSha.
  const cliClone = join(root, "cli-race");
  execFileSync("git", ["clone", remote, cliClone], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  configureGitUser(cliClone);
  git(cliClone, ["reset", "--hard", baseSha]);

  const cliResult = spawnSync(process.execPath, [releaseCliPath, "main"], {
    cwd: cliClone,
    encoding: "utf8",
  });
  assert.equal(cliResult.status, 0, cliResult.stderr);
  assert.match(cliResult.stdout, /Push superseded/u);
  assert.equal(gitBare(remote, ["rev-parse", "refs/heads/main"]), competingSha);
});

test("retries once on a transient push failure and succeeds on the second attempt", async (t) => {
  const core: PluginSpec = {
    name: "knowledge-base",
    directory: "knowledge-base/plugins/knowledge-base",
    version: "2026.8.15-1",
  };
  const { root, remote, clone } = await createRemoteAndClone(t, [core]);

  await writeFile(
    join(clone, core.directory, "knowledge/index.md"),
    "# Updated knowledge\n",
  );
  commitAll(clone, "update knowledge");
  git(clone, ["push", "origin", "HEAD:refs/heads/main"]);

  const failOnceMarker = join(root, "fail-first-push");
  const hookPath = join(remote, "hooks/pre-receive");
  await writeFile(
    hookPath,
    `#!/bin/sh
if [ ! -f "${failOnceMarker}" ]; then
  : > "${failOnceMarker}"
  echo "simulated transient remote push failure" >&2
  exit 1
fi
exit 0
`,
  );
  await chmod(hookPath, 0o755);

  const published = await releasePluginVersions({
    repository: clone,
    branch: "main",
    now: new Date("2026-08-15T18:00:00+08:00"),
    retryDelayMs: 0,
  });

  assert.equal(published.status, "published");
  assert.equal(published.attempts, 2);
  assert.equal(
    gitBare(remote, ["rev-parse", "refs/heads/main"]),
    published.commitSha,
  );
});

test("fails with push diagnostics after two failed attempts when remote has not moved", async (t) => {
  const { root, remote, clone } = await createRemoteAndClone(t);

  await writeFile(
    join(clone, defaultCorePlugin.directory, "knowledge/index.md"),
    "# Updated knowledge\n",
  );
  const baseSha = commitAll(clone, "update knowledge");
  git(clone, ["push", "origin", "HEAD:refs/heads/main"]);

  const attemptLog = join(root, "attempts.log");
  const hookPath = join(remote, "hooks/pre-receive");
  await writeFile(
    hookPath,
    `#!/bin/sh
echo "attempt" >> "${attemptLog}"
echo "push declined due to repository rule violations" >&2
exit 1
`,
  );
  await chmod(hookPath, 0o755);

  await assert.rejects(
    () =>
      releasePluginVersions({
        repository: clone,
        branch: "main",
        now: new Date("2026-08-15T18:00:00+08:00"),
        retryDelayMs: 0,
      }),
    /push declined due to repository rule violations/u,
  );

  const attempts = (await readFile(attemptLog, "utf8"))
    .trim()
    .split("\n")
    .filter((line) => line.length > 0);
  assert.equal(attempts.length, 2);
  assert.equal(gitBare(remote, ["rev-parse", "refs/heads/main"]), baseSha);
});

test("recovers the prior release baseline across a corrupt-manifest then manifest-only repair sequence", async (t) => {
  const { remote, clone } = await createRemoteAndClone(t);

  await writeFile(
    join(clone, defaultCorePlugin.directory, "knowledge/index.md"),
    "# Content changed in corrupt commit\n",
  );
  await writeFile(
    join(clone, defaultCorePlugin.directory, "plugin.json"),
    "{ malformed manifest\n",
  );
  commitAll(clone, "change knowledge and corrupt manifest");

  await writePluginManifest(clone, defaultCorePlugin);
  commitAll(clone, "repair manifest back to previous version");

  await writeFile(join(clone, "README.md"), "# Later non-plugin push\n");
  const headBeforeRelease = commitAll(clone, "later non-plugin update");
  git(clone, ["push", "origin", "HEAD:refs/heads/main"]);

  const published = await releasePluginVersions({
    repository: clone,
    branch: "main",
    now: new Date("2026-08-15T19:00:00+08:00"),
    retryDelayMs: 0,
  });

  assert.equal(published.status, "published");
  assert.equal(published.baseSha, headBeforeRelease);
  assert.deepEqual(published.plugins, [
    {
      name: "knowledge-base",
      manifestPath: "knowledge-base/plugins/knowledge-base/plugin.json",
      previousVersion: "2026.8.15-1",
      version: "2026.8.15-2",
    },
  ]);
  assert.equal(
    gitBare(remote, ["rev-parse", "refs/heads/main"]),
    published.commitSha,
  );
});

test("recovers the prior release baseline across a corrupt-marketplace then marketplace-only repair sequence", async (t) => {
  const { clone } = await createRemoteAndClone(t);

  await writeFile(
    join(clone, defaultCorePlugin.directory, "knowledge/index.md"),
    "# Content changed while marketplace was corrupt\n",
  );
  await writeFile(
    join(clone, ".claude-plugin/marketplace.json"),
    "{ malformed marketplace\n",
  );
  commitAll(clone, "change knowledge and corrupt marketplace");

  await writeMarketplace(clone, [defaultCorePlugin]);
  commitAll(clone, "repair marketplace");
  git(clone, ["push", "origin", "HEAD:refs/heads/main"]);

  const published = await releasePluginVersions({
    repository: clone,
    branch: "main",
    now: new Date("2026-08-15T19:30:00+08:00"),
    retryDelayMs: 0,
  });

  assert.equal(published.status, "published");
  assert.deepEqual(published.plugins, [
    {
      name: "knowledge-base",
      manifestPath: "knowledge-base/plugins/knowledge-base/plugin.json",
      previousVersion: "2026.8.15-1",
      version: "2026.8.15-2",
    },
  ]);
});

test("fails closed instead of returning noop when an invalid historical commit prevents establishing a release baseline", async (t) => {
  const { clone } = await createRemoteAndClone(t);

  await writeFile(
    join(clone, defaultCorePlugin.directory, "knowledge/index.md"),
    "# Changed while manifest broken\n",
  );
  await writeFile(
    join(clone, defaultCorePlugin.directory, "plugin.json"),
    "{ malformed manifest\n",
  );
  const corruptSha = commitAll(clone, "corrupt manifest");

  // Repair manifest to a different calendar version than the pre-corruption baseline.
  await writePluginManifest(clone, {
    ...defaultCorePlugin,
    version: "2026.8.15-2",
  });
  commitAll(clone, "repair manifest to new version");
  git(clone, ["push", "origin", "HEAD:refs/heads/main"]);

  await assert.rejects(
    () =>
      releasePluginVersions({
        repository: clone,
        branch: "main",
        now: new Date("2026-08-15T20:00:00+08:00"),
        retryDelayMs: 0,
      }),
    new RegExp(`release baseline.*${corruptSha}`, "u"),
  );
});

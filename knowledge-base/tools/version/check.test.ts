import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdir, mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const checkerPath = fileURLToPath(new URL("./check.ts", import.meta.url));

interface PluginSpec {
  name: string;
  directory: string;
  version: string;
  description?: string;
}

function git(repository: string, arguments_: string[]): string {
  return execFileSync("git", ["-C", repository, ...arguments_], {
    encoding: "utf8",
  }).trim();
}

function commitAll(repository: string, message: string): string {
  git(repository, ["add", "-A"]);
  git(repository, ["commit", "-m", message]);
  return git(repository, ["rev-parse", "HEAD"]);
}

async function writeMarketplace(
  repository: string,
  plugins: readonly PluginSpec[],
): Promise<void> {
  await mkdir(join(repository, ".claude-plugin"), { recursive: true });
  await writeFile(
    join(repository, ".claude-plugin/marketplace.json"),
    `${JSON.stringify(
      {
        plugins: plugins.map((plugin) => ({
          name: plugin.name,
          source: `./${plugin.directory}`,
        })),
      },
      null,
      2,
    )}\n`,
  );
}

async function writePluginManifest(
  repository: string,
  plugin: PluginSpec,
): Promise<void> {
  await mkdir(join(repository, plugin.directory), { recursive: true });
  const manifest: Record<string, string> = {
    name: plugin.name,
    version: plugin.version,
  };
  if (plugin.description !== undefined) {
    manifest.description = plugin.description;
  }
  await writeFile(
    join(repository, plugin.directory, "plugin.json"),
    `${JSON.stringify(manifest, null, 2)}\n`,
  );
}

async function createRepository(
  t: test.TestContext,
  plugins: readonly PluginSpec[] = [
    {
      name: "knowledge-base",
      directory: "knowledge-base/plugins/knowledge-base",
      version: "2026.8.15-1",
    },
  ],
): Promise<{ repository: string; base: string }> {
  const repository = await mkdtemp(
    join(tmpdir(), "knowledge-base-version-check-"),
  );
  t.after(() => rm(repository, { force: true, recursive: true }));
  git(repository, ["init", "--initial-branch=main"]);
  git(repository, ["config", "user.name", "Plugin Version Test"]);
  git(repository, [
    "config",
    "user.email",
    "knowledge-base-version@example.com",
  ]);
  await writeMarketplace(repository, plugins);
  for (const plugin of plugins) {
    await writePluginManifest(repository, plugin);
    await mkdir(join(repository, plugin.directory, "knowledge"), {
      recursive: true,
    });
    await writeFile(
      join(repository, plugin.directory, "knowledge/index.md"),
      `# ${plugin.name}\n`,
    );
  }
  const base = commitAll(repository, "base");
  return { repository, base };
}

test("requires base and head revisions", () => {
  const result = spawnSync(process.execPath, [checkerPath], {
    encoding: "utf8",
  });

  assert.equal(result.status, 2);
  assert.equal(
    result.stderr,
    "Usage: node check.ts <target-revision> <head-revision>\n",
  );
});

test("allows plugin content and non-version manifest edits while version stays unchanged even after target advances", async (t) => {
  const basePlugin: PluginSpec = {
    name: "knowledge-base",
    directory: "knowledge-base/plugins/knowledge-base",
    version: "2026.8.15-1",
    description: "Initial description",
  };
  const { repository, base } = await createRepository(t, [basePlugin]);

  git(repository, ["switch", "--create", "topic", base]);
  await writeFile(
    join(repository, basePlugin.directory, "knowledge/index.md"),
    "# Updated knowledge\n",
  );
  await mkdir(join(repository, basePlugin.directory, "references/testing"), {
    recursive: true,
  });
  await writeFile(
    join(repository, basePlugin.directory, "references/testing/guide.md"),
    "# Testing guide\n",
  );
  await writePluginManifest(repository, {
    ...basePlugin,
    description: "Updated description",
  });
  const head = commitAll(repository, "edit plugin content and metadata");

  git(repository, ["switch", "--create", "target-base", base]);
  await writePluginManifest(repository, {
    ...basePlugin,
    version: "2026.8.15-2",
  });
  const target = commitAll(repository, "post-merge bot release on target");

  const result = spawnSync(process.execPath, [checkerPath, target, head], {
    cwd: repository,
    encoding: "utf8",
  });

  assert.equal(result.status, 0, result.stderr);
  assert.match(
    result.stdout,
    /Plugin 'knowledge-base' version remains 2026\.8\.15-1\./u,
  );
});

test("rejects pull requests that modify an existing plugin version", async (t) => {
  const basePlugin: PluginSpec = {
    name: "knowledge-base",
    directory: "knowledge-base/plugins/knowledge-base",
    version: "2026.8.15-1",
  };
  const { repository, base } = await createRepository(t, [basePlugin]);

  git(repository, ["switch", "--create", "topic", base]);
  await writeFile(
    join(repository, basePlugin.directory, "knowledge/index.md"),
    "# Updated knowledge\n",
  );
  await writePluginManifest(repository, {
    ...basePlugin,
    version: "2026.8.15-2",
  });
  const head = commitAll(repository, "manual version bump");

  const result = spawnSync(process.execPath, [checkerPath, base, head], {
    cwd: repository,
    encoding: "utf8",
  });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /knowledge-base/u);
  assert.match(result.stderr, /2026\.8\.15-1/u);
  assert.match(result.stderr, /2026\.8\.15-2/u);
  assert.match(result.stderr, /post-merge|main/iu);
});

test("requires newly added plugins to declare placeholder version 0.0.0 and rejects target-name collisions", async (t) => {
  const basePlugin: PluginSpec = {
    name: "knowledge-base",
    directory: "knowledge-base/plugins/knowledge-base",
    version: "2026.8.15-1",
  };
  const { repository, base } = await createRepository(t, [basePlugin]);

  git(repository, ["switch", "--create", "topic", base]);
  const newPlugin: PluginSpec = {
    name: "chromium",
    directory: "knowledge-base/plugins/chromium",
    version: "0.0.0",
  };
  await writeMarketplace(repository, [basePlugin, newPlugin]);
  await mkdir(join(repository, newPlugin.directory, "knowledge"), {
    recursive: true,
  });
  await writeFile(
    join(repository, newPlugin.directory, "knowledge/index.md"),
    "# Chromium\n",
  );

  for (const invalidVersion of ["0.1.0", "2026.8.15-1"]) {
    await writePluginManifest(repository, {
      ...newPlugin,
      version: invalidVersion,
    });
    const invalidHead = commitAll(
      repository,
      `add chromium with ${invalidVersion}`,
    );
    const rejected = spawnSync(
      process.execPath,
      [checkerPath, base, invalidHead],
      { cwd: repository, encoding: "utf8" },
    );
    assert.equal(rejected.status, 1);
    assert.match(rejected.stderr, /chromium/u);
    assert.match(rejected.stderr, /0\.0\.0/u);
  }

  await writeFile(
    join(repository, newPlugin.directory, "plugin.json"),
    `${JSON.stringify({ name: "chromium" }, null, 2)}\n`,
  );
  const missingVersionHead = commitAll(
    repository,
    "add chromium without version",
  );
  const missingVersionResult = spawnSync(
    process.execPath,
    [checkerPath, base, missingVersionHead],
    { cwd: repository, encoding: "utf8" },
  );
  assert.equal(missingVersionResult.status, 1);
  assert.match(missingVersionResult.stderr, /string 'version' field/u);

  await writePluginManifest(repository, newPlugin);
  const validNewHead = commitAll(repository, "add chromium with 0.0.0");
  const accepted = spawnSync(
    process.execPath,
    [checkerPath, base, validNewHead],
    { cwd: repository, encoding: "utf8" },
  );
  assert.equal(accepted.status, 0, accepted.stderr);
  assert.match(
    accepted.stdout,
    /New plugin 'chromium' declares placeholder version 0\.0\.0\./u,
  );

  git(repository, ["switch", "--create", "target-collision", base]);
  await writeMarketplace(repository, [basePlugin, newPlugin]);
  await writePluginManifest(repository, {
    ...newPlugin,
    version: "2026.8.15-1",
  });
  await mkdir(join(repository, newPlugin.directory, "knowledge"), {
    recursive: true,
  });
  await writeFile(
    join(repository, newPlugin.directory, "knowledge/index.md"),
    "# Target Chromium\n",
  );
  const targetWithChromium = commitAll(repository, "target added chromium");

  const collision = spawnSync(
    process.execPath,
    [checkerPath, targetWithChromium, validNewHead],
    { cwd: repository, encoding: "utf8" },
  );
  assert.equal(collision.status, 1);
  assert.match(collision.stderr, /chromium/u);
  assert.match(collision.stderr, /already exists on target/u);
});

test("allows deleting a plugin and relocating an existing plugin without changing its version", async (t) => {
  const corePlugin: PluginSpec = {
    name: "knowledge-base",
    directory: "knowledge-base/plugin",
    version: "2026.8.15-1",
  };
  const retiredPlugin: PluginSpec = {
    name: "retired",
    directory: "knowledge-base/plugins/retired",
    version: "2026.8.15-1",
  };
  const { repository, base } = await createRepository(t, [
    corePlugin,
    retiredPlugin,
  ]);

  const relocatedCore: PluginSpec = {
    name: "knowledge-base",
    directory: "knowledge-base/plugins/knowledge-base",
    version: "2026.8.15-1",
  };
  await mkdir(join(repository, "knowledge-base/plugins"), { recursive: true });
  await rename(
    join(repository, corePlugin.directory),
    join(repository, relocatedCore.directory),
  );
  await rm(join(repository, retiredPlugin.directory), {
    force: true,
    recursive: true,
  });
  await writeMarketplace(repository, [relocatedCore]);
  const head = commitAll(repository, "relocate core and delete retired plugin");

  // Mutating the working tree must not affect revision-based checking.
  await writeFile(join(repository, ".claude-plugin/marketplace.json"), "{}");

  const result = spawnSync(process.execPath, [checkerPath, base, head], {
    cwd: repository,
    encoding: "utf8",
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(
    result.stdout,
    "Plugin 'knowledge-base' version remains 2026.8.15-1.\n",
  );
});

test("reports all plugin violations together when multiple plugins fail", async (t) => {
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
  const { repository, base } = await createRepository(t, [alpha, beta]);

  const gamma: PluginSpec = {
    name: "gamma",
    directory: "knowledge-base/plugins/gamma",
    version: "0.1.0",
  };
  await writeMarketplace(repository, [alpha, beta, gamma]);
  await writePluginManifest(repository, { ...alpha, version: "2026.8.15-2" });
  await writePluginManifest(repository, { ...beta, version: "2026.8.15-2" });
  await writePluginManifest(repository, gamma);
  const head = commitAll(repository, "violate all three plugins");

  const result = spawnSync(process.execPath, [checkerPath, base, head], {
    cwd: repository,
    encoding: "utf8",
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /alpha/u);
  assert.match(result.stderr, /beta/u);
  assert.match(result.stderr, /gamma/u);
});

test("fails closed when no common ancestor is reachable between target and head", async (t) => {
  const { repository, base } = await createRepository(t);

  git(repository, ["checkout", "--orphan", "unrelated"]);
  git(repository, ["rm", "-rf", "."]);
  await writeMarketplace(repository, [
    {
      name: "knowledge-base",
      directory: "knowledge-base/plugins/knowledge-base",
      version: "2026.8.15-1",
    },
  ]);
  await writePluginManifest(repository, {
    name: "knowledge-base",
    directory: "knowledge-base/plugins/knowledge-base",
    version: "2026.8.15-1",
  });
  const orphanHead = commitAll(repository, "unrelated root");

  const result = spawnSync(process.execPath, [checkerPath, base, orphanHead], {
    cwd: repository,
    encoding: "utf8",
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /common ancestor|merge base/iu);
});

test("rejects duplicate or invalid marketplace plugin definitions", async (t) => {
  const { repository, base } = await createRepository(t);

  await writeFile(
    join(repository, ".claude-plugin/marketplace.json"),
    JSON.stringify({
      plugins: [
        {
          name: "knowledge-base",
          source: "./knowledge-base/plugins/knowledge-base",
        },
        {
          name: "knowledge-base",
          source: "./knowledge-base/plugins/knowledge-base",
        },
      ],
    }),
  );
  const duplicateHead = commitAll(repository, "duplicate plugin");
  const duplicateResult = spawnSync(
    process.execPath,
    [checkerPath, base, duplicateHead],
    { cwd: repository, encoding: "utf8" },
  );
  assert.equal(duplicateResult.status, 1);
  assert.match(
    duplicateResult.stderr,
    /Duplicate marketplace plugin 'knowledge-base'\./u,
  );

  await writeFile(
    join(repository, ".claude-plugin/marketplace.json"),
    JSON.stringify({
      plugins: [{ name: "knowledge-base", source: "../outside" }],
    }),
  );
  const invalidSourceHead = commitAll(repository, "invalid plugin source");
  const invalidSourceResult = spawnSync(
    process.execPath,
    [checkerPath, base, invalidSourceHead],
    { cwd: repository, encoding: "utf8" },
  );
  assert.equal(invalidSourceResult.status, 1);
  assert.match(
    invalidSourceResult.stderr,
    /must have a non-empty name and a local '\.\/' source without '\.\.'/u,
  );
});

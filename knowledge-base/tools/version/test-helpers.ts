import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

export interface PluginSpec {
  name: string;
  directory: string;
  version: string;
  description?: string;
}

export const defaultCorePlugin: PluginSpec = {
  name: "knowledge-base",
  directory: "knowledge-base/plugins/knowledge-base",
  version: "2026.8.15-1",
};

export function git(repository: string, arguments_: string[]): string {
  return execFileSync("git", ["-C", repository, ...arguments_], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

export function gitBare(remote: string, arguments_: string[]): string {
  return execFileSync("git", ["--git-dir", remote, ...arguments_], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

export function configureGitUser(
  repository: string,
  name = "Plugin Version Test",
  email = "knowledge-base-version@example.com",
): void {
  git(repository, ["config", "user.name", name]);
  git(repository, ["config", "user.email", email]);
}

export function commitAll(repository: string, message: string): string {
  git(repository, ["add", "-A"]);
  git(repository, ["commit", "-m", message]);
  return git(repository, ["rev-parse", "HEAD"]);
}

export async function writeMarketplace(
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

export async function writePluginManifest(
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

export async function seedPlugins(
  repository: string,
  plugins: readonly PluginSpec[],
): Promise<void> {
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
}

import { execFileSync, spawnSync } from "node:child_process";
import { posix } from "node:path";

export const marketplacePath = ".claude-plugin/marketplace.json";

export interface MarketplacePlugin {
  name: string;
  source: string;
  manifestPath: string;
}

export interface PluginManifestAtRevision extends MarketplacePlugin {
  content: string;
}

export type PushBranchResult =
  | {
      ok: true;
      stdout: string;
      stderr: string;
    }
  | {
      ok: false;
      status: number | null;
      stdout: string;
      stderr: string;
      error: Error | undefined;
    };

export type RemoteBranchShaResult =
  | {
      ok: true;
      sha: string | undefined;
    }
  | {
      ok: false;
      status: number | null;
      stderr: string;
      error: Error | undefined;
    };

export function marketplacePlugins(
  marketplaceContent: string,
): MarketplacePlugin[] {
  const marketplace: unknown = JSON.parse(marketplaceContent);
  if (
    typeof marketplace !== "object" ||
    marketplace === null ||
    !("plugins" in marketplace) ||
    !Array.isArray(marketplace.plugins)
  ) {
    throw new Error("The marketplace must contain a plugins array.");
  }

  const plugins: unknown[] = marketplace.plugins;
  const seenNames = new Set<string>();
  const resolved: MarketplacePlugin[] = [];

  for (const plugin of plugins) {
    if (
      typeof plugin !== "object" ||
      plugin === null ||
      !("name" in plugin) ||
      typeof plugin.name !== "string" ||
      plugin.name.length === 0 ||
      !("source" in plugin) ||
      typeof plugin.source !== "string" ||
      !plugin.source.startsWith("./") ||
      plugin.source.split("/").includes("..")
    ) {
      throw new Error(
        "Each marketplace plugin must have a non-empty name and a local './' source without '..'.",
      );
    }

    if (seenNames.has(plugin.name)) {
      throw new Error(`Duplicate marketplace plugin '${plugin.name}'.`);
    }
    seenNames.add(plugin.name);

    resolved.push({
      name: plugin.name,
      source: plugin.source,
      manifestPath: posix.join(plugin.source, "plugin.json"),
    });
  }

  return resolved;
}

export function readMarketplacePluginsAtRevision(
  repository: string,
  revision: string,
): PluginManifestAtRevision[] {
  const plugins = marketplacePlugins(
    readFileAtRevision(repository, revision, marketplacePath),
  );
  return plugins.map((plugin) => ({
    ...plugin,
    content: readFileAtRevision(repository, revision, plugin.manifestPath),
  }));
}

export function isVersionedContent(
  path: string,
  manifestPath: string,
): boolean {
  const pluginDirectory = posix.dirname(manifestPath);
  return ["knowledge", "references", "skills"].some((directory) =>
    path.startsWith(`${posix.join(pluginDirectory, directory)}/`),
  );
}

function git(repository: string, arguments_: string[]): string {
  return execFileSync("git", ["-C", repository, ...arguments_], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}

export function readFileAtRevision(
  repository: string,
  revision: string,
  path: string,
): string {
  return git(repository, ["show", `${revision}:${path}`]);
}

export function pathExistsAtRevision(
  repository: string,
  revision: string,
  path: string,
): boolean {
  const output = git(repository, [
    "ls-tree",
    "-z",
    "--name-only",
    revision,
    "--",
    path,
  ]);
  return output === `${path}\0`;
}

export function readRevisionSha(repository: string, revision: string): string {
  return git(repository, [
    "rev-parse",
    "--verify",
    `${revision}^{commit}`,
  ]).trim();
}

export function readFirstParentSha(
  repository: string,
  revision: string,
): string | undefined {
  const line = git(repository, [
    "rev-list",
    "--parents",
    "-n",
    "1",
    revision,
  ]).trim();
  const parts = line.split(" ");
  return parts[1];
}

export function listFirstParentCommitsTouching(
  repository: string,
  revision: string,
  paths: readonly string[],
): string[] {
  const output = git(repository, [
    "rev-list",
    "--first-parent",
    revision,
    "--",
    ...paths,
  ]);
  return output
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export function commitFiles(
  repository: string,
  paths: readonly string[],
  message: string,
): string {
  git(repository, ["add", "--", ...paths]);
  git(repository, ["commit", "--only", "-m", message, "--", ...paths]);
  return readRevisionSha(repository, "HEAD");
}

export function pushBranch(
  repository: string,
  remote: string,
  branch: string,
): PushBranchResult {
  const result = spawnSync(
    "git",
    [
      "-C",
      repository,
      "push",
      "--porcelain",
      remote,
      `HEAD:refs/heads/${branch}`,
    ],
    {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    },
  );

  if (result.error === undefined && result.status === 0) {
    return {
      ok: true,
      stdout: result.stdout,
      stderr: result.stderr,
    };
  }

  return {
    ok: false,
    status: result.status,
    stdout: result.stdout,
    stderr: result.stderr,
    error: result.error,
  };
}

export function readRemoteBranchSha(
  repository: string,
  remote: string,
  branch: string,
): RemoteBranchShaResult {
  const ref = `refs/heads/${branch}`;
  const result = spawnSync(
    "git",
    ["-C", repository, "ls-remote", "--heads", remote, ref],
    {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    },
  );

  if (result.error !== undefined || result.status !== 0) {
    return {
      ok: false,
      status: result.status,
      stderr: result.stderr,
      error: result.error,
    };
  }

  for (const line of result.stdout.split("\n")) {
    if (line.length === 0) {
      continue;
    }
    const [sha, remoteRef] = line.split("\t");
    if (remoteRef === ref && sha !== undefined && sha.length > 0) {
      return { ok: true, sha };
    }
  }

  return { ok: true, sha: undefined };
}

export function readMergeBase(
  repository: string,
  targetRevision: string,
  headRevision: string,
): string {
  try {
    const mergeBase = git(repository, [
      "merge-base",
      targetRevision,
      headRevision,
    ]).trim();
    if (mergeBase.length === 0) {
      throw new Error(
        `Cannot resolve a common ancestor (merge base) between '${targetRevision}' and '${headRevision}'. Fetch full Git history and retry.`,
      );
    }
    return mergeBase;
  } catch (error) {
    throw new Error(
      `Cannot resolve a common ancestor (merge base) between '${targetRevision}' and '${headRevision}'. Fetch full Git history and retry.`,
      { cause: error },
    );
  }
}

export function listChangedFiles(
  repository: string,
  fromRevision: string,
  toRevision: string,
): string[] {
  const output = git(repository, [
    "diff",
    "--no-renames",
    "--name-only",
    "-z",
    fromRevision,
    toRevision,
    "--",
  ]);
  return output.split("\0").filter((path) => path.length > 0);
}

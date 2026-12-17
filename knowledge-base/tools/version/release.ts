import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

import {
  commitFiles,
  isVersionedContent,
  listChangedFiles,
  listFirstParentCommitsTouching,
  type MarketplacePlugin,
  marketplacePath,
  marketplacePlugins,
  pathExistsAtRevision,
  pushBranch,
  type PushBranchResult,
  readFileAtRevision,
  readFirstParentSha,
  readMarketplacePluginsAtRevision,
  readRemoteBranchSha,
  readRevisionSha,
} from "./repository.ts";
import {
  nextPluginVersion,
  parsePluginVersion,
  readManifestVersion,
  releaseDateForTimestamp,
  replaceManifestVersion,
} from "./version.ts";

const defaultRemote = "origin";
const defaultRetryDelayMs = 5_000;
const maxPushAttempts = 2;

export interface ReleasePluginVersionsOptions {
  repository: string;
  branch: string;
  remote?: string;
  now?: Date;
  retryDelayMs?: number;
}

export interface ReleasedPluginVersion {
  name: string;
  manifestPath: string;
  previousVersion: string;
  version: string;
}

export type ReleasePluginVersionsResult =
  | {
      status: "noop";
      baseSha: string;
      plugins: [];
    }
  | {
      status: "published";
      baseSha: string;
      commitSha: string;
      plugins: ReleasedPluginVersion[];
      attempts: number;
    }
  | {
      status: "superseded";
      baseSha: string;
      remoteSha: string;
      commitSha: string;
      plugins: ReleasedPluginVersion[];
      attempts: number;
    };

interface PluginBaseline {
  commit: string;
  manifestPath: string;
}

interface PlannedPluginRelease {
  name: string;
  manifestPath: string;
  previousVersion: string;
  version: string;
  updatedManifestContent: string;
}

function readPluginAtHistoricalCommit(
  repository: string,
  commit: string,
  pluginName: string,
): { manifestPath: string; version: string } | undefined {
  if (!pathExistsAtRevision(repository, commit, marketplacePath)) {
    return undefined;
  }

  const marketplaceContent = readFileAtRevision(
    repository,
    commit,
    marketplacePath,
  );
  let plugins: MarketplacePlugin[];
  try {
    plugins = marketplacePlugins(marketplaceContent);
  } catch {
    return undefined;
  }

  const plugin = plugins.find((entry) => entry.name === pluginName);
  if (
    plugin === undefined ||
    !pathExistsAtRevision(repository, commit, plugin.manifestPath)
  ) {
    return undefined;
  }

  const manifestContent = readFileAtRevision(
    repository,
    commit,
    plugin.manifestPath,
  );
  try {
    const version = readManifestVersion(
      manifestContent,
      `${plugin.manifestPath} at ${commit}`,
    );
    return { manifestPath: plugin.manifestPath, version };
  } catch {
    return undefined;
  }
}

function findVersionBaseline(
  repository: string,
  baseSha: string,
  pluginName: string,
  headManifestPath: string,
  targetVersion: string,
): PluginBaseline {
  let baseline: PluginBaseline = {
    commit: baseSha,
    manifestPath: headManifestPath,
  };
  let cursor = baseSha;
  let trackedManifestPath = headManifestPath;

  while (true) {
    const touchingCommits = listFirstParentCommitsTouching(repository, cursor, [
      marketplacePath,
      trackedManifestPath,
    ]);
    let relocated = false;

    for (const commit of touchingCommits) {
      const state = readPluginAtHistoricalCommit(
        repository,
        commit,
        pluginName,
      );
      if (state === undefined || state.version !== targetVersion) {
        return baseline;
      }

      baseline = { commit, manifestPath: state.manifestPath };

      const parent = readFirstParentSha(repository, commit);
      if (parent === undefined) {
        return baseline;
      }

      const parentState = readPluginAtHistoricalCommit(
        repository,
        parent,
        pluginName,
      );
      if (parentState === undefined || parentState.version !== targetVersion) {
        return baseline;
      }

      if (parentState.manifestPath !== trackedManifestPath) {
        baseline = { commit: parent, manifestPath: parentState.manifestPath };
        trackedManifestPath = parentState.manifestPath;
        cursor = parent;
        relocated = true;
        break;
      }
    }

    if (!relocated) {
      return baseline;
    }
  }
}

function planPluginReleases(
  repository: string,
  baseSha: string,
  releaseDate: string,
): PlannedPluginRelease[] {
  const headPlugins = readMarketplacePluginsAtRevision(repository, baseSha);
  const changedFilesByBaseline = new Map<string, string[]>();
  const planned: PlannedPluginRelease[] = [];

  for (const headPlugin of headPlugins) {
    const currentVersion = readManifestVersion(
      headPlugin.content,
      `${headPlugin.manifestPath} at ${baseSha}`,
    );

    let needsBump = parsePluginVersion(currentVersion) === undefined;
    if (!needsBump) {
      const baseline = findVersionBaseline(
        repository,
        baseSha,
        headPlugin.name,
        headPlugin.manifestPath,
        currentVersion,
      );
      if (baseline.commit !== baseSha) {
        let changedFiles = changedFilesByBaseline.get(baseline.commit);
        if (changedFiles === undefined) {
          changedFiles = listChangedFiles(repository, baseline.commit, baseSha);
          changedFilesByBaseline.set(baseline.commit, changedFiles);
        }
        needsBump = changedFiles.some(
          (path) =>
            isVersionedContent(path, baseline.manifestPath) ||
            isVersionedContent(path, headPlugin.manifestPath),
        );
      }
    }

    if (!needsBump) {
      continue;
    }

    const nextVersion = nextPluginVersion(currentVersion, releaseDate);
    const updatedManifestContent = replaceManifestVersion(
      headPlugin.content,
      headPlugin.manifestPath,
      nextVersion,
    );
    planned.push({
      name: headPlugin.name,
      manifestPath: headPlugin.manifestPath,
      previousVersion: currentVersion,
      version: nextVersion,
      updatedManifestContent,
    });
  }

  return planned;
}

function formatCommitMessage(
  plugins: readonly ReleasedPluginVersion[],
): string {
  const summary = plugins
    .map((plugin) => `${plugin.name} ${plugin.version}`)
    .join(", ");
  return `chore(plugins): bump ${summary} [skip ci]`;
}

function formatPushFailure(
  remote: string,
  branch: string,
  attempt: number,
  pushResult: Extract<PushBranchResult, { ok: false }>,
  remoteCheckError?: string,
): string {
  const exitDetail =
    pushResult.signal !== null
      ? `signal ${pushResult.signal}`
      : `exit status ${String(pushResult.status)}`;
  const details: string[] = [
    `git push to '${remote}' branch '${branch}' failed on attempt ${attempt} (${exitDetail}).`,
  ];
  if (pushResult.error !== undefined) {
    details.push(`spawn error: ${pushResult.error.message}`);
  }
  const stdout = pushResult.stdout.trim();
  if (stdout.length > 0) {
    details.push(`stdout:\n${stdout}`);
  }
  const stderr = pushResult.stderr.trim();
  if (stderr.length > 0) {
    details.push(`stderr:\n${stderr}`);
  }
  if (remoteCheckError !== undefined) {
    details.push(`remote reconciliation check failed: ${remoteCheckError}`);
  }
  return details.join("\n");
}

export async function releasePluginVersions({
  repository,
  branch,
  remote = defaultRemote,
  now = new Date(),
  retryDelayMs = defaultRetryDelayMs,
}: ReleasePluginVersionsOptions): Promise<ReleasePluginVersionsResult> {
  const baseSha = readRevisionSha(repository, "HEAD");
  const releaseDate = releaseDateForTimestamp(now);
  const planned = planPluginReleases(repository, baseSha, releaseDate);

  if (planned.length === 0) {
    return { status: "noop", baseSha, plugins: [] };
  }

  for (const item of planned) {
    await writeFile(
      resolve(repository, item.manifestPath),
      item.updatedManifestContent,
    );
  }

  const releasedPlugins: ReleasedPluginVersion[] = planned.map((item) => ({
    name: item.name,
    manifestPath: item.manifestPath,
    previousVersion: item.previousVersion,
    version: item.version,
  }));

  const commitSha = commitFiles(
    repository,
    planned.map((item) => item.manifestPath),
    formatCommitMessage(releasedPlugins),
  );

  for (let attempt = 1; attempt <= maxPushAttempts; attempt += 1) {
    const pushResult = pushBranch(repository, remote, branch);
    if (pushResult.ok) {
      return {
        status: "published",
        baseSha,
        commitSha,
        plugins: releasedPlugins,
        attempts: attempt,
      };
    }

    const remoteCheck = readRemoteBranchSha(repository, remote, branch);
    let remoteCheckError: string | undefined;

    if (remoteCheck.ok) {
      if (remoteCheck.sha === commitSha) {
        return {
          status: "published",
          baseSha,
          commitSha,
          plugins: releasedPlugins,
          attempts: attempt,
        };
      }
      if (remoteCheck.sha !== undefined && remoteCheck.sha !== baseSha) {
        return {
          status: "superseded",
          baseSha,
          remoteSha: remoteCheck.sha,
          commitSha,
          plugins: releasedPlugins,
          attempts: attempt,
        };
      }
    } else {
      const remoteExitDetail =
        remoteCheck.signal !== null
          ? `signal ${remoteCheck.signal}`
          : `exit status ${String(remoteCheck.status)}`;
      remoteCheckError =
        remoteCheck.error?.message ??
        (remoteCheck.stderr.trim() || remoteExitDetail);
    }

    if (attempt < maxPushAttempts) {
      if (retryDelayMs > 0) {
        await delay(retryDelayMs);
      }
      continue;
    }

    throw new Error(
      formatPushFailure(remote, branch, attempt, pushResult, remoteCheckError),
    );
  }

  throw new Error("Exhausted plugin release push attempts.");
}

async function run(arguments_: string[]): Promise<number> {
  if (arguments_.length < 1 || arguments_.length > 2) {
    process.stderr.write("Usage: node release.ts <branch> [remote]\n");
    return 2;
  }

  const [branch, remote] = arguments_;
  if (branch === undefined) {
    return 2;
  }

  try {
    const result = await releasePluginVersions({
      repository: process.cwd(),
      branch,
      ...(remote === undefined ? {} : { remote }),
    });

    switch (result.status) {
      case "noop":
        process.stdout.write(
          `No marketplace plugins have unreleased versioned changes at ${result.baseSha}.\n`,
        );
        return 0;
      case "published": {
        const summary = result.plugins
          .map(
            (plugin) =>
              `${plugin.name} ${plugin.previousVersion} -> ${plugin.version}`,
          )
          .join(", ");
        process.stdout.write(
          `Published plugin versions (${summary}) at ${result.commitSha} on attempt ${result.attempts}.\n`,
        );
        return 0;
      }
      case "superseded":
        process.stdout.write(
          `Push superseded: remote '${branch}' advanced from ${result.baseSha} to ${result.remoteSha}; a newer push run owns release publication.\n`,
        );
        return 0;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Plugin version release failed: ${message}\n`);
    return 1;
  }
}

const invokedPath = process.argv[1];

if (
  invokedPath !== undefined &&
  resolve(invokedPath) === resolve(fileURLToPath(import.meta.url))
) {
  process.exitCode = await run(process.argv.slice(2));
}

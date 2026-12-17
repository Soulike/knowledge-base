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

type HistoricalPluginState =
  | {
      status: "present";
      manifestPath: string;
      version: string;
    }
  | {
      status: "absent";
    }
  | {
      status: "invalid";
      reason: string;
    };

function readPluginAtHistoricalCommit(
  repository: string,
  commit: string,
  pluginName: string,
): HistoricalPluginState {
  if (!pathExistsAtRevision(repository, commit, marketplacePath)) {
    return { status: "absent" };
  }

  const marketplaceContent = readFileAtRevision(
    repository,
    commit,
    marketplacePath,
  );
  let plugins: MarketplacePlugin[];
  try {
    plugins = marketplacePlugins(marketplaceContent);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      status: "invalid",
      reason: `${marketplacePath} at ${commit}: ${message}`,
    };
  }

  const plugin = plugins.find((entry) => entry.name === pluginName);
  if (plugin === undefined) {
    return { status: "absent" };
  }

  if (!pathExistsAtRevision(repository, commit, plugin.manifestPath)) {
    return {
      status: "invalid",
      reason: `missing manifest '${plugin.manifestPath}' at ${commit}`,
    };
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
    return { status: "present", manifestPath: plugin.manifestPath, version };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { status: "invalid", reason: message };
  }
}

type BaselineStep =
  | { action: "stop" }
  | { action: "advance"; baseline: PluginBaseline }
  | { action: "restart"; baseline: PluginBaseline };

function recoverBaselineAcrossInvalidCommits(
  repository: string,
  invalidCommit: string,
  reason: string,
  pluginName: string,
  targetVersion: string,
): PluginBaseline {
  let probe: string | undefined = readFirstParentSha(repository, invalidCommit);

  while (probe !== undefined) {
    const state = readPluginAtHistoricalCommit(repository, probe, pluginName);
    switch (state.status) {
      case "invalid":
        probe = readFirstParentSha(repository, probe);
        break;
      case "present":
        if (state.version === targetVersion) {
          return { commit: probe, manifestPath: state.manifestPath };
        }
        probe = undefined;
        break;
      case "absent":
        probe = undefined;
        break;
    }
  }

  throw new Error(
    `Cannot establish a valid release baseline for plugin '${pluginName}' at version '${targetVersion}': historical commit ${invalidCommit} has invalid state (${reason}).`,
  );
}

function resolveHistoricalStep(
  repository: string,
  commit: string,
  pluginName: string,
  targetVersion: string,
  trackedManifestPath: string,
): BaselineStep {
  const state = readPluginAtHistoricalCommit(repository, commit, pluginName);
  switch (state.status) {
    case "absent":
      return { action: "stop" };
    case "invalid":
      return {
        action: "restart",
        baseline: recoverBaselineAcrossInvalidCommits(
          repository,
          commit,
          state.reason,
          pluginName,
          targetVersion,
        ),
      };
    case "present": {
      if (state.version !== targetVersion) {
        return { action: "stop" };
      }
      const baseline = { commit, manifestPath: state.manifestPath };
      return state.manifestPath !== trackedManifestPath
        ? { action: "restart", baseline }
        : { action: "advance", baseline };
    }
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
    let restart = false;

    for (const commit of touchingCommits) {
      const commitStep = resolveHistoricalStep(
        repository,
        commit,
        pluginName,
        targetVersion,
        trackedManifestPath,
      );
      if (commitStep.action === "stop") {
        return baseline;
      }
      baseline = commitStep.baseline;
      if (commitStep.action === "restart") {
        trackedManifestPath = commitStep.baseline.manifestPath;
        cursor = commitStep.baseline.commit;
        restart = true;
        break;
      }

      const parent = readFirstParentSha(repository, commit);
      if (parent === undefined) {
        return baseline;
      }

      const parentStep = resolveHistoricalStep(
        repository,
        parent,
        pluginName,
        targetVersion,
        trackedManifestPath,
      );
      if (parentStep.action === "stop") {
        return baseline;
      }
      if (parentStep.action === "restart") {
        baseline = parentStep.baseline;
        trackedManifestPath = parentStep.baseline.manifestPath;
        cursor = parentStep.baseline.commit;
        restart = true;
        break;
      }
    }

    if (!restart) {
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

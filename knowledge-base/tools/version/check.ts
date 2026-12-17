import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  type PluginManifestAtRevision,
  readMarketplacePluginsAtRevision,
  readMergeBase,
} from "./repository.ts";
import { initialPluginVersion, readManifestVersion } from "./version.ts";

export interface CheckPluginVersionOptions {
  repository: string;
  targetRevision: string;
  headRevision: string;
}

export interface PluginVersionCheckResult {
  name: string;
  status: "unchanged" | "new";
  version: string;
}

export interface CheckPluginVersionResult {
  plugins: PluginVersionCheckResult[];
}

function checkSinglePlugin({
  headPlugin,
  comparisonPlugin,
  targetPlugin,
  comparisonBase,
  targetRevision,
  headRevision,
}: {
  headPlugin: PluginManifestAtRevision;
  comparisonPlugin: PluginManifestAtRevision | undefined;
  targetPlugin: PluginManifestAtRevision | undefined;
  comparisonBase: string;
  targetRevision: string;
  headRevision: string;
}): PluginVersionCheckResult {
  const headVersion = readManifestVersion(
    headPlugin.content,
    `${headPlugin.manifestPath} at ${headRevision}`,
  );

  if (comparisonPlugin === undefined) {
    if (targetPlugin !== undefined) {
      const targetVersion = readManifestVersion(
        targetPlugin.content,
        `${targetPlugin.manifestPath} at ${targetRevision}`,
      );
      throw new Error(
        `Plugin '${headPlugin.name}' already exists on target revision '${targetRevision}' (version '${targetVersion}') but not at merge base '${comparisonBase}'. Rebase onto the target branch to resolve the collision.`,
      );
    }

    if (headVersion !== initialPluginVersion) {
      throw new Error(
        `New plugin '${headPlugin.name}' must declare placeholder version '${initialPluginVersion}' in pull requests, but found '${headVersion}'. Post-merge automation assigns its initial calendar version on main.`,
      );
    }
    return { name: headPlugin.name, status: "new", version: headVersion };
  }

  const comparisonVersion = readManifestVersion(
    comparisonPlugin.content,
    `${comparisonPlugin.manifestPath} at ${comparisonBase}`,
  );

  if (headVersion !== comparisonVersion) {
    throw new Error(
      `Pull requests must not modify existing plugin '${headPlugin.name}' version (expected '${comparisonVersion}' from merge base, found '${headVersion}'). Post-merge automation manages plugin versions on main.`,
    );
  }

  return { name: headPlugin.name, status: "unchanged", version: headVersion };
}

export function checkPluginVersion({
  repository,
  targetRevision,
  headRevision,
}: CheckPluginVersionOptions): CheckPluginVersionResult {
  const comparisonBase = readMergeBase(
    repository,
    targetRevision,
    headRevision,
  );
  const comparisonPlugins = new Map(
    readMarketplacePluginsAtRevision(repository, comparisonBase).map(
      (plugin) => [plugin.name, plugin],
    ),
  );
  const targetPlugins = new Map(
    readMarketplacePluginsAtRevision(repository, targetRevision).map(
      (plugin) => [plugin.name, plugin],
    ),
  );
  const headPlugins = readMarketplacePluginsAtRevision(
    repository,
    headRevision,
  );

  const results: PluginVersionCheckResult[] = [];
  const errors: string[] = [];

  for (const headPlugin of headPlugins) {
    try {
      results.push(
        checkSinglePlugin({
          headPlugin,
          comparisonPlugin: comparisonPlugins.get(headPlugin.name),
          targetPlugin: targetPlugins.get(headPlugin.name),
          comparisonBase,
          targetRevision,
          headRevision,
        }),
      );
    } catch (error) {
      errors.push(error instanceof Error ? error.message : String(error));
    }
  }

  if (errors.length > 0) {
    throw new Error(errors.join("\n"));
  }

  return { plugins: results };
}

function formatPluginStatus(plugin: PluginVersionCheckResult): string {
  switch (plugin.status) {
    case "new":
      return `New plugin '${plugin.name}' declares placeholder version ${plugin.version}.`;
    case "unchanged":
      return `Plugin '${plugin.name}' version remains ${plugin.version}.`;
  }
}

function run(arguments_: string[]): number {
  if (arguments_.length !== 2) {
    process.stderr.write(
      "Usage: node check.ts <target-revision> <head-revision>\n",
    );
    return 2;
  }

  const [targetRevision, headRevision] = arguments_;

  if (targetRevision === undefined || headRevision === undefined) {
    return 2;
  }

  try {
    const result = checkPluginVersion({
      repository: process.cwd(),
      targetRevision,
      headRevision,
    });
    for (const plugin of result.plugins) {
      process.stdout.write(`${formatPluginStatus(plugin)}\n`);
    }
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Plugin version check failed: ${message}\n`);
    return 1;
  }
}

const invokedPath = process.argv[1];

if (
  invokedPath !== undefined &&
  resolve(invokedPath) === resolve(fileURLToPath(import.meta.url))
) {
  process.exitCode = run(process.argv.slice(2));
}

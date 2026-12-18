import { readFile } from "node:fs/promises";
import {
  basename,
  dirname,
  isAbsolute,
  join,
  posix,
  relative,
  resolve,
  sep,
  win32,
} from "node:path";

export interface MarketplacePluginEntry {
  name: string;
  sourcePath: string;
  pluginDirectory: string;
  knowledgeDirectory: string;
}

export type ParsedMarketplaceOrDirectoryArgs =
  | { mode: "directory"; directory: string; flagEnabled: boolean }
  | { mode: "marketplace"; marketplaceFile: string; flagEnabled: boolean }
  | { mode: "invalid" };

function normalizeMarketplaceSource(source: string): string {
  if (
    !source.startsWith("./") ||
    source.includes("\\") ||
    source.split("/").includes("..")
  ) {
    throw new Error(
      `Marketplace plugin source '${source}' must be a package-relative path starting with './' without '..'.`,
    );
  }

  const normalized = posix.normalize(source);
  if (
    normalized === ".." ||
    normalized.startsWith("../") ||
    posix.isAbsolute(normalized) ||
    win32.isAbsolute(normalized) ||
    win32.parse(normalized).root !== ""
  ) {
    throw new Error(
      `Marketplace plugin source '${source}' must be a package-relative path starting with './' without '..'.`,
    );
  }

  return normalized;
}

export async function readMarketplacePlugins(
  marketplaceFile: string,
): Promise<MarketplacePluginEntry[]> {
  const resolvedMarketplaceFile = resolve(marketplaceFile);
  const content = await readFile(resolvedMarketplaceFile, "utf8");
  const marketplace: unknown = JSON.parse(content);

  if (
    typeof marketplace !== "object" ||
    marketplace === null ||
    !("plugins" in marketplace) ||
    !Array.isArray(marketplace.plugins) ||
    marketplace.plugins.length === 0
  ) {
    throw new Error("The marketplace must contain a non-empty plugins array.");
  }

  const marketplaceParent = dirname(resolvedMarketplaceFile);
  const marketplaceRoot =
    basename(marketplaceParent) === ".claude-plugin"
      ? dirname(marketplaceParent)
      : marketplaceParent;
  const seenNames = new Set<string>();
  const entries: MarketplacePluginEntry[] = [];

  for (const plugin of marketplace.plugins) {
    if (
      typeof plugin !== "object" ||
      plugin === null ||
      !("name" in plugin) ||
      typeof plugin.name !== "string" ||
      plugin.name.trim() === "" ||
      !("source" in plugin) ||
      typeof plugin.source !== "string" ||
      plugin.source.trim() === ""
    ) {
      throw new Error(
        "Each marketplace plugin entry must include non-empty string 'name' and 'source' fields.",
      );
    }

    if (seenNames.has(plugin.name)) {
      throw new Error(`Duplicate marketplace plugin name '${plugin.name}'.`);
    }
    seenNames.add(plugin.name);

    const sourcePath = normalizeMarketplaceSource(plugin.source);
    const pluginDirectory = resolve(marketplaceRoot, sourcePath);
    const relativePluginDirectory = relative(marketplaceRoot, pluginDirectory);
    if (
      relativePluginDirectory === ".." ||
      relativePluginDirectory.startsWith(`..${sep}`) ||
      isAbsolute(relativePluginDirectory)
    ) {
      throw new Error(
        `Marketplace plugin source '${plugin.source}' must resolve inside the marketplace root.`,
      );
    }

    entries.push({
      name: plugin.name,
      sourcePath,
      pluginDirectory,
      knowledgeDirectory: join(pluginDirectory, "knowledge"),
    });
  }

  return entries;
}

export function parseMarketplaceOrDirectoryArgs(
  args: readonly string[],
  booleanFlag: string,
): ParsedMarketplaceOrDirectoryArgs {
  let directory: string | undefined;
  let marketplaceFile: string | undefined;
  let flagEnabled = false;

  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === undefined) {
      continue;
    }

    if (argument === booleanFlag) {
      flagEnabled = true;
    } else if (argument === "--marketplace") {
      const value = args[index + 1];
      if (
        marketplaceFile !== undefined ||
        value === undefined ||
        value === "" ||
        value.startsWith("--")
      ) {
        return { mode: "invalid" };
      }
      marketplaceFile = value;
      index += 1;
    } else if (argument.startsWith("--marketplace=")) {
      const value = argument.slice("--marketplace=".length);
      if (marketplaceFile !== undefined || value === "") {
        return { mode: "invalid" };
      }
      marketplaceFile = value;
    } else if (argument.startsWith("-")) {
      return { mode: "invalid" };
    } else if (directory === undefined) {
      directory = argument;
    } else {
      return { mode: "invalid" };
    }
  }

  if (marketplaceFile !== undefined && directory === undefined) {
    return { mode: "marketplace", marketplaceFile, flagEnabled };
  }

  if (directory !== undefined && marketplaceFile === undefined) {
    return { mode: "directory", directory, flagEnabled };
  }

  return { mode: "invalid" };
}

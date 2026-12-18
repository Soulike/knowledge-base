import { readdir, readFile, stat } from "node:fs/promises";
import { basename, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

import {
  KnowledgeCatalogValidationError,
  validateKnowledgeCatalog,
} from "@knowledge-base/knowledge-catalog-validation";
import {
  parseMarketplaceOrDirectoryArgs,
  readMarketplacePlugins,
  type MarketplacePluginEntry,
} from "./marketplace.ts";
import {
  checkKnowledgeReachability,
  type KnowledgeReachabilityResult,
} from "./reachability.ts";
import { validateKnowledgeDocument } from "./validate.ts";
import { checkPluginWorkflowDirectories } from "./workflow-directory.ts";

export { readMarketplacePlugins, type MarketplacePluginEntry };

export interface KnowledgeFormatDiagnostic {
  filePath: string;
  message: string;
}

export interface KnowledgeFormatCheckResult {
  checkedFileCount: number;
  diagnostics: KnowledgeFormatDiagnostic[];
  reachability: KnowledgeReachabilityResult;
}

export interface KnowledgeFormatCheckOptions {
  enforceReachability?: boolean;
}

export interface MarketplacePluginCheckResult {
  plugin: MarketplacePluginEntry;
  result: KnowledgeFormatCheckResult;
}

export interface MarketplaceKnowledgeFormatCheckResult {
  plugins: MarketplacePluginCheckResult[];
  totalCheckedFileCount: number;
  hasDiagnostics: boolean;
}

const usageMessage =
  "Usage: node check.ts <knowledge-directory> [--enforce-reachability]\n" +
  "       node check.ts --marketplace <marketplace-file> [--enforce-reachability]\n";

async function findMarkdownFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries.sort((left, right) =>
    left.name.localeCompare(right.name),
  )) {
    const entryPath = join(directory, entry.name);

    if (entry.isDirectory()) {
      files.push(...(await findMarkdownFiles(entryPath)));
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      files.push(entryPath);
    }
  }

  return files;
}

function toPortablePath(filePath: string): string {
  return filePath.split(sep).join("/");
}

function errorCode(error: unknown): string | undefined {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
  ) {
    return error.code;
  }

  return undefined;
}

function formatSummaryLine(result: KnowledgeFormatCheckResult): string {
  const reachableCount = result.reachability.reachableKnowledgeFilePaths.length;
  const unreachableCount =
    result.reachability.unreachableKnowledgeFilePaths.length;
  const leafCount = reachableCount + unreachableCount;
  const entrypointLabel =
    result.reachability.entrypointCount === 1
      ? "installed Skill entrypoint"
      : "installed Skill entrypoints";
  const unreachableVerb = unreachableCount === 1 ? "is" : "are";

  return (
    `Checked ${result.checkedFileCount} knowledge Markdown files. ` +
    `${reachableCount} of ${leafCount} Knowledge leaves are reachable from ` +
    `${result.reachability.entrypointCount} ${entrypointLabel}; ` +
    `${unreachableCount} ${unreachableVerb} not yet reachable.`
  );
}

export async function checkKnowledgeDirectory(
  directory: string,
  options: KnowledgeFormatCheckOptions = {},
): Promise<KnowledgeFormatCheckResult> {
  const knowledgeDirectory = resolve(directory);
  const markdownFiles = await findMarkdownFiles(knowledgeDirectory);
  const diagnostics: KnowledgeFormatDiagnostic[] = [];
  const relativeMarkdownFiles = markdownFiles.map((filePath) =>
    toPortablePath(relative(knowledgeDirectory, filePath)),
  );
  let catalogMarkdown: string | undefined;

  for (const [index, filePath] of markdownFiles.entries()) {
    const markdown = await readFile(filePath, "utf8");
    const relativeFilePath = relativeMarkdownFiles[index];

    if (relativeFilePath === undefined) {
      continue;
    }

    const displayPath = toPortablePath(
      join(basename(knowledgeDirectory), relativeFilePath),
    );

    if (relativeFilePath === "index.md") {
      catalogMarkdown = markdown;
    }

    if (
      relativeFilePath !== "index.md" &&
      relativeFilePath.endsWith("/index.md")
    ) {
      diagnostics.push({
        filePath: displayPath,
        message:
          "Nested Knowledge catalogs are not allowed; list leaf documents directly in 'knowledge/index.md'.",
      });
    }

    for (const message of validateKnowledgeDocument(markdown)) {
      diagnostics.push({ filePath: displayPath, message });
    }
  }

  const catalogDisplayPath = toPortablePath(
    join(basename(knowledgeDirectory), "index.md"),
  );

  const leafFilePaths = relativeMarkdownFiles.filter(
    (filePath) => filePath !== "index.md" && !filePath.endsWith("/index.md"),
  );

  if (catalogMarkdown === undefined) {
    diagnostics.push({
      filePath: catalogDisplayPath,
      message: "The Knowledge catalog is required.",
    });
  } else {
    try {
      validateKnowledgeCatalog(catalogMarkdown, leafFilePaths);
    } catch (error) {
      if (!(error instanceof KnowledgeCatalogValidationError)) {
        throw error;
      }
      for (const message of error.diagnostics) {
        diagnostics.push({ filePath: catalogDisplayPath, message });
      }
    }
  }

  const pluginDirectory = resolve(knowledgeDirectory, "..");
  const reachability = await checkKnowledgeReachability(
    pluginDirectory,
    leafFilePaths.map((filePath) => `knowledge/${filePath}`),
  );
  diagnostics.push(...reachability.diagnostics);

  const workflowDirectories =
    await checkPluginWorkflowDirectories(pluginDirectory);
  diagnostics.push(...workflowDirectories.diagnostics);

  if (options.enforceReachability === true) {
    for (const filePath of reachability.unreachableKnowledgeFilePaths) {
      diagnostics.push({
        filePath,
        message:
          "Knowledge leaf is not reachable from an installed Skill entrypoint through package-local Markdown links.",
      });
    }
  }

  return {
    checkedFileCount: markdownFiles.length,
    diagnostics,
    reachability,
  };
}

function emptyKnowledgeCheckResult(
  diagnostics: KnowledgeFormatDiagnostic[] = [],
): KnowledgeFormatCheckResult {
  return {
    checkedFileCount: 0,
    diagnostics,
    reachability: {
      diagnostics: [],
      entrypointCount: 0,
      reachableKnowledgeFilePaths: [],
      unreachableKnowledgeFilePaths: [],
    },
  };
}

async function probeDirectory(
  directoryPath: string,
  displayLabel: string,
): Promise<
  | { status: "directory" }
  | { status: "missing" }
  | { status: "error"; message: string }
> {
  try {
    const stats = await stat(directoryPath);
    if (!stats.isDirectory()) {
      return {
        status: "error",
        message: `${displayLabel} directory is not a directory.`,
      };
    }
    return { status: "directory" };
  } catch (error) {
    const code = errorCode(error);
    if (code === "ENOENT") {
      return { status: "missing" };
    }
    if (code === "ENOTDIR") {
      return {
        status: "error",
        message: `${displayLabel} directory is not a directory.`,
      };
    }
    throw error;
  }
}

export async function checkMarketplaceKnowledge(
  marketplaceFile: string,
  options: KnowledgeFormatCheckOptions = {},
): Promise<MarketplaceKnowledgeFormatCheckResult> {
  const plugins = await readMarketplacePlugins(marketplaceFile);
  const results: MarketplacePluginCheckResult[] = [];
  let totalCheckedFileCount = 0;
  let hasDiagnostics = false;

  for (const plugin of plugins) {
    const knowledgeProbe = await probeDirectory(
      plugin.knowledgeDirectory,
      "Knowledge",
    );

    let result: KnowledgeFormatCheckResult;
    if (knowledgeProbe.status === "error") {
      result = emptyKnowledgeCheckResult([
        {
          filePath: "knowledge",
          message: knowledgeProbe.message,
        },
      ]);
    } else if (knowledgeProbe.status === "directory") {
      result = await checkKnowledgeDirectory(
        plugin.knowledgeDirectory,
        options,
      );
    } else {
      const skillsDirectory = join(plugin.pluginDirectory, "skills");
      const skillsProbe = await probeDirectory(skillsDirectory, "Skills");

      if (skillsProbe.status === "error") {
        result = emptyKnowledgeCheckResult([
          {
            filePath: "skills",
            message: skillsProbe.message,
          },
        ]);
      } else if (skillsProbe.status === "missing") {
        result = emptyKnowledgeCheckResult([
          {
            filePath: "skills",
            message: "Skills directory does not exist.",
          },
        ]);
      } else {
        const reachability = await checkKnowledgeReachability(
          plugin.pluginDirectory,
          [],
        );
        const workflowDirectories = await checkPluginWorkflowDirectories(
          plugin.pluginDirectory,
        );
        const diagnostics = [
          ...reachability.diagnostics,
          ...workflowDirectories.diagnostics,
        ];
        if (reachability.entrypointCount === 0) {
          diagnostics.push({
            filePath: "skills",
            message:
              "Skills directory must contain at least one Skill entrypoint.",
          });
        }
        result = {
          checkedFileCount: 0,
          diagnostics,
          reachability,
        };
      }
    }

    totalCheckedFileCount += result.checkedFileCount;
    if (result.diagnostics.length > 0) {
      hasDiagnostics = true;
    }
    results.push({ plugin, result });
  }

  return {
    plugins: results,
    totalCheckedFileCount,
    hasDiagnostics,
  };
}

export async function runKnowledgeFormatCheck(
  directory: string,
  options: KnowledgeFormatCheckOptions = {},
): Promise<number> {
  try {
    const result = await checkKnowledgeDirectory(directory, options);

    if (result.diagnostics.length > 0) {
      for (const diagnostic of result.diagnostics) {
        process.stderr.write(`${diagnostic.filePath}: ${diagnostic.message}\n`);
      }

      return 1;
    }

    process.stdout.write(`${formatSummaryLine(result)}\n`);
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Knowledge format check failed: ${message}\n`);
    return 1;
  }
}

export async function runMarketplaceKnowledgeFormatCheck(
  marketplaceFile: string,
  options: KnowledgeFormatCheckOptions = {},
): Promise<number> {
  try {
    const marketplaceResult = await checkMarketplaceKnowledge(
      marketplaceFile,
      options,
    );

    if (marketplaceResult.hasDiagnostics) {
      for (const { plugin, result } of marketplaceResult.plugins) {
        for (const diagnostic of result.diagnostics) {
          const prefixedPath =
            plugin.sourcePath === "."
              ? diagnostic.filePath
              : `${plugin.sourcePath}/${diagnostic.filePath}`;
          process.stderr.write(
            `[${plugin.name}] ${prefixedPath}: ${diagnostic.message}\n`,
          );
        }
      }

      return 1;
    }

    for (const { plugin, result } of marketplaceResult.plugins) {
      process.stdout.write(`[${plugin.name}] ${formatSummaryLine(result)}\n`);
    }

    const pluginLabel =
      marketplaceResult.plugins.length === 1
        ? "marketplace plugin"
        : "marketplace plugins";
    process.stdout.write(
      `Checked ${marketplaceResult.plugins.length} ${pluginLabel} (${marketplaceResult.totalCheckedFileCount} knowledge Markdown files total).\n`,
    );
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Knowledge format check failed: ${message}\n`);
    return 1;
  }
}

const invokedPath = process.argv[1];

if (
  invokedPath !== undefined &&
  resolve(invokedPath) === resolve(fileURLToPath(import.meta.url))
) {
  const parsed = parseMarketplaceOrDirectoryArgs(
    process.argv.slice(2),
    "--enforce-reachability",
  );

  if (parsed.mode === "invalid") {
    process.stderr.write(usageMessage);
    process.exitCode = 2;
  } else if (parsed.mode === "marketplace") {
    process.exitCode = await runMarketplaceKnowledgeFormatCheck(
      parsed.marketplaceFile,
      {
        enforceReachability: parsed.flagEnabled,
      },
    );
  } else {
    process.exitCode = await runKnowledgeFormatCheck(parsed.directory, {
      enforceReachability: parsed.flagEnabled,
    });
  }
}

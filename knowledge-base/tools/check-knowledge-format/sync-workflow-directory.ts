import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  parseMarketplaceOrDirectoryArgs,
  readMarketplacePlugins,
} from "./marketplace.ts";
import {
  checkPluginWorkflowDirectories,
  syncPluginWorkflowDirectories,
} from "./workflow-directory.ts";

const usageMessage =
  "Usage: node sync-workflow-directory.ts <plugin-directory> [--check]\n" +
  "       node sync-workflow-directory.ts --marketplace <marketplace-file> [--check]\n";

async function runDirectory(
  directory: string,
  checkOnly: boolean,
): Promise<number> {
  if (checkOnly) {
    const result = await checkPluginWorkflowDirectories(directory);
    if (result.diagnostics.length > 0) {
      for (const diagnostic of result.diagnostics) {
        process.stderr.write(`${diagnostic.filePath}: ${diagnostic.message}\n`);
      }
      return 1;
    }
    process.stdout.write(
      `Checked ${result.directoryCount} workflow directory file(s).\n`,
    );
    return 0;
  }

  const result = await syncPluginWorkflowDirectories(directory);
  if (result.diagnostics.length > 0) {
    for (const diagnostic of result.diagnostics) {
      process.stderr.write(`${diagnostic.filePath}: ${diagnostic.message}\n`);
    }
    return 1;
  }
  process.stdout.write(
    `Synced workflow directories: ${result.updatedFilePaths.length} updated, ${result.unchangedFilePaths.length} unchanged.\n`,
  );
  return 0;
}

async function runMarketplace(
  marketplaceFile: string,
  checkOnly: boolean,
): Promise<number> {
  const plugins = await readMarketplacePlugins(marketplaceFile);
  let hasDiagnostics = false;
  let totalUpdated = 0;
  let totalUnchanged = 0;
  let totalChecked = 0;

  for (const plugin of plugins) {
    const prefixPath = (filePath: string): string =>
      plugin.sourcePath === "." ? filePath : `${plugin.sourcePath}/${filePath}`;

    if (checkOnly) {
      const result = await checkPluginWorkflowDirectories(
        plugin.pluginDirectory,
      );
      totalChecked += result.directoryCount;
      for (const diagnostic of result.diagnostics) {
        hasDiagnostics = true;
        process.stderr.write(
          `[${plugin.name}] ${prefixPath(diagnostic.filePath)}: ${diagnostic.message}\n`,
        );
      }
      continue;
    }

    const result = await syncPluginWorkflowDirectories(plugin.pluginDirectory);
    totalUpdated += result.updatedFilePaths.length;
    totalUnchanged += result.unchangedFilePaths.length;
    for (const diagnostic of result.diagnostics) {
      hasDiagnostics = true;
      process.stderr.write(
        `[${plugin.name}] ${prefixPath(diagnostic.filePath)}: ${diagnostic.message}\n`,
      );
    }
  }

  if (hasDiagnostics) {
    return 1;
  }

  if (checkOnly) {
    process.stdout.write(
      `Checked ${totalChecked} workflow directory file(s) across ${plugins.length} marketplace plugin(s).\n`,
    );
  } else {
    process.stdout.write(
      `Synced workflow directories across ${plugins.length} marketplace plugin(s): ${totalUpdated} updated, ${totalUnchanged} unchanged.\n`,
    );
  }
  return 0;
}

const invokedPath = process.argv[1];

if (
  invokedPath !== undefined &&
  resolve(invokedPath) === resolve(fileURLToPath(import.meta.url))
) {
  const parsed = parseMarketplaceOrDirectoryArgs(
    process.argv.slice(2),
    "--check",
  );

  if (parsed.mode === "invalid") {
    process.stderr.write(usageMessage);
    process.exitCode = 2;
  } else {
    try {
      process.exitCode =
        parsed.mode === "marketplace"
          ? await runMarketplace(parsed.marketplaceFile, parsed.flagEnabled)
          : await runDirectory(parsed.directory, parsed.flagEnabled);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      process.stderr.write(`Workflow directory sync failed: ${message}\n`);
      process.exitCode = 1;
    }
  }
}

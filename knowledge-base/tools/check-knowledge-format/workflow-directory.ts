import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";

import { fromMarkdown } from "mdast-util-from-markdown";
import { frontmatterFromMarkdown } from "mdast-util-frontmatter";
import type { Nodes } from "mdast";
import { frontmatter } from "micromark-extension-frontmatter";
import { parse as parseYaml } from "yaml";

export interface SkillFrontmatter {
  name: string;
  description: string;
}

export type SkillFrontmatterResult =
  { ok: true; frontmatter: SkillFrontmatter } | { ok: false; message: string };

export interface WorkflowDirectoryDiagnostic {
  filePath: string;
  message: string;
}

export interface WorkflowDirectoryCheckResult {
  directoryCount: number;
  diagnostics: WorkflowDirectoryDiagnostic[];
}

export interface WorkflowDirectorySyncResult {
  updatedFilePaths: string[];
  unchangedFilePaths: string[];
  diagnostics: WorkflowDirectoryDiagnostic[];
}

interface DiscoveredSkillEntrypoint {
  directoryName: string;
  entrypointPath: string;
  relativeEntrypointPath: string;
  workflowDirectoryPath: string;
  relativeWorkflowDirectoryPath: string;
}

const workflowDirectoryFileName = "workflow-directory.md";
const workflowPrefix = "workflow-";

function compareText(left: string, right: string): number {
  if (left < right) {
    return -1;
  }
  if (left > right) {
    return 1;
  }
  return 0;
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readNonEmptyStringField(
  mapping: Record<string, unknown>,
  fieldName: string,
): string | undefined {
  if (!Object.hasOwn(mapping, fieldName)) {
    return undefined;
  }

  const rawValue = mapping[fieldName];
  if (typeof rawValue !== "string") {
    return undefined;
  }

  const trimmed = rawValue.trim();
  return trimmed === "" ? undefined : trimmed;
}

export function parseSkillFrontmatter(
  markdown: string,
): SkillFrontmatterResult {
  const document = fromMarkdown(markdown, {
    extensions: [frontmatter(["yaml"])],
    mdastExtensions: [frontmatterFromMarkdown(["yaml"])],
  });
  const firstNode = document.children[0];

  if (firstNode?.type !== "yaml") {
    return {
      ok: false,
      message: "Skill entrypoint must start with YAML frontmatter.",
    };
  }

  let parsed: unknown;
  try {
    parsed = parseYaml(firstNode.value);
  } catch (error: unknown) {
    const detail = error instanceof Error ? error.message : String(error);
    return {
      ok: false,
      message: `Skill YAML frontmatter is invalid: ${detail}`,
    };
  }

  if (!isRecord(parsed)) {
    return {
      ok: false,
      message: "Skill YAML frontmatter must be a key-value mapping.",
    };
  }

  const name = readNonEmptyStringField(parsed, "name");
  if (name === undefined || name.includes("\n") || name.includes("\r")) {
    return {
      ok: false,
      message:
        "Skill YAML frontmatter must define a non-empty single-line string 'name'.",
    };
  }

  const description = readNonEmptyStringField(parsed, "description");
  if (description === undefined) {
    return {
      ok: false,
      message:
        "Skill YAML frontmatter must define a non-empty string 'description'.",
    };
  }

  return {
    ok: true,
    frontmatter: { name, description },
  };
}

function visitNodes(node: Nodes, visit: (node: Nodes) => void): void {
  visit(node);
  if ("children" in node) {
    for (const child of node.children) {
      visitNodes(child, visit);
    }
  }
}

function extractLinkUrls(markdown: string): string[] {
  const document = fromMarkdown(markdown, {
    extensions: [frontmatter(["yaml"])],
    mdastExtensions: [frontmatterFromMarkdown(["yaml"])],
  });
  const definitions = new Map<string, string>();
  const urls: string[] = [];

  visitNodes(document, (node) => {
    if (node.type === "definition" && !definitions.has(node.identifier)) {
      definitions.set(node.identifier, node.url);
    }
  });
  visitNodes(document, (node) => {
    if (node.type === "link") {
      urls.push(node.url);
    } else if (node.type === "linkReference") {
      const targetUrl = definitions.get(node.identifier);
      if (targetUrl !== undefined) {
        urls.push(targetUrl);
      }
    }
  });

  return urls;
}

function resolveLocalLinkPath(
  sourceFilePath: string,
  url: string,
): string | undefined {
  const pathPart = url.split(/[?#]/, 1)[0];
  if (
    pathPart === undefined ||
    pathPart === "" ||
    pathPart.startsWith("//") ||
    /^[a-z][a-z\d+.-]*:/iu.test(pathPart)
  ) {
    return undefined;
  }

  let decodedPath: string;
  try {
    decodedPath = decodeURIComponent(pathPart);
  } catch {
    return undefined;
  }

  if (isAbsolute(decodedPath) || decodedPath.includes("\\")) {
    return undefined;
  }

  return resolve(dirname(sourceFilePath), decodedPath);
}

async function fileExists(filePath: string): Promise<boolean> {
  try {
    const fileStats = await stat(filePath);
    return fileStats.isFile();
  } catch (error: unknown) {
    const code = errorCode(error);
    if (code === "ENOENT" || code === "ENOTDIR") {
      return false;
    }
    throw error;
  }
}

async function discoverSkillEntrypoints(
  pluginDirectory: string,
): Promise<DiscoveredSkillEntrypoint[]> {
  const resolvedPluginDirectory = resolve(pluginDirectory);
  const skillsDirectory = join(resolvedPluginDirectory, "skills");
  let entries;

  try {
    entries = await readdir(skillsDirectory, { withFileTypes: true });
  } catch (error: unknown) {
    const code = errorCode(error);
    if (code === "ENOENT" || code === "ENOTDIR") {
      return [];
    }
    throw error;
  }

  const discovered: DiscoveredSkillEntrypoint[] = [];
  for (const entry of entries.sort((left, right) =>
    compareText(left.name, right.name),
  )) {
    if (!entry.isDirectory()) {
      continue;
    }

    const entrypointPath = join(skillsDirectory, entry.name, "SKILL.md");
    if (!(await fileExists(entrypointPath))) {
      continue;
    }

    const workflowDirectoryPath = join(
      skillsDirectory,
      entry.name,
      "references",
      workflowDirectoryFileName,
    );

    discovered.push({
      directoryName: entry.name,
      entrypointPath,
      relativeEntrypointPath: toPortablePath(
        relative(resolvedPluginDirectory, entrypointPath),
      ),
      workflowDirectoryPath,
      relativeWorkflowDirectoryPath: toPortablePath(
        relative(resolvedPluginDirectory, workflowDirectoryPath),
      ),
    });
  }

  return discovered;
}

async function ownsWorkflowDirectory(
  entrypoint: DiscoveredSkillEntrypoint,
  markdown: string,
): Promise<boolean> {
  if (await fileExists(entrypoint.workflowDirectoryPath)) {
    return true;
  }

  const expectedTarget = resolve(entrypoint.workflowDirectoryPath);
  return extractLinkUrls(markdown).some(
    (url) =>
      resolveLocalLinkPath(entrypoint.entrypointPath, url) === expectedTarget,
  );
}

function normalizeInlineDescription(description: string): string {
  return description
    .split(/\s+/u)
    .filter((segment) => segment.length > 0)
    .join(" ");
}

function renderWorkflowDirectory(
  workflows: readonly SkillFrontmatter[],
): string {
  const headerLines = [
    "# Workflow directory",
    "",
    "Evaluate every Workflow below from observable work, requested outcomes, current",
    "material, and task stage—at task start, after interruption or compaction, and",
    "whenever the task enters a new stage.",
    "",
    "## Selection and activation rules",
    "",
    "- **Cumulative evaluation:** Evaluate every entry below independently; select",
    "  every Workflow whose boundary matches the current work or newly entered stage.",
    "- **Native-first activation with direct-read fallback:** When a matching",
    "  Workflow is available through the client's native Skill mechanism, invoke it",
    "  natively. When it is omitted from the client's initial Skill list or its",
    "  description was truncated, read its linked `SKILL.md` directly and follow its",
    "  instructions.",
    "- **Valid no-match:** If no Workflow matches the current task or stage,",
    "  continue under applicable Handbooks and active-project instructions without",
    "  forcing an unrelated Workflow.",
    "",
    "## Packaged Workflows",
    "",
  ];

  const sortedWorkflows = [...workflows].sort((left, right) =>
    compareText(left.name, right.name),
  );
  const bodyLines =
    sortedWorkflows.length === 0
      ? ["No Workflow Skills are currently packaged in this plugin."]
      : sortedWorkflows.map((workflow) => {
          const description = normalizeInlineDescription(workflow.description);
          return `- **[\`${workflow.name}\`](../../${workflow.name}/SKILL.md):** ${description}`;
        });

  return `${[...headerLines, ...bodyLines].join("\n")}\n`;
}

async function analyzePluginWorkflowDirectories(
  pluginDirectory: string,
): Promise<{
  owners: DiscoveredSkillEntrypoint[];
  workflows: SkillFrontmatter[];
  diagnostics: WorkflowDirectoryDiagnostic[];
}> {
  const entrypoints = await discoverSkillEntrypoints(pluginDirectory);
  const owners: DiscoveredSkillEntrypoint[] = [];
  const loadedEntrypoints: Array<{
    entrypoint: DiscoveredSkillEntrypoint;
    markdown: string;
  }> = [];

  for (const entrypoint of entrypoints) {
    const markdown = await readFile(entrypoint.entrypointPath, "utf8");
    loadedEntrypoints.push({ entrypoint, markdown });
    if (await ownsWorkflowDirectory(entrypoint, markdown)) {
      owners.push(entrypoint);
    }
  }

  if (owners.length === 0) {
    return { diagnostics: [], owners: [], workflows: [] };
  }

  const ownerDirectories = new Set(owners.map((owner) => owner.directoryName));
  const diagnostics: WorkflowDirectoryDiagnostic[] = [];
  const workflows: SkillFrontmatter[] = [];

  for (const { entrypoint, markdown } of loadedEntrypoints) {
    if (ownerDirectories.has(entrypoint.directoryName)) {
      continue;
    }

    const parsed = parseSkillFrontmatter(markdown);
    const isWorkflowDirectory =
      entrypoint.directoryName.startsWith(workflowPrefix);

    if (!parsed.ok) {
      if (isWorkflowDirectory) {
        diagnostics.push({
          filePath: entrypoint.relativeEntrypointPath,
          message: parsed.message,
        });
      }
      continue;
    }

    const isWorkflowFrontmatter =
      parsed.frontmatter.name.startsWith(workflowPrefix);
    if (!isWorkflowDirectory && !isWorkflowFrontmatter) {
      continue;
    }

    if (parsed.frontmatter.name !== entrypoint.directoryName) {
      diagnostics.push({
        filePath: entrypoint.relativeEntrypointPath,
        message: `Skill frontmatter name '${parsed.frontmatter.name}' must match its directory name '${entrypoint.directoryName}'.`,
      });
      continue;
    }

    workflows.push(parsed.frontmatter);
  }

  workflows.sort((left, right) => compareText(left.name, right.name));
  diagnostics.sort(
    (left, right) =>
      compareText(left.filePath, right.filePath) ||
      compareText(left.message, right.message),
  );

  return { diagnostics, owners, workflows };
}

export async function checkPluginWorkflowDirectories(
  pluginDirectory: string,
): Promise<WorkflowDirectoryCheckResult> {
  const { diagnostics, owners, workflows } =
    await analyzePluginWorkflowDirectories(pluginDirectory);

  if (owners.length === 0 || diagnostics.length > 0) {
    return {
      diagnostics,
      directoryCount: owners.length,
    };
  }

  const expectedMarkdown = renderWorkflowDirectory(workflows);
  const checkDiagnostics: WorkflowDirectoryDiagnostic[] = [];

  for (const owner of owners) {
    let actualMarkdown: string | undefined;
    try {
      actualMarkdown = await readFile(owner.workflowDirectoryPath, "utf8");
    } catch (error: unknown) {
      const code = errorCode(error);
      if (code === "ENOENT") {
        checkDiagnostics.push({
          filePath: owner.relativeWorkflowDirectoryPath,
          message:
            "Workflow directory is missing; run 'pnpm workflow-directory:sync' to generate it from packaged Workflow Skill frontmatter.",
        });
        continue;
      }
      throw error;
    }

    if (actualMarkdown !== expectedMarkdown) {
      checkDiagnostics.push({
        filePath: owner.relativeWorkflowDirectoryPath,
        message:
          "Workflow directory is out of sync with packaged Workflow Skill frontmatter; run 'pnpm workflow-directory:sync'.",
      });
    }
  }

  return {
    diagnostics: checkDiagnostics,
    directoryCount: owners.length,
  };
}

export async function syncPluginWorkflowDirectories(
  pluginDirectory: string,
): Promise<WorkflowDirectorySyncResult> {
  const { diagnostics, owners, workflows } =
    await analyzePluginWorkflowDirectories(pluginDirectory);

  if (owners.length === 0 || diagnostics.length > 0) {
    return {
      diagnostics,
      unchangedFilePaths: [],
      updatedFilePaths: [],
    };
  }

  const expectedMarkdown = renderWorkflowDirectory(workflows);
  const updatedFilePaths: string[] = [];
  const unchangedFilePaths: string[] = [];

  for (const owner of owners) {
    let existingMarkdown: string | undefined;
    try {
      existingMarkdown = await readFile(owner.workflowDirectoryPath, "utf8");
    } catch (error: unknown) {
      if (errorCode(error) !== "ENOENT") {
        throw error;
      }
    }

    if (existingMarkdown === expectedMarkdown) {
      unchangedFilePaths.push(owner.relativeWorkflowDirectoryPath);
      continue;
    }

    await mkdir(dirname(owner.workflowDirectoryPath), { recursive: true });
    await writeFile(owner.workflowDirectoryPath, expectedMarkdown, "utf8");
    updatedFilePaths.push(owner.relativeWorkflowDirectoryPath);
  }

  return {
    diagnostics: [],
    unchangedFilePaths,
    updatedFilePaths,
  };
}

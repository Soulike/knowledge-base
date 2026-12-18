import { constants } from "node:fs";
import {
  lstat,
  mkdir,
  open,
  readdir,
  readFile,
  realpath,
  stat,
} from "node:fs/promises";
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
  referencesDirectoryPath: string;
  relativeReferencesDirectoryPath: string;
  workflowDirectoryPath: string;
  relativeWorkflowDirectoryPath: string;
}

type ContainedPathResult =
  | { status: "ok"; realPath: string }
  | { status: "missing" }
  | { status: "error"; message: string };

type TargetInspection =
  | { status: "missing" }
  | { status: "file"; content: string }
  | { status: "error"; message: string };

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

function isOutsidePackage(relativePath: string): boolean {
  return (
    relativePath === ".." ||
    relativePath.startsWith("../") ||
    isAbsolute(relativePath)
  );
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

function readRawStringField(
  mapping: Record<string, unknown>,
  fieldName: string,
): string | undefined {
  if (!Object.hasOwn(mapping, fieldName)) {
    return undefined;
  }

  const rawValue = mapping[fieldName];
  return typeof rawValue === "string" ? rawValue : undefined;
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

  const rawName = readRawStringField(parsed, "name");
  if (
    rawName === undefined ||
    rawName === "" ||
    rawName.trim() !== rawName ||
    rawName.includes("\n") ||
    rawName.includes("\r")
  ) {
    return {
      ok: false,
      message:
        "Skill YAML frontmatter must define a non-empty single-line string 'name' without leading or trailing whitespace.",
    };
  }

  const rawDescription = readRawStringField(parsed, "description");
  const description = rawDescription?.trim();
  if (description === undefined || description === "") {
    return {
      ok: false,
      message:
        "Skill YAML frontmatter must define a non-empty string 'description'.",
    };
  }

  return {
    ok: true,
    frontmatter: { name: rawName, description },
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

async function resolveContainedPath(
  realPluginDirectory: string,
  targetPath: string,
  label: string,
): Promise<ContainedPathResult> {
  let realTargetPath: string;
  try {
    realTargetPath = await realpath(targetPath);
  } catch (error: unknown) {
    const code = errorCode(error);
    if (code === "ENOENT") {
      return { status: "missing" };
    }
    if (code === "ENOTDIR") {
      return {
        status: "error",
        message: `${label} has a non-directory path component.`,
      };
    }
    if (code === "ELOOP") {
      return {
        status: "error",
        message: `${label} resolves through a symbolic-link loop.`,
      };
    }
    throw error;
  }

  const relativeToPlugin = toPortablePath(
    relative(realPluginDirectory, realTargetPath),
  );
  if (isOutsidePackage(relativeToPlugin)) {
    return {
      status: "error",
      message: `${label} resolves outside the plugin package.`,
    };
  }

  return { status: "ok", realPath: realTargetPath };
}

async function resolvePluginRoot(pluginDirectory: string): Promise<string> {
  const resolvedPluginDirectory = resolve(pluginDirectory);
  const pluginStats = await stat(resolvedPluginDirectory);
  if (!pluginStats.isDirectory()) {
    throw new Error(`Plugin path '${pluginDirectory}' is not a directory.`);
  }
  return realpath(resolvedPluginDirectory);
}

async function inspectWorkflowDirectoryTarget(
  realPluginDirectory: string,
  owner: DiscoveredSkillEntrypoint,
): Promise<TargetInspection> {
  const referencesContainment = await resolveContainedPath(
    realPluginDirectory,
    owner.referencesDirectoryPath,
    "Skill references directory",
  );
  if (referencesContainment.status === "error") {
    return referencesContainment;
  }
  if (referencesContainment.status === "ok") {
    const refStats = await stat(referencesContainment.realPath);
    if (!refStats.isDirectory()) {
      return {
        status: "error",
        message: "Skill references path is not a directory.",
      };
    }
  } else {
    const skillDirContainment = await resolveContainedPath(
      realPluginDirectory,
      dirname(owner.entrypointPath),
      "Skill directory",
    );
    if (skillDirContainment.status !== "ok") {
      return {
        status: "error",
        message:
          skillDirContainment.status === "error"
            ? skillDirContainment.message
            : "Skill directory does not exist.",
      };
    }
    return { status: "missing" };
  }

  let linkStats;
  try {
    linkStats = await lstat(owner.workflowDirectoryPath);
  } catch (error: unknown) {
    const code = errorCode(error);
    if (code === "ENOENT") {
      return { status: "missing" };
    }
    if (code === "ENOTDIR") {
      return {
        status: "error",
        message: "Skill references path is not a directory.",
      };
    }
    if (code === "ELOOP") {
      return {
        status: "error",
        message:
          "Workflow directory path resolves through a symbolic-link loop.",
      };
    }
    throw error;
  }

  if (linkStats.isSymbolicLink()) {
    return {
      status: "error",
      message:
        "Workflow directory must be a regular file, not a symbolic link.",
    };
  }
  if (!linkStats.isFile()) {
    return {
      status: "error",
      message: "Workflow directory path is not a regular file.",
    };
  }

  const targetContainment = await resolveContainedPath(
    realPluginDirectory,
    owner.workflowDirectoryPath,
    "Workflow directory",
  );
  if (targetContainment.status !== "ok") {
    return {
      status: "error",
      message:
        targetContainment.status === "error"
          ? targetContainment.message
          : "Workflow directory cannot be read.",
    };
  }

  const content = await readFile(targetContainment.realPath, "utf8");
  return { status: "file", content };
}

async function discoverSkillEntrypoints(
  pluginDirectory: string,
  realPluginDirectory: string,
): Promise<{
  entrypoints: DiscoveredSkillEntrypoint[];
  diagnostics: WorkflowDirectoryDiagnostic[];
}> {
  const resolvedPluginDirectory = resolve(pluginDirectory);
  const skillsDirectory = join(resolvedPluginDirectory, "skills");
  const skillsContainment = await resolveContainedPath(
    realPluginDirectory,
    skillsDirectory,
    "Skills directory",
  );

  if (skillsContainment.status === "missing") {
    return { diagnostics: [], entrypoints: [] };
  }
  if (skillsContainment.status === "error") {
    return {
      diagnostics: [{ filePath: "skills", message: skillsContainment.message }],
      entrypoints: [],
    };
  }

  const skillsStats = await stat(skillsContainment.realPath);
  if (!skillsStats.isDirectory()) {
    return {
      diagnostics: [
        { filePath: "skills", message: "Skills directory is not a directory." },
      ],
      entrypoints: [],
    };
  }

  const entries = await readdir(skillsContainment.realPath, {
    withFileTypes: true,
  });
  const diagnostics: WorkflowDirectoryDiagnostic[] = [];
  const discovered: DiscoveredSkillEntrypoint[] = [];

  for (const entry of entries.sort((left, right) =>
    compareText(left.name, right.name),
  )) {
    const skillDirPath = join(skillsDirectory, entry.name);
    let isSkillDir = entry.isDirectory();
    if (entry.isSymbolicLink()) {
      const dirContainment = await resolveContainedPath(
        realPluginDirectory,
        skillDirPath,
        `Skill directory 'skills/${entry.name}'`,
      );
      if (dirContainment.status === "error") {
        diagnostics.push({
          filePath: `skills/${entry.name}`,
          message: dirContainment.message,
        });
        continue;
      }
      if (dirContainment.status === "missing") {
        continue;
      }
      isSkillDir = (await stat(dirContainment.realPath)).isDirectory();
    }

    if (!isSkillDir) {
      continue;
    }

    const entrypointPath = join(skillDirPath, "SKILL.md");
    const relativeEntrypointPath = toPortablePath(
      relative(resolvedPluginDirectory, entrypointPath),
    );
    const entrypointContainment = await resolveContainedPath(
      realPluginDirectory,
      entrypointPath,
      `Installed Skill entrypoint '${relativeEntrypointPath}'`,
    );
    if (entrypointContainment.status === "missing") {
      continue;
    }
    if (entrypointContainment.status === "error") {
      diagnostics.push({
        filePath: relativeEntrypointPath,
        message: entrypointContainment.message,
      });
      continue;
    }

    const entrypointStats = await stat(entrypointContainment.realPath);
    if (!entrypointStats.isFile()) {
      diagnostics.push({
        filePath: relativeEntrypointPath,
        message: "Installed Skill entrypoint is not a regular file.",
      });
      continue;
    }

    const referencesDirectoryPath = join(skillDirPath, "references");
    const workflowDirectoryPath = join(
      referencesDirectoryPath,
      workflowDirectoryFileName,
    );

    discovered.push({
      directoryName: entry.name,
      entrypointPath: entrypointContainment.realPath,
      relativeEntrypointPath,
      referencesDirectoryPath,
      relativeReferencesDirectoryPath: toPortablePath(
        relative(resolvedPluginDirectory, referencesDirectoryPath),
      ),
      workflowDirectoryPath,
      relativeWorkflowDirectoryPath: toPortablePath(
        relative(resolvedPluginDirectory, workflowDirectoryPath),
      ),
    });
  }

  return { diagnostics, entrypoints: discovered };
}

async function ownsWorkflowDirectory(
  entrypoint: DiscoveredSkillEntrypoint,
  markdown: string,
): Promise<boolean> {
  try {
    await lstat(entrypoint.workflowDirectoryPath);
    return true;
  } catch (error: unknown) {
    const code = errorCode(error);
    if (code !== "ENOENT" && code !== "ENOTDIR") {
      return true;
    }
  }

  const expectedTarget = resolve(entrypoint.workflowDirectoryPath);
  const lexicalEntrypointPath = join(
    dirname(entrypoint.referencesDirectoryPath),
    "SKILL.md",
  );
  return extractLinkUrls(markdown).some(
    (url) =>
      resolveLocalLinkPath(lexicalEntrypointPath, url) === expectedTarget,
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
    "  natively. When it is omitted or truncated from the client's initial Skill list",
    "  (unavailable through the native Skill mechanism), read its linked `SKILL.md`",
    "  directly and follow its instructions.",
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
  realPluginDirectory: string,
): Promise<{
  owners: DiscoveredSkillEntrypoint[];
  workflows: SkillFrontmatter[];
  diagnostics: WorkflowDirectoryDiagnostic[];
}> {
  const { diagnostics: discoveryDiagnostics, entrypoints } =
    await discoverSkillEntrypoints(pluginDirectory, realPluginDirectory);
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
    return { diagnostics: discoveryDiagnostics, owners: [], workflows: [] };
  }

  const ownerDirectories = new Set(owners.map((owner) => owner.directoryName));
  const diagnostics: WorkflowDirectoryDiagnostic[] = [...discoveryDiagnostics];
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
  const realPluginDirectory = await resolvePluginRoot(pluginDirectory);
  const { diagnostics, owners, workflows } =
    await analyzePluginWorkflowDirectories(
      pluginDirectory,
      realPluginDirectory,
    );

  if (owners.length === 0 || diagnostics.length > 0) {
    return {
      diagnostics,
      directoryCount: owners.length,
    };
  }

  const expectedMarkdown = renderWorkflowDirectory(workflows);
  const checkDiagnostics: WorkflowDirectoryDiagnostic[] = [];

  for (const owner of owners) {
    const target = await inspectWorkflowDirectoryTarget(
      realPluginDirectory,
      owner,
    );

    if (target.status === "error") {
      checkDiagnostics.push({
        filePath: owner.relativeWorkflowDirectoryPath,
        message: target.message,
      });
      continue;
    }

    if (target.status === "missing") {
      checkDiagnostics.push({
        filePath: owner.relativeWorkflowDirectoryPath,
        message:
          "Workflow directory is missing; run 'pnpm workflow-directory:sync' to generate it from packaged Workflow Skill frontmatter.",
      });
      continue;
    }

    if (target.content !== expectedMarkdown) {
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

async function writeRegularFileNoFollow(
  filePath: string,
  content: string,
): Promise<void> {
  const handle = await open(
    filePath,
    constants.O_WRONLY |
      constants.O_CREAT |
      constants.O_TRUNC |
      constants.O_NOFOLLOW,
    0o644,
  );
  try {
    await handle.writeFile(content, "utf8");
  } finally {
    await handle.close();
  }
}

export async function syncPluginWorkflowDirectories(
  pluginDirectory: string,
): Promise<WorkflowDirectorySyncResult> {
  const realPluginDirectory = await resolvePluginRoot(pluginDirectory);
  const { diagnostics, owners, workflows } =
    await analyzePluginWorkflowDirectories(
      pluginDirectory,
      realPluginDirectory,
    );

  if (owners.length === 0 || diagnostics.length > 0) {
    return {
      diagnostics,
      unchangedFilePaths: [],
      updatedFilePaths: [],
    };
  }

  const expectedMarkdown = renderWorkflowDirectory(workflows);
  const inspectedOwners: Array<{
    owner: DiscoveredSkillEntrypoint;
    target: TargetInspection;
  }> = [];
  const targetDiagnostics: WorkflowDirectoryDiagnostic[] = [];

  for (const owner of owners) {
    const target = await inspectWorkflowDirectoryTarget(
      realPluginDirectory,
      owner,
    );
    if (target.status === "error") {
      targetDiagnostics.push({
        filePath: owner.relativeWorkflowDirectoryPath,
        message: target.message,
      });
    }
    inspectedOwners.push({ owner, target });
  }

  if (targetDiagnostics.length > 0) {
    return {
      diagnostics: targetDiagnostics,
      unchangedFilePaths: [],
      updatedFilePaths: [],
    };
  }

  const updatedFilePaths: string[] = [];
  const unchangedFilePaths: string[] = [];

  for (const { owner, target } of inspectedOwners) {
    if (target.status === "file" && target.content === expectedMarkdown) {
      unchangedFilePaths.push(owner.relativeWorkflowDirectoryPath);
      continue;
    }

    await mkdir(owner.referencesDirectoryPath, { recursive: true });
    const postMkdirContainment = await resolveContainedPath(
      realPluginDirectory,
      owner.referencesDirectoryPath,
      "Skill references directory",
    );
    if (postMkdirContainment.status !== "ok") {
      return {
        diagnostics: [
          {
            filePath: owner.relativeWorkflowDirectoryPath,
            message:
              postMkdirContainment.status === "error"
                ? postMkdirContainment.message
                : "Skill references directory could not be resolved.",
          },
        ],
        unchangedFilePaths,
        updatedFilePaths,
      };
    }

    const writeTargetPath = join(
      postMkdirContainment.realPath,
      workflowDirectoryFileName,
    );
    await writeRegularFileNoFollow(writeTargetPath, expectedMarkdown);
    updatedFilePaths.push(owner.relativeWorkflowDirectoryPath);
  }

  return {
    diagnostics: [],
    unchangedFilePaths,
    updatedFilePaths,
  };
}

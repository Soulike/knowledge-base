/**
 * Static boundary gate for committed gh-aw compiled workflows (`*.lock.yml`).
 * This suite parses generated YAML and source Markdown only; it does not
 * execute GitHub Actions, AWF, MCP Gateway, or gh-aw runtime scripts.
 *
 * Admit a check here only when `gh-aw compile --validate` cannot catch the
 * violation and reviewing generated `.lock.yml` diffs could easily miss it:
 *   1. Security, permission, credential-isolation, or local-only boundaries.
 *   2. Non-obvious compiler transformations (threat-detection gating,
 *      `conclusion.needs` wiring, `--exclude-env`, disabled daily credit caps).
 *   3. Cross-file wiring across prompts, compiled jobs/mounts, and local CLIs.
 *
 * Do not add checks that restate single-file `.md` frontmatter literals, match
 * static prompt/tool prose or headings, retest gh-aw internal defaults or step
 * mechanics, or claim to prove hosted runtime behavior.
 */

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { fromMarkdown } from "mdast-util-from-markdown";
import { parse } from "yaml";

import type { Nodes } from "mdast";

import {
  CONTENT_VERIFICATION_BATCH_ENV,
  CONTENT_VERIFICATION_SCOPE_ENV,
  contentVerificationScopes,
  getContentVerificationBatchPolicy,
  getContentVerificationPublicationMetadata,
} from "../content-verification/scope.ts";
import { DOCUMENT_QUALITY_SELECTION_ENV } from "../document-quality/selection.ts";

type JsonObject = Record<string, unknown>;

type CompiledWorkflow = {
  activation: JsonObject;
  agent: JsonObject;
  agentSteps: unknown[];
  jobs: JsonObject;
  on: JsonObject;
  source: string;
};

type WorkflowBoundaryContract = {
  allowedClassifications: readonly string[];
  artifactDirectoryEnv: string;
  forbiddenPromptPaths: readonly string[];
  gateCliPath: string;
  gateJobName: string;
  gateStepName: string;
  manifestArtifactName: string;
  manifestEnv: string;
  manifestSandboxPath: string;
  prepareCliPath: string;
  prepareStepName: string;
  publishCliPath: string;
  publishJobName: string;
  publishStepName: string;
  runtimeIsolation: "external-research" | "local-only";
};

const WORKFLOWS_DIRECTORY = new URL("../../workflows/", import.meta.url);

const ALLOWED_SAFE_OUTPUT_TOOLS = [
  "add-finding",
  "delete-finding",
  "noop",
  "report_incomplete",
  "report_missing_data",
  "report_missing_tool",
  "update-finding",
] as const;

const contentVerificationContract: WorkflowBoundaryContract = {
  allowedClassifications: [
    "modification-required",
    "verification-inconclusive",
  ],
  artifactDirectoryEnv: "CONTENT_VERIFICATION_ARTIFACT_DIRECTORY",
  forbiddenPromptPaths: [
    "$RUNNER_TEMP/gh-aw/content-verification-targets.json",
    "/document-quality-targets.json",
  ],
  gateCliPath: ".github/scripts/content-verification/gate-cli.ts",
  gateJobName: "content_verification_gate",
  gateStepName: "Enforce content verification findings",
  manifestArtifactName: "content-verification-target-manifest",
  manifestEnv: "CONTENT_VERIFICATION_TARGET_MANIFEST",
  manifestSandboxPath: "/content-verification-targets.json",
  prepareCliPath: ".github/scripts/content-verification/prepare-cli.ts",
  prepareStepName: "Generate content verification target manifest",
  publishCliPath: ".github/scripts/content-verification/publish-cli.ts",
  publishJobName: "content_verification_publish",
  publishStepName: "Publish content verification findings",
  runtimeIsolation: "external-research",
};

const documentQualityContract: WorkflowBoundaryContract = {
  allowedClassifications: ["modification-required"],
  artifactDirectoryEnv: "DOCUMENT_QUALITY_ARTIFACT_DIRECTORY",
  forbiddenPromptPaths: [
    "$RUNNER_TEMP/gh-aw/document-quality-targets.json",
    "/content-verification-targets.json",
  ],
  gateCliPath: ".github/scripts/document-quality/gate-cli.ts",
  gateJobName: "document_quality_gate",
  gateStepName: "Enforce document quality findings",
  manifestArtifactName: "document-quality-target-manifest",
  manifestEnv: "DOCUMENT_QUALITY_TARGET_MANIFEST",
  manifestSandboxPath: "/document-quality-targets.json",
  prepareCliPath: ".github/scripts/document-quality/prepare-cli.ts",
  prepareStepName: "Generate document quality target manifest",
  publishCliPath: ".github/scripts/document-quality/publish-cli.ts",
  publishJobName: "document_quality_publish",
  publishStepName: "Publish document quality findings",
  runtimeIsolation: "local-only",
};

const workflowContracts: Readonly<Record<string, WorkflowBoundaryContract>> = {
  "verify-document-quality": documentQualityContract,
  "verify-evergreen-knowledge": contentVerificationContract,
  "verify-maintained-agent-content": contentVerificationContract,
  "verify-time-sensitive-knowledge": contentVerificationContract,
};

function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function record(value: unknown, description: string): JsonObject {
  if (!isJsonObject(value)) {
    assert.fail(`${description} must be an object`);
  }
  return value;
}

function nestedRecord(
  root: JsonObject,
  keys: readonly string[],
  description: string,
): JsonObject {
  let current: unknown = root;
  for (const key of keys) {
    current = record(current, description)[key];
  }
  return record(current, description);
}

function list(value: unknown, description: string): unknown[] {
  if (!Array.isArray(value)) {
    assert.fail(`${description} must be an array`);
  }
  return value;
}

function text(value: unknown, description: string): string {
  if (typeof value !== "string") {
    assert.fail(`${description} must be a string`);
  }
  return value;
}

function discoveredCompiledWorkflows(): string[] {
  return readdirSync(WORKFLOWS_DIRECTORY)
    .filter((entry) => entry.endsWith(".lock.yml"))
    .map((entry) => entry.slice(0, -".lock.yml".length))
    .sort();
}

function loadCompiledWorkflow(file: string): CompiledWorkflow {
  const source = readFileSync(
    new URL(`${file}.lock.yml`, WORKFLOWS_DIRECTORY),
    "utf8",
  );
  const workflow = record(parse(source), file);
  const jobs = record(workflow.jobs, `${file} jobs`);
  const activation = record(jobs.activation, `${file} activation job`);
  const agent = record(jobs.agent, `${file} agent job`);

  return {
    activation,
    agent,
    agentSteps: list(agent.steps, `${file} agent steps`),
    jobs,
    on: record(workflow.on, `${file} triggers`),
    source,
  };
}

function inlineCodeValues(markdown: string): string[] {
  const values: string[] = [];

  function visit(node: Nodes): void {
    if (node.type === "inlineCode") {
      values.push(node.value);
    }
    if ("children" in node) {
      for (const child of node.children) {
        visit(child);
      }
    }
  }

  visit(fromMarkdown(markdown));
  return values;
}

function stepIndices(steps: unknown[], name: string): number[] {
  const indices: number[] = [];
  for (const [index, candidate] of steps.entries()) {
    if (record(candidate, "workflow step").name === name) {
      indices.push(index);
    }
  }
  return indices;
}

function stepIndex(steps: unknown[], name: string): number {
  const index = stepIndices(steps, name)[0];
  if (index === undefined) {
    assert.fail(`Expected generated step '${name}'.`);
  }
  return index;
}

function stepByName(steps: unknown[], name: string): JsonObject {
  return record(steps[stepIndex(steps, name)], `workflow step '${name}'`);
}

function metadata(source: string, key: string): JsonObject {
  const prefix = `# ${key}: `;
  const line = source
    .split("\n")
    .find((candidate) => candidate.startsWith(prefix));
  if (line === undefined) {
    assert.fail(`Expected generated ${key} metadata.`);
  }
  return record(JSON.parse(line.slice(prefix.length)), key);
}

function parseMcpGatewayConfig(gatewayRun: string): JsonObject {
  const lines = gatewayRun.split("\n");
  const headerPattern = /cat <<\s+(GH_AW_MCP_CONFIG_[A-Za-z0-9_]+)/u;
  const startIndex = lines.findIndex((line) => headerPattern.test(line));
  assert.notEqual(
    startIndex,
    -1,
    "Expected MCP gateway JSON heredoc in Start MCP Gateway.",
  );
  const startLine = lines[startIndex];
  if (startLine === undefined) {
    assert.fail("Expected MCP gateway heredoc header line.");
  }
  const delimiter = headerPattern.exec(startLine)?.[1];
  if (delimiter === undefined) {
    assert.fail("Expected MCP gateway heredoc delimiter.");
  }
  const endIndex = lines.findIndex(
    (line, index) => index > startIndex && line.trim() === delimiter,
  );
  assert.notEqual(
    endIndex,
    -1,
    `Expected closing heredoc delimiter '${delimiter}'.`,
  );

  // Normalize bash heredoc escapes and unquoted shell-variable JSON values
  // (such as `"port": $MCP_GATEWAY_PORT`) before structured JSON parsing.
  const normalizedJson = lines
    .slice(startIndex + 1, endIndex)
    .join("\n")
    .replaceAll("\\$", "$")
    .replaceAll(/:\s*(\$\{[A-Z0-9_]+\}|\$[A-Z0-9_]+)(?=\s*[,}\]])/gu, ': "$1"');
  return record(JSON.parse(normalizedJson), "MCP gateway config");
}

function assertPermissionsWithin(
  permissions: JsonObject,
  allowedWriteScopes: readonly string[],
  requiredReadScopes: readonly string[],
): void {
  const writeScopes = new Set(allowedWriteScopes);
  for (const scope of writeScopes) {
    assert.equal(permissions[scope], "write", `Expected ${scope}: write.`);
  }
  for (const [scope, access] of Object.entries(permissions)) {
    if (!writeScopes.has(scope)) {
      assert.equal(access, "read", `Unexpected non-read access for ${scope}.`);
    }
  }
  for (const scope of requiredReadScopes) {
    assert.equal(permissions[scope], "read", `Expected ${scope}: read.`);
  }
}

function hasCliToken(command: string, token: string): boolean {
  const escaped = token.replaceAll(/[.*+?^${}()|[\]\\]/gu, "\\$&");
  return new RegExp(`(?:^|[\\s'"])${escaped}(?:[\\s'"]|$)`, "u").test(command);
}

function assertTrustedJobBoundary(options: {
  artifactDirectoryEnv: string;
  cliPath: string;
  description: string;
  expectedIf: string;
  expectedNeeds: readonly string[];
  expectedPermissions: JsonObject;
  job: JsonObject;
  manifestArtifactName: string;
  stepName: string;
}): void {
  const steps = list(options.job.steps, `${options.description} steps`);
  assert.deepEqual(
    [...list(options.job.needs, `${options.description} needs`)].sort(),
    [...options.expectedNeeds].sort(),
  );
  assert.equal(options.job.if, options.expectedIf);
  assert.deepEqual(options.job.permissions, options.expectedPermissions);

  const downloadInputs = record(
    stepByName(steps, "Download Agent output and target manifest").with,
    `${options.description} download inputs`,
  );
  assert.equal("merge-multiple" in downloadInputs, false);
  assert.equal(
    downloadInputs.pattern,
    `{agent,agent-output-fallback,${options.manifestArtifactName}}`,
  );
  const downloadPath = text(
    downloadInputs.path,
    `${options.description} download path`,
  );

  const cliStep = stepByName(steps, options.stepName);
  assert.equal(
    record(cliStep.env, `${options.description} env`)[
      options.artifactDirectoryEnv
    ],
    downloadPath,
  );
  assert.equal(
    text(cliStep.run, `${options.description} run`).trim(),
    `node ${options.cliPath}`,
  );
}

describe("compiled workflow inventory", () => {
  it("classifies every compiled gh-aw workflow in .github/workflows/", () => {
    assert.deepEqual(
      discoveredCompiledWorkflows(),
      Object.keys(workflowContracts).sort(),
    );
  });
});

function parseCronInteger(
  field: string,
  min: number,
  max: number,
  label: string,
): number {
  assert.match(field, /^\d+$/u, `${label} must be an integer.`);
  const value = Number(field);
  assert.ok(
    Number.isSafeInteger(value) && value >= min && value <= max,
    `${label} must be between ${String(min)} and ${String(max)}.`,
  );
  return value;
}

function parseCronDaysOfMonth(field: string, file: string): number[] {
  const days = field
    .split(",")
    .map((part) => parseCronInteger(part, 1, 28, `${file} cron day-of-month`));
  assert.equal(
    new Set(days).size,
    days.length,
    `${file} cron days-of-month must be distinct.`,
  );
  return days;
}

describe("compiled category verification schedules and batch dispatch", () => {
  for (const scope of contentVerificationScopes) {
    const { workflow: file } = getContentVerificationPublicationMetadata(scope);
    it(`${file}: follows the UTC bucket schedule and forwards the dispatch batch`, () => {
      const policy = getContentVerificationBatchPolicy(scope);
      const { on, agentSteps } = loadCompiledWorkflow(file);
      const schedule = list(on.schedule, `${file} schedule`);
      assert.equal(
        schedule.length,
        1,
        `Expected one cron for ${policy.cadence}.`,
      );
      const cron = text(
        record(schedule[0], `${file} schedule entry`).cron,
        `${file} cron`,
      );
      assert.deepEqual(
        schedule,
        [{ cron }],
        `${file} must use the default UTC timezone.`,
      );
      const fields = cron.trim().split(/\s+/u);
      assert.equal(fields.length, 5, `${file} cron must have 5 fields.`);
      const [minute, hour, dayOfMonth, month, dayOfWeek] = fields;
      if (
        minute === undefined ||
        hour === undefined ||
        dayOfMonth === undefined ||
        month === undefined ||
        dayOfWeek === undefined
      ) {
        assert.fail(`${file} cron must have 5 fields.`);
      }
      parseCronInteger(minute, 0, 59, `${file} cron minute`);
      parseCronInteger(hour, 0, 23, `${file} cron hour`);
      assert.equal(month, "*", `${file} cron must run every month.`);
      assert.equal(
        dayOfWeek,
        "*",
        `${file} cron must not restrict day-of-week.`,
      );
      const days = parseCronDaysOfMonth(dayOfMonth, file);
      switch (policy.cadence) {
        case "monthly":
          assert.equal(
            days.length,
            1,
            `${file} monthly cron must run on a single UTC day (1-28).`,
          );
          break;
        case "twice-monthly": {
          assert.equal(
            days.length,
            2,
            `${file} twice-monthly cron must run on two UTC days (1-28).`,
          );
          const firstHalf = days.filter(
            (day) => day < policy.secondBucketStartDay,
          );
          const secondHalf = days.filter(
            (day) => day >= policy.secondBucketStartDay,
          );
          assert.equal(
            firstHalf.length,
            1,
            `${file} twice-monthly cron must schedule one run before UTC day ${String(policy.secondBucketStartDay)}.`,
          );
          assert.equal(
            secondHalf.length,
            1,
            `${file} twice-monthly cron must schedule one run on or after UTC day ${String(policy.secondBucketStartDay)}.`,
          );
          break;
        }
      }

      const batch = nestedRecord(
        on,
        ["workflow_dispatch", "inputs", "batch"],
        `${file} batch input`,
      );
      assert.equal(batch.default, "auto");
      assert.ok(
        text(batch.description, `${file} batch description`).includes(
          `1-${String(policy.bucketCount)}`,
        ),
        `${file} batch input must advertise the scope's valid bucket range.`,
      );

      const prepare = stepByName(
        agentSteps,
        contentVerificationContract.prepareStepName,
      );
      const env = record(prepare.env, `${file} preparation env`);
      assert.equal(env[CONTENT_VERIFICATION_SCOPE_ENV], scope);
      assert.equal(
        env[CONTENT_VERIFICATION_BATCH_ENV],
        "${{ github.event.inputs.batch }}",
      );
    });
  }
});

describe("compiled Agent security and isolation boundaries", () => {
  for (const [file, contract] of Object.entries(workflowContracts)) {
    it(`${file}: enforces read-only Agent permissions, credential stripping, and disabled daily credit cap`, () => {
      const workflow = loadCompiledWorkflow(file);
      assertPermissionsWithin(
        record(workflow.agent.permissions, `${file} agent permissions`),
        ["copilot-requests"],
        [
          "contents",
          "issues",
          "pull-requests",
          "security-events",
          "vulnerability-alerts",
        ],
      );

      const configureIndices = stepIndices(
        workflow.agentSteps,
        "Configure Git credentials",
      );
      const cleanupIndex = stepIndex(
        workflow.agentSteps,
        "Remove and verify Git credentials before Agent",
      );
      const executeIndex = stepIndex(
        workflow.agentSteps,
        "Execute GitHub Copilot CLI",
      );
      assert.ok(configureIndices.some((index) => index < cleanupIndex));
      assert.ok(cleanupIndex < executeIndex);
      assert.equal(
        configureIndices.some(
          (index) => index > cleanupIndex && index < executeIndex,
        ),
        false,
        "Git credentials must not be reconfigured between verified cleanup and inference.",
      );
      const cleanupStep = record(
        workflow.agentSteps[cleanupIndex],
        `${file} cleanup step`,
      );
      assert.equal("continue-on-error" in cleanupStep, false);
      const cleanupCommands = text(cleanupStep.run, `${file} cleanup run`)
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line.length > 0);
      const cleanCommandIndex = cleanupCommands.indexOf(
        'bash "${RUNNER_TEMP}/gh-aw/actions/clean_git_credentials.sh"',
      );
      const verifyCommandIndex = cleanupCommands.indexOf(
        'bash .github/scripts/agentic-workflows/verify-git-credentials-removed.sh "$GITHUB_WORKSPACE" /tmp/gh-aw',
      );
      assert.ok(
        cleanCommandIndex !== -1 &&
          verifyCommandIndex !== -1 &&
          cleanCommandIndex < verifyCommandIndex,
        `Expected ${file} cleanup step to run clean_git_credentials.sh before verify-git-credentials-removed.sh for "$GITHUB_WORKSPACE" and /tmp/gh-aw.`,
      );

      const execution = stepByName(
        workflow.agentSteps,
        "Execute GitHub Copilot CLI",
      );
      const executionEnv = record(execution.env, `${file} execution env`);
      assert.equal("GH_TOKEN" in executionEnv, false);
      assert.equal("GITHUB_TOKEN" in executionEnv, false);
      const executionRun = text(execution.run, `${file} execution run`);
      for (const secret of [
        "COPILOT_GITHUB_TOKEN",
        "GITHUB_MCP_SERVER_TOKEN",
      ]) {
        assert.ok(
          hasCliToken(executionRun, `--exclude-env ${secret}`),
          `Expected --exclude-env ${secret} in ${file}.`,
        );
      }

      const gatewayStep = stepByName(workflow.agentSteps, "Start MCP Gateway");
      assert.equal(
        record(gatewayStep.env, `${file} gateway env`).GITHUB_MCP_SERVER_TOKEN,
        "${{ github.token }}",
      );
      const gatewayConfig = parseMcpGatewayConfig(
        text(gatewayStep.run, `${file} gateway run`),
      );
      assert.equal(
        nestedRecord(
          gatewayConfig,
          ["mcpServers", "github", "env"],
          `${file} github MCP env`,
        ).GITHUB_READ_ONLY,
        "1",
      );
      assert.equal(
        nestedRecord(
          gatewayConfig,
          ["mcpServers", "github", "guard-policies", "allow-only"],
          `${file} github allow-only policy`,
        )["min-integrity"],
        "approved",
      );

      if (workflow.activation.env !== undefined) {
        assert.equal(
          "GH_AW_MAX_DAILY_AI_CREDITS" in
            record(workflow.activation.env, `${file} activation env`),
          false,
        );
      }
    });

    it(`${file}: enforces ${contract.runtimeIsolation} MCP, secret, and strictness boundaries`, () => {
      const workflow = loadCompiledWorkflow(file);
      const executionRun = text(
        stepByName(workflow.agentSteps, "Execute GitHub Copilot CLI").run,
        `${file} execution run`,
      );
      const gatewayStep = stepByName(workflow.agentSteps, "Start MCP Gateway");
      const gatewayEnv = record(gatewayStep.env, `${file} gateway env`);
      const gatewayConfig = parseMcpGatewayConfig(
        text(gatewayStep.run, `${file} gateway run`),
      );
      const mcpServers = record(gatewayConfig.mcpServers, `${file} mcpServers`);
      const githubAllowOnly = nestedRecord(
        gatewayConfig,
        ["mcpServers", "github", "guard-policies", "allow-only"],
        `${file} github allow-only policy`,
      );
      const safeoutputsWriteSink = nestedRecord(
        gatewayConfig,
        ["mcpServers", "safeoutputs", "guard-policies", "write-sink"],
        `${file} safeoutputs write-sink policy`,
      );
      const gatewaySettings = record(gatewayConfig.gateway, `${file} gateway`);

      switch (contract.runtimeIsolation) {
        case "external-research": {
          assert.ok(hasCliToken(executionRun, "--exclude-env TAVILY_API_KEY"));
          assert.equal("tavily" in mcpServers, true);
          assert.equal(githubAllowOnly.repos, "all");
          assert.equal(gatewaySettings.forcePublicRepos, false);
          assert.equal("sink-visibility" in safeoutputsWriteSink, false);
          break;
        }
        case "local-only": {
          assert.equal(
            metadata(workflow.source, "gh-aw-metadata").strict,
            true,
          );
          const secrets = list(
            metadata(workflow.source, "gh-aw-manifest").secrets,
            `${file} manifest secrets`,
          );
          assert.equal(secrets.includes("TAVILY_API_KEY"), false);
          assert.equal("TAVILY_API_KEY" in gatewayEnv, false);
          assert.equal("tavily" in mcpServers, false);
          assert.equal("playwright" in mcpServers, false);
          assert.equal(hasCliToken(executionRun, "--allow-all-urls"), false);
          assert.equal(
            githubAllowOnly.repos === "${{ github.repository }}" ||
              (Array.isArray(githubAllowOnly.repos) &&
                githubAllowOnly.repos.length === 1 &&
                githubAllowOnly.repos[0] === "${{ github.repository }}"),
            true,
            `Expected ${file} GitHub MCP repos to stay scoped to this repository.`,
          );
          assert.notEqual(gatewaySettings.forcePublicRepos, false);
          assert.equal(
            safeoutputsWriteSink["sink-visibility"],
            "${GH_AW_SINK_VISIBILITY}",
          );
          break;
        }
      }
    });
  }
});

describe("compiled verification wiring and publication boundaries", () => {
  it("verify-document-quality: wires workflow_dispatch inputs to selection env variables", () => {
    const { agentSteps, on } = loadCompiledWorkflow("verify-document-quality");
    const inputs = nestedRecord(
      on,
      ["workflow_dispatch", "inputs"],
      "document quality workflow_dispatch inputs",
    );
    const prepareEnv = record(
      stepByName(agentSteps, documentQualityContract.prepareStepName).env,
      "document quality prepare env",
    );

    const bindings: ReadonlyArray<readonly [string, string]> = [
      ["mode", DOCUMENT_QUALITY_SELECTION_ENV.selectionMode],
      ["since", DOCUMENT_QUALITY_SELECTION_ENV.sinceDays],
      ["base_ref", DOCUMENT_QUALITY_SELECTION_ENV.baseRef],
      ["max_files", DOCUMENT_QUALITY_SELECTION_ENV.maxFiles],
    ];
    for (const [inputName, envName] of bindings) {
      record(inputs[inputName], `document quality ${inputName} input`);
      assert.equal(
        prepareEnv[envName],
        `\${{ github.event.inputs.${inputName} }}`,
      );
    }
  });

  for (const [file, contract] of Object.entries(workflowContracts)) {
    it(`${file}: wires manifest preparation, read-only sandbox mount, prompt path, and artifact upload`, () => {
      const { agentSteps } = loadCompiledWorkflow(file);
      const manifestStep = stepByName(agentSteps, contract.prepareStepName);
      assert.equal(
        text(manifestStep.run, `${file} prepare run`).trim(),
        `node ${contract.prepareCliPath}`,
      );
      const manifestPath = text(
        record(manifestStep.env, `${file} prepare env`)[contract.manifestEnv],
        `${file} manifest path`,
      );

      const installIndex = stepIndex(
        agentSteps,
        "Install repository dependencies",
      );
      const prepareIndex = stepIndex(agentSteps, contract.prepareStepName);
      const executeIndex = stepIndex(agentSteps, "Execute GitHub Copilot CLI");
      const uploadIndex = stepIndex(
        agentSteps,
        "Upload trusted target manifest",
      );
      assert.ok(
        installIndex < prepareIndex &&
          prepareIndex < executeIndex &&
          executeIndex < uploadIndex,
      );

      const executionRun = text(
        stepByName(agentSteps, "Execute GitHub Copilot CLI").run,
        `${file} execution run`,
      );
      assert.ok(
        executionRun.includes(
          `--mount "${manifestPath}:${contract.manifestSandboxPath}:ro"`,
        ),
      );

      const promptPaths = inlineCodeValues(
        readFileSync(new URL(`${file}.md`, WORKFLOWS_DIRECTORY), "utf8"),
      );
      assert.ok(promptPaths.includes(contract.manifestSandboxPath));
      for (const forbiddenPath of contract.forbiddenPromptPaths) {
        assert.equal(promptPaths.includes(forbiddenPath), false);
      }

      const uploadInputs = record(
        stepByName(agentSteps, "Upload trusted target manifest").with,
        `${file} upload inputs`,
      );
      assert.equal(uploadInputs.name, contract.manifestArtifactName);
      assert.equal(uploadInputs.path, manifestPath);
    });

    it(`${file}: gates validation, publication, safe outputs, and conclusion on trusted boundaries`, () => {
      const { agentSteps, jobs } = loadCompiledWorkflow(file);

      assertTrustedJobBoundary({
        artifactDirectoryEnv: contract.artifactDirectoryEnv,
        cliPath: contract.gateCliPath,
        description: `${file} gate`,
        expectedIf:
          "${{ needs.detection.result == 'success' && needs.detection.outputs.detection_success == 'true' && (always()) }}",
        expectedNeeds: ["agent", "detection"],
        expectedPermissions: { contents: "read" },
        job: record(jobs[contract.gateJobName], `${file} gate job`),
        manifestArtifactName: contract.manifestArtifactName,
        stepName: contract.gateStepName,
      });

      assertTrustedJobBoundary({
        artifactDirectoryEnv: contract.artifactDirectoryEnv,
        cliPath: contract.publishCliPath,
        description: `${file} publisher`,
        expectedIf: `\${{ needs.detection.result == 'success' && needs.detection.outputs.detection_success == 'true' && (needs.agent.result == 'success' && needs.${contract.gateJobName}.result == 'success' && needs.detection.result == 'success') }}`,
        expectedNeeds: ["agent", contract.gateJobName, "detection"],
        expectedPermissions: { contents: "read", issues: "write" },
        job: record(jobs[contract.publishJobName], `${file} publisher job`),
        manifestArtifactName: contract.manifestArtifactName,
        stepName: contract.publishStepName,
      });

      const safeConfig = record(
        JSON.parse(
          text(
            record(
              stepByName(agentSteps, "Generate Safe Outputs Config").env,
              `${file} safe-output env`,
            ).GH_AW_SAFE_OUTPUTS_CONFIG,
            `${file} GH_AW_SAFE_OUTPUTS_CONFIG`,
          ),
        ),
        `${file} safe-output config`,
      );
      assert.deepEqual(Object.keys(safeConfig).sort(), [
        ...ALLOWED_SAFE_OUTPUT_TOOLS,
      ]);
      for (const toolName of ["add-finding", "update-finding"] as const) {
        assert.deepEqual(
          list(
            nestedRecord(
              safeConfig,
              [toolName, "inputs", "classification"],
              `${file} ${toolName} classification`,
            ).options,
            `${file} ${toolName} classification options`,
          ),
          contract.allowedClassifications,
        );
      }

      const conclusion = record(jobs.conclusion, `${file} conclusion job`);
      assertPermissionsWithin(
        record(conclusion.permissions, `${file} conclusion permissions`),
        ["issues"],
        [],
      );
      const conclusionIf = text(conclusion.if, `${file} conclusion if`).trim();
      assert.ok(
        conclusionIf === "always()" || conclusionIf.startsWith("always() && ("),
        `Expected ${file} conclusion to run on upstream failures.`,
      );
      const conclusionNeeds = list(
        conclusion.needs,
        `${file} conclusion needs`,
      );
      for (const dependency of [
        contract.gateJobName,
        contract.publishJobName,
        "safe_outputs",
      ]) {
        assert.ok(conclusionNeeds.includes(dependency));
      }
    });
  }
});

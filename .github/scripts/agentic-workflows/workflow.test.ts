import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { fromMarkdown } from "mdast-util-from-markdown";
import { parse } from "yaml";

import type { Nodes } from "mdast";

type JsonObject = Record<string, unknown>;

type CompiledWorkflow = {
  activation: JsonObject;
  agent: JsonObject;
  agentSteps: unknown[];
  jobs: JsonObject;
  source: string;
};

function object(value: unknown, description: string): JsonObject {
  assert.ok(
    typeof value === "object" && value !== null && !Array.isArray(value),
    `${description} must be an object`,
  );
  return value as JsonObject;
}

function array(value: unknown, description: string): unknown[] {
  assert.ok(Array.isArray(value), `${description} must be an array`);
  return value;
}

function stepByName(steps: unknown[], name: string): JsonObject {
  const step = steps.find(
    (candidate) => object(candidate, "workflow step").name === name,
  );
  assert.ok(step, `Expected generated step '${name}'.`);
  return object(step, `workflow step '${name}'`);
}

function stepIndex(steps: unknown[], name: string): number {
  const index = steps.findIndex(
    (candidate) => object(candidate, "workflow step").name === name,
  );
  assert.notEqual(index, -1, `Expected generated step '${name}'.`);
  return index;
}

function metadata(source: string, key: string): JsonObject {
  const prefix = `# ${key}: `;
  const line = source
    .split("\n")
    .find((candidate) => candidate.startsWith(prefix));
  assert.ok(line, `Expected generated ${key} metadata.`);
  return object(JSON.parse(line.slice(prefix.length)), key);
}

function loadCompiledWorkflow(file: string): CompiledWorkflow {
  const source = readFileSync(
    new URL(`../../workflows/${file}.lock.yml`, import.meta.url),
    "utf8",
  );
  const workflow = object(parse(source), file);
  const jobs = object(workflow.jobs, `${file} jobs`);
  const activation = object(jobs.activation, `${file} activation job`);
  const agent = object(jobs.agent, `${file} agent job`);

  return {
    activation,
    agent,
    agentSteps: array(agent.steps, `${file} agent steps`),
    jobs,
    source,
  };
}

function loadWorkflowPrompt(file: string): string {
  return readFileSync(
    new URL(`../../workflows/${file}.md`, import.meta.url),
    "utf8",
  );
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

function assertAgentPermissionBoundary(agent: JsonObject): void {
  const permissions = object(agent.permissions, "agent permissions");
  assert.equal(permissions["copilot-requests"], "write");
  for (const [scope, access] of Object.entries(permissions)) {
    if (scope !== "copilot-requests") {
      assert.equal(access, "read", `Unexpected Agent access for ${scope}`);
    }
  }

  for (const requiredRead of [
    "actions",
    "checks",
    "contents",
    "issues",
    "pull-requests",
    "security-events",
    "vulnerability-alerts",
  ]) {
    assert.equal(permissions[requiredRead], "read");
  }
}

function assertPluginComesFromCheckout(agentSteps: unknown[]): void {
  const pluginSteps = agentSteps.filter(
    (step) =>
      object(step, "agent step").name ===
      "Install the trusted checked-out knowledge-base plugin",
  );
  assert.equal(pluginSteps.length, 1);

  const run = String(object(pluginSteps[0], "plugin step").run);
  const register = run.indexOf(
    'copilot plugin marketplace add "$GITHUB_WORKSPACE"',
  );
  const install = run.indexOf(
    "copilot plugin install knowledge-base@knowledge-base",
  );
  assert.ok(register >= 0 && register < install);
}

function assertCredentialsAreGoneBeforeInference(agentSteps: unknown[]): void {
  const configure = stepIndex(agentSteps, "Configure Git credentials");
  const verifiedCleanup = stepIndex(
    agentSteps,
    "Remove and verify Git credentials before Agent",
  );
  const frameworkCleanup = stepIndex(agentSteps, "Clean credentials");
  const execute = stepIndex(agentSteps, "Execute GitHub Copilot CLI");
  assert.ok(
    configure < verifiedCleanup &&
      verifiedCleanup < frameworkCleanup &&
      frameworkCleanup < execute,
  );

  const cleanup = stepByName(
    agentSteps,
    "Remove and verify Git credentials before Agent",
  );
  assert.equal("continue-on-error" in cleanup, false);
  const cleanupCommand = String(cleanup.run);
  assert.match(cleanupCommand, /clean_git_credentials\.sh/u);
  assert.match(cleanupCommand, /verify-git-credentials-removed\.sh/u);

  const execution = stepByName(agentSteps, "Execute GitHub Copilot CLI");
  const environment = object(execution.env, "Agent execution environment");
  assert.equal("GH_TOKEN" in environment, false);
  assert.equal("GITHUB_TOKEN" in environment, false);

  const command = String(execution.run);
  for (const secret of ["COPILOT_GITHUB_TOKEN", "GITHUB_MCP_SERVER_TOKEN"]) {
    assert.match(command, new RegExp(`--exclude-env ${secret}`, "u"));
  }
}

function assertDependenciesPrecedeInference(
  agentSteps: unknown[],
  installStepName: string,
): void {
  const setup = stepIndex(agentSteps, "Set up pnpm");
  const install = stepIndex(agentSteps, installStepName);
  const execute = stepIndex(agentSteps, "Execute GitHub Copilot CLI");
  assert.ok(setup < install && install < execute);
}

function assertReadOnlyGitHubMcp(source: string, agentSteps: unknown[]): void {
  const githubServer = array(
    metadata(source, "gh-aw-manifest").mcp_servers,
    "MCP servers",
  ).find((server) => object(server, "MCP server").name === "github");
  assert.ok(githubServer, "Expected the local GitHub MCP server.");

  const tools = array(
    object(githubServer, "GitHub MCP server").tools,
    "GitHub MCP tools",
  );
  for (const requiredTool of [
    "pull_request_read",
    "get_job_logs",
    "list_dependabot_alerts",
  ]) {
    assert.ok(tools.includes(requiredTool));
  }

  const gatewayStep = stepByName(agentSteps, "Start MCP Gateway");
  const environment = object(gatewayStep.env, "gateway environment");
  assert.equal(environment.GITHUB_MCP_SERVER_TOKEN, "${{ github.token }}");

  const gateway = String(gatewayStep.run);
  assert.match(gateway, /github-mcp-server:/u);
  assert.match(gateway, /"GITHUB_READ_ONLY": "1"/u);
  assert.match(gateway, /"min-integrity": "approved"/u);
}

function assertResearchMcpTools(source: string): void {
  const tavilyServer = array(
    metadata(source, "gh-aw-manifest").mcp_servers,
    "MCP servers",
  ).find((server) => object(server, "MCP server").name === "tavily");
  assert.ok(tavilyServer, "Expected the Tavily MCP server.");

  const tools = array(
    object(tavilyServer, "Tavily MCP server").tools,
    "Tavily MCP tools",
  )
    .map(String)
    .sort();
  assert.deepEqual(tools, ["tavily_extract", "tavily_search"]);
}

function assertDailyCreditsGuardrailIsOmitted(activation: JsonObject): void {
  assert.equal(
    "GH_AW_MAX_DAILY_AI_CREDITS" in
      object(activation.env, "activation environment"),
    false,
  );
}

function assertLocalAgentRuntime(
  workflow: CompiledWorkflow,
  installStepName: string,
): void {
  assertAgentPermissionBoundary(workflow.agent);
  assertPluginComesFromCheckout(workflow.agentSteps);
  assertCredentialsAreGoneBeforeInference(workflow.agentSteps);
  assertDependenciesPrecedeInference(workflow.agentSteps, installStepName);
  assertReadOnlyGitHubMcp(workflow.source, workflow.agentSteps);
  assertDailyCreditsGuardrailIsOmitted(workflow.activation);
}

function assertExternalResearchRuntime(workflow: CompiledWorkflow): void {
  const execution = stepByName(
    workflow.agentSteps,
    "Execute GitHub Copilot CLI",
  );
  assert.match(String(execution.run), /--exclude-env TAVILY_API_KEY/u);
  assertResearchMcpTools(workflow.source);

  const agentEnvironment = object(workflow.agent.env, "agent environment");
  assert.equal(agentEnvironment.PLAYWRIGHT_MCP_SANDBOX, false);

  const gateway = String(
    stepByName(workflow.agentSteps, "Start MCP Gateway").run,
  );
  assert.match(gateway, /"repos": "all"/u);
  assert.match(gateway, /"forcePublicRepos": false/u);
  assert.doesNotMatch(gateway, /"sink-visibility"/u);
}

function assertLocalOnlyRuntimeIsolation(workflow: CompiledWorkflow): void {
  const manifest = metadata(workflow.source, "gh-aw-manifest");
  const mcpServerNames = array(manifest.mcp_servers, "MCP servers").map(
    (server) => String(object(server, "MCP server").name),
  );
  assert.equal(mcpServerNames.includes("tavily"), false);
  assert.equal(mcpServerNames.includes("playwright"), false);

  const secrets = array(manifest.secrets, "manifest secrets").map(String);
  assert.equal(secrets.includes("TAVILY_API_KEY"), false);

  if (workflow.agent.env !== undefined) {
    const agentEnvironment = object(workflow.agent.env, "agent environment");
    assert.equal("PLAYWRIGHT_MCP_SANDBOX" in agentEnvironment, false);
  }

  const gatewayStep = stepByName(workflow.agentSteps, "Start MCP Gateway");
  const gatewayEnvironment = object(gatewayStep.env, "gateway environment");
  assert.equal("TAVILY_API_KEY" in gatewayEnvironment, false);

  const gateway = String(gatewayStep.run);
  assert.doesNotMatch(gateway, /"repos": "all"/u);
  assert.match(
    gateway,
    /"repos": (?:"\$\{\{ github\.repository \}\}"|\[\s*"\$\{\{ github\.repository \}\}"\s*\])/u,
  );
  assert.doesNotMatch(gateway, /"forcePublicRepos": false/u);
  assert.match(gateway, /"sink-visibility": "\$\{GH_AW_SINK_VISIBILITY\}"/u);
  assert.doesNotMatch(gateway, /tavily|playwright/iu);

  const execution = stepByName(
    workflow.agentSteps,
    "Execute GitHub Copilot CLI",
  );
  const executionRun = String(execution.run);
  assert.doesNotMatch(executionRun, /--allow-all-urls/u);
  assert.doesNotMatch(executionRun, /--exclude-env TAVILY_API_KEY/u);

  const workflowMetadata = metadata(workflow.source, "gh-aw-metadata");
  assert.equal(workflowMetadata.strict, true);
  const activationSteps = array(workflow.activation.steps, "activation steps");
  const nonStrictPolicyStep = activationSteps.find(
    (step) =>
      object(step, "activation step").name === "Enforce strict mode policy",
  );
  assert.equal(nonStrictPolicyStep, undefined);
}

const externalResearchContentVerificationFiles = [
  "verify-time-sensitive-knowledge",
  "verify-evergreen-knowledge",
  "verify-maintained-agent-content",
] as const;
const localOnlyContentVerificationFiles = ["verify-document-quality"] as const;
const contentVerificationFiles = [
  ...externalResearchContentVerificationFiles,
  ...localOnlyContentVerificationFiles,
] as const;
const targetManifestSandboxPath = "/content-verification-targets.json";

describe("compiled Agent runtime boundaries", () => {
  it("preserves the local base runtime contract in every content-verification workflow", () => {
    for (const file of contentVerificationFiles) {
      assertLocalAgentRuntime(
        loadCompiledWorkflow(file),
        "Install repository dependencies",
      );
    }
  });

  it("layers external research and cross-repository read access on external-research workflows", () => {
    for (const file of externalResearchContentVerificationFiles) {
      assertExternalResearchRuntime(loadCompiledWorkflow(file));
    }
  });

  it("isolates local-only workflows from external research and cross-repository read access", () => {
    for (const file of localOnlyContentVerificationFiles) {
      assertLocalOnlyRuntimeIsolation(loadCompiledWorkflow(file));
    }
  });
});

describe("compiled content-verification publication boundary", () => {
  it("mounts the trusted manifest at the fixed path named in every prompt", () => {
    for (const file of contentVerificationFiles) {
      const { agentSteps } = loadCompiledWorkflow(file);
      const promptPaths = inlineCodeValues(loadWorkflowPrompt(file));
      const manifestStep = stepByName(
        agentSteps,
        "Generate content verification target manifest",
      );
      const manifestPath = String(
        object(manifestStep.env, `${file} manifest environment`)
          .CONTENT_VERIFICATION_TARGET_MANIFEST,
      );
      const execution = stepByName(agentSteps, "Execute GitHub Copilot CLI");

      assert.equal(
        promptPaths.filter((path) => path === targetManifestSandboxPath).length,
        1,
      );
      assert.ok(
        String(execution.run).includes(
          `${manifestPath}:${targetManifestSandboxPath}:ro`,
        ),
      );
      assert.ok(
        !promptPaths.includes(
          "$RUNNER_TEMP/gh-aw/content-verification-targets.json",
        ),
      );
    }
  });

  it("publishes findings only after canonical validation and threat detection", () => {
    for (const file of contentVerificationFiles) {
      const { agentSteps, jobs, source } = loadCompiledWorkflow(file);
      const gate = object(
        jobs.content_verification_gate,
        `${file} findings gate`,
      );
      const gateSteps = array(gate.steps, `${file} findings gate steps`);
      const publisher = object(
        jobs.content_verification_publish,
        `${file} findings publisher`,
      );
      const publisherSteps = array(
        publisher.steps,
        `${file} findings publisher steps`,
      );

      const manifestStep = stepByName(
        agentSteps,
        "Generate content verification target manifest",
      );
      const manifestPath = String(
        object(manifestStep.env, `${file} manifest environment`)
          .CONTENT_VERIFICATION_TARGET_MANIFEST,
      );
      const uploadStep = stepByName(
        agentSteps,
        "Upload trusted target manifest",
      );
      const uploadInputs = object(uploadStep.with, `${file} upload inputs`);
      assert.equal(uploadInputs.path, manifestPath);
      assert.ok(
        stepIndex(agentSteps, "Generate content verification target manifest") <
          stepIndex(agentSteps, "Execute GitHub Copilot CLI"),
      );
      assert.ok(
        stepIndex(agentSteps, "Execute GitHub Copilot CLI") <
          stepIndex(agentSteps, "Upload trusted target manifest"),
      );

      assert.deepEqual(gate.needs, ["agent", "detection"]);
      assert.match(
        String(gate.if),
        /^\$\{\{ needs\.detection\.result == 'success' && needs\.detection\.outputs\.detection_success == 'true' && \(always\(\)\) \}\}$/u,
      );
      assert.deepEqual(gate.permissions, { contents: "read" });
      const downloadInputs = object(
        stepByName(gateSteps, "Download Agent output and target manifest").with,
        `${file} download inputs`,
      );
      assert.equal("merge-multiple" in downloadInputs, false);
      assert.ok(
        String(downloadInputs.pattern).includes(String(uploadInputs.name)),
      );
      assert.equal(
        object(
          stepByName(gateSteps, "Enforce content verification findings").env,
          `${file} gate environment`,
        ).CONTENT_VERIFICATION_ARTIFACT_DIRECTORY,
        downloadInputs.path,
      );
      assert.match(
        String(
          stepByName(gateSteps, "Enforce content verification findings").run,
        ),
        /findings-gate-cli\.ts/u,
      );

      assert.deepEqual(publisher.permissions, {
        contents: "read",
        issues: "write",
      });
      for (const dependency of [
        "agent",
        "content_verification_gate",
        "detection",
      ]) {
        assert.ok(
          array(
            publisher.needs,
            `${file} findings publisher dependencies`,
          ).includes(dependency),
        );
      }
      assert.match(String(publisher.if), /needs\.agent\.result == 'success'/u);
      assert.match(
        String(publisher.if),
        /needs\.content_verification_gate\.result == 'success'/u,
      );
      assert.match(
        String(publisher.if),
        /needs\.detection\.result == 'success'/u,
      );
      assert.match(
        String(publisher.if),
        /needs\.detection\.outputs\.detection_success == 'true'/u,
      );
      assert.match(
        String(
          stepByName(publisherSteps, "Publish content verification findings")
            .run,
        ),
        /findings-publication-cli\.ts/u,
      );
      const publisherDownloadInputs = object(
        stepByName(publisherSteps, "Download Agent output and target manifest")
          .with,
        `${file} publisher download inputs`,
      );
      assert.equal("merge-multiple" in publisherDownloadInputs, false);

      const safeConfig = object(
        JSON.parse(
          String(
            object(
              stepByName(agentSteps, "Generate Safe Outputs Config").env,
              `${file} safe-output environment`,
            ).GH_AW_SAFE_OUTPUTS_CONFIG,
          ),
        ),
        `${file} safe-output config`,
      );
      assert.equal("create_issue" in safeConfig, false);
      assert.equal("resolve-verification-inconclusive" in safeConfig, false);
      const addFinding = object(
        safeConfig["add-finding"],
        `${file} add-finding tool`,
      );
      const updateFinding = object(
        safeConfig["update-finding"],
        `${file} update-finding tool`,
      );
      const deleteFinding = object(
        safeConfig["delete-finding"],
        `${file} delete-finding tool`,
      );
      for (const findingTool of [addFinding, updateFinding, deleteFinding]) {
        assert.equal(findingTool.max, 100);
      }
      for (const name of ["report_missing_tool", "report_missing_data"]) {
        assert.ok(name in safeConfig);
      }
      const addInputs = object(addFinding.inputs, `${file} add-finding inputs`);
      assert.match(
        String(object(addInputs.finding_id, `${file} finding id`).description),
        /Reuse exactly this ID/u,
      );
      assert.deepEqual(
        object(addInputs.classification, `${file} finding classification`)
          .options,
        ["modification-required", "verification-inconclusive"],
      );
      assert.ok(object(addInputs.finding, `${file} finding prose`).required);
      assert.deepEqual(
        Object.keys(
          object(updateFinding.inputs, `${file} update-finding inputs`),
        ).sort(),
        Object.keys(addInputs).sort(),
      );
      assert.deepEqual(
        Object.keys(
          object(deleteFinding.inputs, `${file} delete-finding inputs`),
        ),
        ["finding_id"],
      );
      assert.match(source, /Review phase/u);
      assert.match(source, /History phase/u);
      const validationConfig = object(
        JSON.parse(
          String(
            object(
              stepByName(agentSteps, "Generate Safe Outputs Tools").env,
              `${file} safe-output tools environment`,
            ).GH_AW_VALIDATION_JSON,
          ),
        ),
        `${file} safe-output validation config`,
      );
      const reportIncomplete = object(
        validationConfig.report_incomplete,
        `${file} report-incomplete validation`,
      );
      assert.equal(reportIncomplete.defaultMax, 5);
      assert.equal(
        object(
          object(reportIncomplete.fields, `${file} report-incomplete fields`)
            .reason,
          `${file} report-incomplete reason`,
        ).required,
        true,
      );
    }
  });

  it("reports incomplete execution and failed repository jobs as workflow failures", () => {
    for (const file of contentVerificationFiles) {
      const { jobs } = loadCompiledWorkflow(file);
      const conclusion = object(jobs.conclusion, `${file} conclusion`);
      const steps = array(conclusion.steps, `${file} conclusion steps`);
      const permissions = object(
        conclusion.permissions,
        `${file} conclusion permissions`,
      );
      const dependencies = array(
        conclusion.needs,
        `${file} conclusion dependencies`,
      );

      assert.deepEqual(permissions, {
        actions: "read",
        checks: "read",
        issues: "write",
        "pull-requests": "read",
      });
      for (const dependency of [
        "content_verification_gate",
        "content_verification_publish",
        "safe_outputs",
      ]) {
        assert.ok(dependencies.includes(dependency));
      }
      assert.match(String(conclusion.if), /^always\(\)/u);

      const failureEnvironment = object(
        stepByName(steps, "Handle agent failure").env,
        `${file} agent-failure environment`,
      );
      assert.equal(failureEnvironment.GH_AW_FAILURE_REPORT_AS_ISSUE, "true");
      assert.equal(
        failureEnvironment.GH_AW_MISSING_TOOL_REPORT_AS_FAILURE,
        "true",
      );
      assert.equal(
        failureEnvironment.GH_AW_MISSING_DATA_REPORT_AS_FAILURE,
        "true",
      );
      assert.equal(
        object(
          stepByName(steps, "Record missing tool").env,
          `${file} missing-tool environment`,
        ).GH_AW_MISSING_TOOL_CREATE_ISSUE,
        "false",
      );
      assert.equal(
        object(
          stepByName(steps, "Report failed jobs").env,
          `${file} failed-jobs environment`,
        ).GH_AW_REPORT_FAILED_JOBS,
        "true",
      );
      assert.equal(
        object(
          stepByName(steps, "Record incomplete").env,
          `${file} incomplete environment`,
        ).GH_AW_REPORT_INCOMPLETE_CREATE_ISSUE,
        "false",
      );
    }
  });
});

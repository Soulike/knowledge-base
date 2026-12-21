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

function promptContentChunks(
  activation: JsonObject,
  description: string,
): string[] {
  const promptEnvironment = object(
    stepByName(
      array(activation.steps, `${description} activation steps`),
      "Create prompt with built-in context",
    ).env,
    `${description} prompt environment`,
  );
  return Object.entries(promptEnvironment)
    .filter(([key]) => key.startsWith("GH_AW_PROMPT_CONTENT_"))
    .map(([, value]) => String(value));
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

  const promptChunks = promptContentChunks(workflow.activation, "local-only");
  assert.equal(
    promptChunks.some(
      (chunk) =>
        chunk.includes("shared/external-research-runtime.md") ||
        chunk.includes("Shared content-verification contract"),
    ),
    false,
  );
}

type VerificationWorkflowContract = {
  allowedClassifications: readonly string[];
  artifactDirectoryEnv: string;
  forbiddenClassifications: readonly string[];
  forbiddenJobNames: readonly string[];
  forbiddenManifestPaths: readonly string[];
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
};

const contentVerificationWorkflowContract: VerificationWorkflowContract = {
  allowedClassifications: [
    "modification-required",
    "verification-inconclusive",
  ],
  artifactDirectoryEnv: "CONTENT_VERIFICATION_ARTIFACT_DIRECTORY",
  forbiddenClassifications: [],
  forbiddenJobNames: ["document_quality_gate", "document_quality_publish"],
  forbiddenManifestPaths: [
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
};

const documentQualityWorkflowContract: VerificationWorkflowContract = {
  allowedClassifications: ["modification-required"],
  artifactDirectoryEnv: "DOCUMENT_QUALITY_ARTIFACT_DIRECTORY",
  forbiddenClassifications: ["verification-inconclusive"],
  forbiddenJobNames: [
    "content_verification_gate",
    "content_verification_publish",
  ],
  forbiddenManifestPaths: [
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
};

const externalResearchContentVerificationFiles = [
  "verify-time-sensitive-knowledge",
  "verify-evergreen-knowledge",
  "verify-maintained-agent-content",
] as const;
const localOnlyDocumentQualityFiles = ["verify-document-quality"] as const;
const scheduledVerificationFiles = [
  ...externalResearchContentVerificationFiles,
  ...localOnlyDocumentQualityFiles,
] as const;

const scheduledVerificationContracts: ReadonlyArray<{
  contract: VerificationWorkflowContract;
  file: string;
}> = [
  ...externalResearchContentVerificationFiles.map((file) => ({
    contract: contentVerificationWorkflowContract,
    file,
  })),
  ...localOnlyDocumentQualityFiles.map((file) => ({
    contract: documentQualityWorkflowContract,
    file,
  })),
];

function assertManifestMountContract(
  file: string,
  contract: VerificationWorkflowContract,
): void {
  const { agentSteps } = loadCompiledWorkflow(file);
  const promptPaths = inlineCodeValues(loadWorkflowPrompt(file));
  const manifestStep = stepByName(agentSteps, contract.prepareStepName);
  const manifestPath = String(
    object(manifestStep.env, `${file} manifest environment`)[
      contract.manifestEnv
    ],
  );
  const execution = stepByName(agentSteps, "Execute GitHub Copilot CLI");

  assert.match(
    String(manifestStep.run),
    new RegExp(contract.prepareCliPath.replaceAll(".", "\\."), "u"),
  );
  assert.equal(
    promptPaths.filter((path) => path === contract.manifestSandboxPath).length,
    1,
  );
  assert.ok(
    String(execution.run).includes(
      `${manifestPath}:${contract.manifestSandboxPath}:ro`,
    ),
  );
  for (const forbiddenPath of contract.forbiddenManifestPaths) {
    assert.equal(promptPaths.includes(forbiddenPath), false);
  }
}

function assertNoPnpmSteps(steps: unknown[], description: string): void {
  for (const candidate of steps) {
    const step = object(candidate, `${description} step`);
    const uses = typeof step.uses === "string" ? step.uses : "";
    const run = typeof step.run === "string" ? step.run : "";
    assert.doesNotMatch(uses, /pnpm\/action-setup/u);
    assert.doesNotMatch(run, /\bpnpm\b/u);
  }
}

function assertPublicationContract(
  file: string,
  contract: VerificationWorkflowContract,
): void {
  const { activation, agentSteps, jobs } = loadCompiledWorkflow(file);
  for (const forbiddenJob of contract.forbiddenJobNames) {
    assert.equal(forbiddenJob in jobs, false);
  }

  const promptChunks = promptContentChunks(activation, file);
  assert.equal(
    promptChunks.some((chunk) =>
      chunk.includes(
        "{{#runtime-import .github/workflows/shared/verification-history-and-emission.md}}",
      ),
    ),
    true,
    `${file} must import shared/verification-history-and-emission.md`,
  );

  const gate = object(jobs[contract.gateJobName], `${file} findings gate`);
  const gateSteps = array(gate.steps, `${file} findings gate steps`);
  const publisher = object(
    jobs[contract.publishJobName],
    `${file} findings publisher`,
  );
  const publisherSteps = array(
    publisher.steps,
    `${file} findings publisher steps`,
  );

  const manifestStep = stepByName(agentSteps, contract.prepareStepName);
  const manifestPath = String(
    object(manifestStep.env, `${file} manifest environment`)[
      contract.manifestEnv
    ],
  );
  const uploadStep = stepByName(agentSteps, "Upload trusted target manifest");
  const uploadInputs = object(uploadStep.with, `${file} upload inputs`);
  assert.equal(uploadInputs.name, contract.manifestArtifactName);
  assert.equal(uploadInputs.path, manifestPath);
  assert.ok(
    stepIndex(agentSteps, contract.prepareStepName) <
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
  assertNoPnpmSteps(gateSteps, `${file} findings gate`);
  const downloadInputs = object(
    stepByName(gateSteps, "Download Agent output and target manifest").with,
    `${file} download inputs`,
  );
  assert.equal("merge-multiple" in downloadInputs, false);
  assert.ok(String(downloadInputs.pattern).includes(String(uploadInputs.name)));
  const gateStep = stepByName(gateSteps, contract.gateStepName);
  assert.equal(
    object(gateStep.env, `${file} gate environment`)[
      contract.artifactDirectoryEnv
    ],
    downloadInputs.path,
  );
  assert.match(
    String(gateStep.run),
    new RegExp(contract.gateCliPath.replaceAll(".", "\\."), "u"),
  );

  assert.deepEqual(publisher.permissions, {
    contents: "read",
    issues: "write",
  });
  assertNoPnpmSteps(publisherSteps, `${file} findings publisher`);
  for (const dependency of ["agent", contract.gateJobName, "detection"]) {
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
    new RegExp(`needs\\.${contract.gateJobName}\\.result == 'success'`, "u"),
  );
  assert.match(String(publisher.if), /needs\.detection\.result == 'success'/u);
  assert.match(
    String(publisher.if),
    /needs\.detection\.outputs\.detection_success == 'true'/u,
  );
  const publisherStep = stepByName(publisherSteps, contract.publishStepName);
  assert.match(
    String(publisherStep.run),
    new RegExp(contract.publishCliPath.replaceAll(".", "\\."), "u"),
  );
  const publisherDownloadInputs = object(
    stepByName(publisherSteps, "Download Agent output and target manifest")
      .with,
    `${file} publisher download inputs`,
  );
  assert.equal("merge-multiple" in publisherDownloadInputs, false);
  assert.ok(
    String(publisherDownloadInputs.pattern).includes(String(uploadInputs.name)),
  );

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
  const updateInputs = object(
    updateFinding.inputs,
    `${file} update-finding inputs`,
  );
  assert.match(
    String(object(addInputs.finding_id, `${file} finding id`).description),
    /Reuse exactly this ID/u,
  );
  for (const [toolName, inputs] of [
    ["add-finding", addInputs],
    ["update-finding", updateInputs],
  ] as const) {
    const options = array(
      object(inputs.classification, `${file} ${toolName} classification`)
        .options,
      `${file} ${toolName} classification options`,
    );
    assert.deepEqual(options, contract.allowedClassifications);
    for (const forbidden of contract.forbiddenClassifications) {
      assert.equal(options.includes(forbidden), false);
    }
  }
  assert.ok(object(addInputs.finding, `${file} finding prose`).required);
  assert.deepEqual(
    Object.keys(updateInputs).sort(),
    Object.keys(addInputs).sort(),
  );
  assert.deepEqual(
    Object.keys(object(deleteFinding.inputs, `${file} delete-finding inputs`)),
    ["finding_id"],
  );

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

function assertFailureReportingContract(
  file: string,
  contract: VerificationWorkflowContract,
): void {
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
    contract.gateJobName,
    contract.publishJobName,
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
  assert.equal(failureEnvironment.GH_AW_MISSING_TOOL_REPORT_AS_FAILURE, "true");
  assert.equal(failureEnvironment.GH_AW_MISSING_DATA_REPORT_AS_FAILURE, "true");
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

describe("compiled Agent runtime boundaries", () => {
  it("preserves the local base runtime contract in every scheduled verification workflow", () => {
    for (const file of scheduledVerificationFiles) {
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
    for (const file of localOnlyDocumentQualityFiles) {
      assertLocalOnlyRuntimeIsolation(loadCompiledWorkflow(file));
    }
  });
});

describe("compiled verification publication boundaries", () => {
  it("mounts each workflow family's trusted manifest at the fixed sandbox path named in its prompt", () => {
    for (const { contract, file } of scheduledVerificationContracts) {
      assertManifestMountContract(file, contract);
    }
  });

  it("publishes findings only after canonical validation, threat detection, and scope-specific tool schemas", () => {
    for (const { contract, file } of scheduledVerificationContracts) {
      assertPublicationContract(file, contract);
    }
  });

  it("reports incomplete execution and failed repository jobs as workflow failures", () => {
    for (const { contract, file } of scheduledVerificationContracts) {
      assertFailureReportingContract(file, contract);
    }
  });
});

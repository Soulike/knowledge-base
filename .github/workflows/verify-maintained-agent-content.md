---
name: Verify maintained Agent content

strict: false
timeout-minutes: 60

on:
  schedule:
    - cron: "11 4 15 1,4,7,10 *"
  workflow_dispatch:

engine:
  id: copilot
  model: ${{ vars.CONTENT_VERIFICATION_MODEL || 'auto' }}
  args:
    - --allow-all-urls
    - --reasoning-effort
    - ${{ vars.CONTENT_VERIFICATION_REASONING_EFFORT }}

imports:
  - uses: shared/agentic-runtime.md
    with:
      reasoning_effort: ${{ vars.CONTENT_VERIFICATION_REASONING_EFFORT }}
      github_allowed_repos: all
  - shared/external-research-runtime.md
  - uses: shared/content-verification.md
    with:
      scope: maintained-agent-content

permissions:
  all: read
  copilot-requests: write

concurrency:
  group: content-verification-maintained-agent-content
  cancel-in-progress: false

pre-agent-steps:
  - name: Set up pnpm
    uses: pnpm/action-setup@v6
    with:
      version: latest
      cache: true
      cache_dependency_path: pnpm-lock.yaml

  - name: Install repository dependencies
    run: pnpm install --frozen-lockfile --ignore-scripts

  - name: Generate content verification target manifest
    env:
      CONTENT_VERIFICATION_SCOPE: maintained-agent-content
      CONTENT_VERIFICATION_TARGET_MANIFEST: ${{ runner.temp }}/gh-aw/content-verification-targets.json
    run: node .github/scripts/content-verification-cli/prepare-agentic.ts

post-steps:
  - name: Upload trusted target manifest
    if: always()
    uses: actions/upload-artifact@v7
    with:
      if-no-files-found: error
      name: content-verification-target-manifest
      path: ${{ runner.temp }}/gh-aw/content-verification-targets.json
---

# Verify maintained Agent content

At the exact revision named by
`/content-verification-targets.json`, verify every target in `reviewTargetIds`,
resolving its files from `targetCatalog`. The runner mounts this manifest
read-only inside the Agent sandbox from tracked files and the parsed Knowledge
Catalogs across every plugin registered in the
[Marketplace](.claude-plugin/marketplace.json) (starting from the base
[Knowledge Catalog](knowledge-base/plugins/knowledge-base/knowledge/index.md)).
Each selected target is one Skill bundle, shared reference, Agent instruction,
Agentic workflow source, or repository-owned prompt bundle. Preserve every exact
selected target `id` in all notes and safe outputs.

## Analysis phase

1. Read the root [repository instructions](AGENTS.md),
   [plugin authoring rules](knowledge-base/AGENTS.md), the target manifest, and
   every file in every selected target. Invoke `ask-kb` and applicable
   repository-maintenance and base-plugin Skills—including
   [maintain-knowledge-base](.agents/skills/maintain-knowledge-base/SKILL.md)
   and `workflow-maintain-agent-guidance`—in read-only assessment mode under
   this task contract, scrutinizing any Skill or standard independently when it
   is itself a selected target. Apply the
   [shared review criteria](.github/workflows/shared/content-verification.md#review-phase)
   and
   [evidence and completion rules](.github/workflows/shared/content-verification.md#evidence-access-and-completion).
2. For installed plugin Skills (Plugin entrypoints, Workflow Skills, Handbook
   Skills, and packaged domain Handbooks), verify responsibility modeling,
   selection triggers, directory and package routing, reading-lifecycle
   ownership, progressive disclosure, intra-package isolation, and behavioral
   proof directly against
   [plugin Skills and references](knowledge-base/AGENTS.md#skills-and-references),
   [Maintain a Skill](.agents/skills/maintain-knowledge-base/references/maintain-skill.md),
   [Agent Skill authoring](knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md),
   [Design selection triggers](knowledge-base/plugins/knowledge-base/references/agents/selection-triggers.md),
   and [repository architecture gates](AGENTS.md#repository-architecture).
   Challenge realistic invocation, routing, execution, failure, stopping, and
   output scenarios—including likely shortcuts or omitted responsibilities—and
   recheck current external tool, client, or API assumptions with external
   evidence when needed.
3. For
   [repository-maintenance workflows](GLOSSARY.md#repository-maintenance-workflow),
   verify each workflow against its declared task, dependency boundary, and
   one-way delegation contract in
   [repository architecture](AGENTS.md#repository-architecture). Inspect shared
   references (plugin-level references, `.agents/references/`, and shared
   Agentic workflow components) alongside their consuming Skills or workflows
   while attributing findings to the owning reference target.
4. For Agent instructions, Agentic workflow sources, and prompt bundles,
   reconstruct the intended decisions and outcomes and verify authority
   hierarchy, audience, triggers, routing, inputs, outputs, tools, runtime and
   security contracts, side effects, and complete file or import graphs.
5. Assess continued necessity, functional and routing correctness, and
   structural cohesion under the shared rules, keeping scenario reasoning
   distinct from observed execution. Record each current `modification-required`
   or `verification-inconclusive` finding with supporting evidence, the smallest
   coherent remediation, and acceptance criteria—leaving mechanical formatting
   and static link or schema errors to deterministic checks unless they expose a
   semantic defect. Retain repository paths and source URLs needed to evaluate
   every finding, including cited sources whose validity or accessibility is
   itself at issue.

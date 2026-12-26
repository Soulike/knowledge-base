---
name: Verify maintained Agent content

strict: false
timeout-minutes: 60

on:
  schedule:
    # Run once per UTC month so the calendar-based rotation visits every bucket.
    - cron: "11 4 15 * *"
  workflow_dispatch:
    inputs:
      batch:
        description: Batch to review (auto, 1-3, or all).
        type: string
        default: auto
        required: false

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
  job-discriminator: ${{ github.run_id }}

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
      CONTENT_VERIFICATION_BATCH: ${{ github.event.inputs.batch }}
      CONTENT_VERIFICATION_SCOPE: maintained-agent-content
      CONTENT_VERIFICATION_TARGET_MANIFEST: ${{ runner.temp }}/gh-aw/content-verification-targets.json
    run: node .github/scripts/content-verification/prepare-cli.ts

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

## Analysis phase

Read the target manifest at `/content-verification-targets.json`, the root
[repository instructions](AGENTS.md), and
[plugin authoring rules](knowledge-base/AGENTS.md). Follow the
[shared present-state review phase](.github/workflows/shared/content-verification.md#review-phase);
use [maintain-knowledge-base](.agents/skills/maintain-knowledge-base/SKILL.md)
and `workflow-maintain-agent-guidance` as read-only domain criteria. Apply
the [repository architecture gates](AGENTS.md#repository-architecture) and
these category checks within that review:

- **Installed plugin Skills and references:** Verify responsibility and
  selection, directory and package routing, reading-lifecycle ownership,
  intra-package isolation, and behavioral proof under
  [plugin Skills and references](knowledge-base/AGENTS.md#skills-and-references)
  and [Maintain a Skill](.agents/skills/maintain-knowledge-base/references/maintain-skill.md).
  Check for duplicated Knowledge authority and recheck external tool, client,
  or API assumptions needed to execute the guidance.
- **Repository-maintenance workflows and shared references:** Verify the
  declared task, dependency boundary, and one-way delegation. Inspect shared
  references with their consuming Skills or workflows and attribute defects to
  the owning reference target.
- **Agent instructions, Agentic workflow sources, and prompt bundles:**
  Verify instruction hierarchy and complete file or import graphs against
  their trigger, tool, runtime, security, and output contracts.

Across target kinds, use narrow headroom under the applicable
[Agent document size limits](AGENTS.md#agent-document-size-limits) as a cue to
check whether client truncation or missing progressive disclosure threatens
required behavior. Leave mechanical formatting and static link or schema
errors to deterministic checks unless they expose a semantic defect.

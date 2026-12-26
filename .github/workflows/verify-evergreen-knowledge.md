---
name: Verify evergreen Knowledge

strict: false
timeout-minutes: 60

on:
  schedule:
    # Run once per UTC month so the calendar-based rotation visits every bucket.
    - cron: "43 3 8 * *"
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
      scope: evergreen-knowledge

permissions:
  all: read
  copilot-requests: write

concurrency:
  group: content-verification-evergreen-knowledge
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
      CONTENT_VERIFICATION_SCOPE: evergreen-knowledge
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

# Verify evergreen Knowledge

## Analysis phase

Start with the read-only manifest at `/content-verification-targets.json` as
directed by the
[shared review phase](.github/workflows/shared/content-verification.md#review-phase).
For selected targets, read each owning plugin's Knowledge Catalog (for example,
the base [Knowledge Catalog](knowledge-base/plugins/knowledge-base/knowledge/index.md))
and apply the [plugin Knowledge rules](knowledge-base/AGENTS.md#knowledge)
with these category checks:

- Verify technical accuracy and check whether external evolution has introduced
  a volatile dependency requiring `time-sensitive` maintenance. Verify
  external facts when needed under the shared evidence rules.
- Verify each leaf's `evergreen` Knowledge Type classification, Scope and
  `When to update` truthfulness against its body, and same-plugin installed
  runtime routing from Plugin entrypoints, Workflow Skills, and Handbooks.

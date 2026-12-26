---
name: Verify time-sensitive Knowledge

strict: false
timeout-minutes: 60

on:
  schedule:
    # Run once in each UTC half-month; the second day starts bucket 2's window.
    - cron: "17 3 1,15 * *"
  workflow_dispatch:
    inputs:
      batch:
        description: Batch to review (auto, 1-2, or all).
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
      scope: time-sensitive-knowledge

permissions:
  all: read
  copilot-requests: write

concurrency:
  group: content-verification-time-sensitive-knowledge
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
      CONTENT_VERIFICATION_SCOPE: time-sensitive-knowledge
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

# Verify time-sensitive Knowledge

## Analysis phase

Read the target manifest at `/content-verification-targets.json`, the root
[repository instructions](AGENTS.md), the
[plugin Knowledge rules](knowledge-base/AGENTS.md#knowledge), and each owning
plugin's Knowledge Catalog (including the base
[Knowledge Catalog](knowledge-base/plugins/knowledge-base/knowledge/index.md)).
Follow the
[shared present-state review phase](.github/workflows/shared/content-verification.md#review-phase)
with these category checks:

- Recheck evolving platform behavior, upstream versions and guarantees, and
  product-specific empirical claims against current authoritative external
  evidence suited to their stated scope.
- Verify each leaf's `time-sensitive` Knowledge Type classification, Scope and
  `When to update` truthfulness against its body, and same-plugin installed
  runtime routing from Plugin entrypoints, Workflow Skills, and Handbooks.

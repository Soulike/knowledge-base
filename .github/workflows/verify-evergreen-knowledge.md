---
name: Verify evergreen Knowledge

strict: false
timeout-minutes: 60

on:
  schedule:
    - cron: "43 3 8 1,4,7,10 *"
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
      scope: evergreen-knowledge

permissions:
  all: read
  copilot-requests: write

concurrency:
  group: content-verification-evergreen-knowledge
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
      CONTENT_VERIFICATION_SCOPE: evergreen-knowledge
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

# Verify evergreen Knowledge

At the exact revision named by
`/content-verification-targets.json`, verify every target in `reviewTargetIds`,
resolving its files from `targetCatalog`. The runner mounts this manifest
read-only inside the Agent sandbox from tracked files and the parsed Knowledge
Catalogs across every plugin registered in the
[Marketplace](.claude-plugin/marketplace.json) (starting from the base
[Knowledge Catalog](knowledge-base/plugins/knowledge-base/knowledge/index.md)).
Treat every selected target independently and preserve its exact `id` in all
notes and safe outputs.

## Analysis phase

1. Read the root [repository instructions](AGENTS.md),
   [plugin Knowledge rules](knowledge-base/AGENTS.md#knowledge), each owning
   plugin's Knowledge Catalog (including the base
   [Knowledge Catalog](knowledge-base/plugins/knowledge-base/knowledge/index.md)),
   the target manifest, and every selected target file. Apply the
   [shared review criteria](.github/workflows/shared/content-verification.md#review-phase)
   and
   [evidence and completion rules](.github/workflows/shared/content-verification.md#evidence-access-and-completion).
2. Evaluate each target's technical soundness, reasoning, assumptions,
   applicability, internal consistency, and practical recommendations using
   representative situations and counterexamples. Check whether external
   evolution has introduced a volatile dependency requiring `time-sensitive`
   maintenance, verifying external facts when needed under the shared evidence
   rules.
3. Verify each leaf's `evergreen` Knowledge Type classification, continued
   necessity, Scope and `When to update` truthfulness against its body, and
   same-plugin installed runtime routing from Plugin entrypoints, Workflow
   Skills, and Handbooks under
   [plugin Knowledge rules](knowledge-base/AGENTS.md#knowledge) (tracing actual
   selecting conditions and complete-file or context-sufficient-section routes).
4. Record each current `modification-required` or `verification-inconclusive`
   finding under the shared rules, retaining repository paths and source URLs
   needed to evaluate every finding, including cited sources whose validity or
   accessibility is itself at issue.

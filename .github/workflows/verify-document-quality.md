---
name: Verify document quality

timeout-minutes: 60

on:
  schedule:
    - cron: "23 21 * * 5"
  workflow_dispatch:
    inputs:
      mode:
        description: Target selection mode (changed evaluates Git history; all sweeps the entire catalog).
        type: choice
        options:
          - changed
          - all
        default: changed
        required: false
      since:
        description: Optional lookback window in positive integer days (default 8; only valid with mode=changed and without base_ref).
        type: string
        default: ""
        required: false
      base_ref:
        description: Optional ancestor Git ref or commit SHA for base_ref..HEAD selection (only valid with mode=changed and without since).
        type: string
        default: ""
        required: false

checkout:
  fetch-depth: 0

engine:
  id: copilot
  model: ${{ vars.CONTENT_VERIFICATION_MODEL || 'auto' }}
  args:
    - --reasoning-effort
    - ${{ vars.CONTENT_VERIFICATION_REASONING_EFFORT }}

imports:
  - uses: shared/agentic-runtime.md
    with:
      reasoning_effort: ${{ vars.CONTENT_VERIFICATION_REASONING_EFFORT }}
  - uses: shared/content-verification.md
    with:
      scope: document-quality

permissions:
  all: read
  copilot-requests: write

concurrency:
  group: content-verification-document-quality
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
      CONTENT_VERIFICATION_SCOPE: document-quality
      CONTENT_VERIFICATION_TARGET_MANIFEST: ${{ runner.temp }}/gh-aw/content-verification-targets.json
      CONTENT_VERIFICATION_SELECTION_MODE: ${{ github.event.inputs.mode }}
      CONTENT_VERIFICATION_SINCE_DAYS: ${{ github.event.inputs.since }}
      CONTENT_VERIFICATION_BASE_REF: ${{ github.event.inputs.base_ref }}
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

# Verify document quality

At the exact revision named by `/content-verification-targets.json`, audit the
document quality and cross-revision coherence of every target in
`reviewTargetIds`, resolving each target's complete file bundle from
`targetCatalog`. The runner mounts this manifest read-only inside the Agent
sandbox with `selection` metadata describing how `reviewTargetIds` was selected
(plus `targetChanges` with `changedFiles`, `commitCount`, and recent `commits`
when `selection.mode` is `changed`, and omitted for full-catalog `mode: "all"`
sweeps). Preserve every exact selected target `id` in all notes and safe
outputs.

## Empty-window fast path

Inspect the target manifest first. When `reviewTargetIds` is empty (`[]`), stop
immediately without reading repository targets or querying GitHub issue history
and call `noop` once as the sole safe output explaining that no verification
targets changed in the selected window (`selection`).

## Analysis phase

1. Read the root [repository instructions](AGENTS.md) and invoke the installed
   `ask-kb` Plugin entrypoint in **read-only assessment mode** under
   [shared runtime boundaries](.github/workflows/shared/agentic-runtime.md#shared-runtime-boundaries).
   Let `ask-kb` and the active repository instructions (which take precedence over
   supplemental Skills) dynamically select every matching Workflow Skill,
   Handbook, repository-maintenance workflow, and installed review-reference
   Skill (`codebase-design`, `tdd`, `writing-for-agents`) for the reviewed
   target kinds rather than applying a static checklist. Keep the checkout
   unchanged, do not request user input, and scrutinize any Skill, reference, or
   authoring standard independently when it is itself in `reviewTargetIds`.
2. Stay strictly within this workflow's local-only document-quality boundary:
   inspect only the checked-out repository, local Git history, and this
   repository's read-only GitHub issue history (during the history phase). Apply
   loaded Skills solely as local document-quality and structural criteria—skip
   any external web-research or runtime-verification procedures they describe,
   and omit suspected defects whose validity depends on unverified external
   facts rather than emitting `verification-inconclusive`. Do not fetch external
   web pages, read other repositories, or audit external factual or dependency
   freshness or runtime tool and behavioral contracts; those responsibilities
   belong to the time-sensitive Knowledge, evergreen Knowledge, and maintained
   Agent content workflows.
3. Read every file in each selected target bundle in `reviewTargetIds` together
   with the surrounding consumers, routes, or sibling documents needed to judge
   present-state clarity, organization, authority ownership, and cross-file
   duplication. Apply the
   [shared review criteria](.github/workflows/shared/content-verification.md#review-phase)
   and
   [evidence and completion rules](.github/workflows/shared/content-verification.md#evidence-access-and-completion).
4. Use local Git history (`git log`, `git diff`) alongside `selection` and
   `targetChanges` as diagnostic context for iterative document decay across
   revisions—allocating deeper historical inspection to heavily churned targets
   while still evaluating every selected target as one complete present-state
   document rather than only a narrow diff.
5. Record every actionable document-quality defect strictly as
   `modification-required` under the
   [shared finding event rules](.github/workflows/shared/content-verification.md#finding-events)
   and compare active findings against this repository's issue history under
   the
   [shared history rules](.github/workflows/shared/content-verification.md#history-phase).
   Report internal contradictions within a document or across related targets
   as `modification-required`, stating the conflicting passages, why they
   conflict, and the maintainer choice or smallest coherent resolution
   required. Never emit `verification-inconclusive`; the
   [finding reducer](.github/scripts/content-verification-contract/finding-events.ts)
   rejects it for `document-quality`. Leave mechanical formatting, link syntax,
   and static schema checks to deterministic validation unless they expose a
   semantic or structural defect. Call `report_incomplete` if a required target,
   manifest, or local Git history needed for the review remains unavailable
   after recovery attempts.

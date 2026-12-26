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
        description: Optional first-parent ancestor Git ref or commit SHA for base_ref..HEAD selection (only valid with mode=changed and without since).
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
  - shared/verification-history-and-emission.md

permissions:
  all: read
  copilot-requests: write

concurrency:
  group: verify-document-quality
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

  - name: Generate document quality target manifest
    env:
      DOCUMENT_QUALITY_TARGET_MANIFEST: ${{ runner.temp }}/gh-aw/document-quality-targets.json
      DOCUMENT_QUALITY_SELECTION_MODE: ${{ github.event.inputs.mode }}
      DOCUMENT_QUALITY_SINCE_DAYS: ${{ github.event.inputs.since }}
      DOCUMENT_QUALITY_BASE_REF: ${{ github.event.inputs.base_ref }}
    run: node .github/scripts/document-quality/prepare-cli.ts

post-steps:
  - name: Upload trusted target manifest
    if: always()
    uses: actions/upload-artifact@v7
    with:
      if-no-files-found: error
      name: document-quality-target-manifest
      path: ${{ runner.temp }}/gh-aw/document-quality-targets.json

sandbox:
  agent:
    mounts:
      - "${{ runner.temp }}/gh-aw/document-quality-targets.json:/document-quality-targets.json:ro"

jobs:
  document_quality_gate:
    name: Document quality gate
    needs:
      - agent
    if: always()
    runs-on: ubuntu-latest
    permissions:
      contents: read
    steps:
      - name: Check out the verified revision
        uses: actions/checkout@v7
        with:
          persist-credentials: false
          ref: ${{ github.sha }}

      - name: Set up Node.js
        uses: actions/setup-node@v7
        with:
          node-version: "lts/*"

      - name: Download Agent output and target manifest
        uses: actions/download-artifact@v8
        with:
          path: ${{ runner.temp }}/document-quality-gate
          pattern: "{agent,agent-output-fallback,document-quality-target-manifest}"

      - name: Enforce document quality findings
        env:
          DOCUMENT_QUALITY_AGENT_RESULT: ${{ needs.agent.result }}
          DOCUMENT_QUALITY_ARTIFACT_DIRECTORY: ${{ runner.temp }}/document-quality-gate
          DOCUMENT_QUALITY_EXPECTED_REVISION: ${{ github.sha }}
        run: node .github/scripts/document-quality/gate-cli.ts

  document_quality_publish:
    name: Publish document quality findings
    needs:
      - agent
      - document_quality_gate
      - detection
    if: needs.agent.result == 'success' && needs.document_quality_gate.result == 'success' && needs.detection.result == 'success'
    runs-on: ubuntu-latest
    permissions:
      contents: read
      issues: write
    steps:
      - name: Check out the verified revision
        uses: actions/checkout@v7
        with:
          persist-credentials: false
          ref: ${{ github.sha }}

      - name: Set up Node.js
        uses: actions/setup-node@v7
        with:
          node-version: "lts/*"

      - name: Download Agent output and target manifest
        uses: actions/download-artifact@v8
        with:
          path: ${{ runner.temp }}/document-quality-publish
          pattern: "{agent,agent-output-fallback,document-quality-target-manifest}"

      - name: Publish document quality findings
        env:
          DOCUMENT_QUALITY_AGENT_RESULT: ${{ needs.agent.result }}
          DOCUMENT_QUALITY_ARTIFACT_DIRECTORY: ${{ runner.temp }}/document-quality-publish
          DOCUMENT_QUALITY_EXPECTED_REVISION: ${{ github.sha }}
          DOCUMENT_QUALITY_RUN_URL: ${{ github.server_url }}/${{ github.repository }}/actions/runs/${{ github.run_id }}
          GITHUB_TOKEN: ${{ github.token }}
        run: node .github/scripts/document-quality/publish-cli.ts

safe-outputs:
  report-failure-as-issue: true
  report-failed-jobs: true
  noop:
    max: 1
    report-as-issue: false
  jobs:
    add-finding:
      description: Add one verified document-quality finding after completing both the review and issue-history comparison phases.
      max: 100
      runs-on: ubuntu-latest
      permissions:
        contents: read
      inputs:
        finding_id:
          description: Run-local identifier, at most 120 UTF-16 code units. Start with a letter or number; use only letters, numbers, dots, underscores, or hyphens. Reuse exactly this ID in later update_finding or delete_finding calls.
          required: true
          type: string
        target_id:
          description: Primary target id from the manifest reviewTargetIds subset.
          required: true
          type: string
        classification:
          description: Required modification classification for an established document-quality finding.
          required: true
          type: choice
          options: [modification-required]
        finding:
          description: Non-empty free-form Markdown, at most 12000 UTF-16 code units, describing one coherent finding and the evidence or reasoning needed to act on it.
          required: true
          type: string
        related_target_ids:
          description: Optional comma-separated target ids from the manifest catalog affected by the same coherent remediation. Omit when none; do not pass an empty string or JSON.
          required: false
          type: string
      steps:
        - name: Record add-finding events
          run: ":"
    update-finding:
      description: Fully replace one active finding added earlier in this run.
      max: 100
      runs-on: ubuntu-latest
      permissions:
        contents: read
      inputs:
        finding_id:
          description: Exact run-local identifier chosen in the earlier add_finding call.
          required: true
          type: string
        target_id:
          description: Complete replacement primary target id from the manifest reviewTargetIds subset.
          required: true
          type: string
        classification:
          description: Complete replacement classification for the finding.
          required: true
          type: choice
          options: [modification-required]
        finding:
          description: Complete replacement non-empty free-form Markdown for the finding, at most 12000 UTF-16 code units.
          required: true
          type: string
        related_target_ids:
          description: Complete replacement comma-separated related target ids from the manifest catalog. Omit when none; do not pass an empty string or JSON.
          required: false
          type: string
      steps:
        - name: Record update-finding events
          run: ":"
    delete-finding:
      description: Delete one active finding after review or issue history shows that it should not be published.
      max: 100
      runs-on: ubuntu-latest
      permissions:
        contents: read
      inputs:
        finding_id:
          description: Exact run-local identifier chosen in the earlier add_finding call.
          required: true
          type: string
      steps:
        - name: Record delete-finding events
          run: ":"
  report-missing-tool:
    create-issue: false
  report-missing-data:
    create-issue: false
  report-incomplete:
    create-issue: false
---

# Verify document quality

Read the read-only target manifest at `/document-quality-targets.json` and audit
the present-state document quality and cross-revision coherence of every
selected [verification target](GLOSSARY.md#verification-target) at its pinned
revision. Every finding's primary `target_id` must name one of the manifest's
selected review targets, and any `related_target_ids` must name other targets
from the manifest's target catalog, preserving exact target IDs.

## Empty-window fast path

Inspect the target manifest first. When it selects no targets for review, stop
immediately without reading repository targets or querying GitHub issue history,
and call `noop` once as the sole safe output explaining why no review was
needed.

## Review phase

1. Verify that the checked-out commit matches the manifest's `revision`. Resolve
   `reviewTargetIds` against `targetCatalog` to give the reviewer every file in
   every selected target at that revision. Use only the checked-out repository
   and local Git history as review evidence, and this repository's read-only
   GitHub issue history during the history phase. Do not fetch external web
   pages, read other repositories, or execute reviewed artifacts. The review
   covers local document quality and structure, not technical correctness,
   external factual or dependency freshness, or runtime and behavioral
   verification.
2. Read the root [repository instructions](AGENTS.md) and invoke the installed
   [`ask-kb`](knowledge-base/plugins/knowledge-base/skills/ask-kb/SKILL.md)
   Plugin entrypoint in **read-only assessment mode**. Under `ask-kb`, use
   [`workflow-review-files`](knowledge-base/plugins/knowledge-base/skills/workflow-review-files/SKILL.md)
   as the primary reviewer for the manifest scope. Follow its present-state
   methodology and applicable review checklists, including documentation and
   Agent guidance, within this workflow's evidence and output boundaries.
3. Apply the [repository architecture](AGENTS.md#repository-architecture) and
   dependency boundaries to document structure and ownership. Treat narrow
   headroom under the applicable [UTF-8 size ceilings](AGENTS.md#agent-document-size-limits)
   as a signal for deeper document review. Use manifest change context and,
   when useful, local Git history to diagnose iterative decay across revisions,
   especially in heavily churned targets. Judge each complete selected target
   at the pinned revision; history is diagnostic context, not review scope.
4. Keep each confirmed in-scope finding and its locked severity through
   consolidation, including when collecting delegated review reports. Carry
   the findings into history comparison before emitting any safe outputs.

## Failure recovery

Diagnose and recover local inspection or tool failures before treating a
required target, manifest, local Git history, or capability as unavailable: fix
mistaken paths, parameters, or queries, retry transient errors, and use
available read-only equivalents within existing permissions and integrity
policy. A delegated subagent's blocked attempt is evidence for the main Agent to
assess and recover.

Call `report_incomplete` once—naming the unfinished responsibility, observed
blocker, and recovery attempted—only when a required target, manifest, or local
Git history needed for review is genuinely missing or unreadable, the revision
mismatches, a required capability remains unavailable after recovery, or the
review or history phase cannot finish. Recording `report_incomplete`,
`report_missing_tool`, or `report_missing_data` rejects all findings and fails
the workflow without publishing content issues.

## History and finding emission

After completing the review phase, apply the imported
[shared history phase](.github/workflows/shared/verification-history-and-emission.md#history-phase)
and
[shared finding-emission rules](.github/workflows/shared/verification-history-and-emission.md#finding-events)
included in this prompt. Emit every confirmed in-scope
[verification finding](GLOSSARY.md#verification-finding) retained after history
comparison as `modification-required`, regardless of severity. In the `finding`
Markdown, include its confirmed severity (`High`, `Medium`, `Low`, or `Nit`),
the supporting evidence, the smallest coherent remediation, and observable
acceptance criteria. Preserve the severity label in any replacement Markdown
sent via `update_finding`. Use only the caller's safe-output format, without a
separate review verdict or report.

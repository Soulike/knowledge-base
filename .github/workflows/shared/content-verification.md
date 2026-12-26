---
imports:
  - verification-history-and-emission.md

import-schema:
  scope:
    type: choice
    options:
      - evergreen-knowledge
      - maintained-agent-content
      - time-sensitive-knowledge
    required: true

jobs:
  content_verification_gate:
    name: Content verification gate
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
          path: ${{ runner.temp }}/content-verification-gate
          pattern: "{agent,agent-output-fallback,content-verification-target-manifest}"

      - name: Enforce content verification findings
        env:
          CONTENT_VERIFICATION_AGENT_RESULT: ${{ needs.agent.result }}
          CONTENT_VERIFICATION_ARTIFACT_DIRECTORY: ${{ runner.temp }}/content-verification-gate
          CONTENT_VERIFICATION_EXPECTED_REVISION: ${{ github.sha }}
          CONTENT_VERIFICATION_SCOPE: ${{ github.aw.import-inputs.scope }}
        run: node .github/scripts/content-verification/gate-cli.ts

  content_verification_publish:
    name: Publish content verification findings
    needs:
      - agent
      - content_verification_gate
      - detection
    if: needs.agent.result == 'success' && needs.content_verification_gate.result == 'success' && needs.detection.result == 'success'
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
          path: ${{ runner.temp }}/content-verification-publish
          pattern: "{agent,agent-output-fallback,content-verification-target-manifest}"

      - name: Publish content verification findings
        env:
          CONTENT_VERIFICATION_AGENT_RESULT: ${{ needs.agent.result }}
          CONTENT_VERIFICATION_ARTIFACT_DIRECTORY: ${{ runner.temp }}/content-verification-publish
          CONTENT_VERIFICATION_EXPECTED_REVISION: ${{ github.sha }}
          CONTENT_VERIFICATION_RUN_URL: ${{ github.server_url }}/${{ github.repository }}/actions/runs/${{ github.run_id }}
          CONTENT_VERIFICATION_SCOPE: ${{ github.aw.import-inputs.scope }}
          GITHUB_TOKEN: ${{ github.token }}
        run: node .github/scripts/content-verification/publish-cli.ts

sandbox:
  agent:
    mounts:
      - "${{ runner.temp }}/gh-aw/content-verification-targets.json:/content-verification-targets.json:ro"

safe-outputs:
  report-failure-as-issue: true
  report-failed-jobs: true
  noop:
    max: 1
    report-as-issue: false
  jobs:
    add-finding:
      description: Add one verified content-verification finding after completing both the review and issue-history comparison phases.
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
          description: Whether current evidence establishes a required modification or leaves verification inconclusive.
          required: true
          type: choice
          options: [modification-required, verification-inconclusive]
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
          options: [modification-required, verification-inconclusive]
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

## Shared content-verification contract

Verify the target manifest's pinned revision matches the checkout. The
manifest binds the full repository catalog of canonical
[verification targets](GLOSSARY.md#verification-target) and the selected review
subset to that revision. Preserve exact target IDs in notes and safe outputs:
each primary `target_id` must name a selected review target, and
`related_target_ids` must name other targets from the manifest's catalog.

### Review phase

Review factual accuracy, external freshness, and functional or routing
contracts, including optional technical improvements within those dimensions.
Include wording defects only when they directly obscure or contradict a
technical fact or contract. Leave general prose polish and
cross-revision iterative-decay auditing to
[Verify document quality](.github/workflows/verify-document-quality.md).

Start with the installed
[`ask-kb`](knowledge-base/plugins/knowledge-base/skills/ask-kb/SKILL.md) Plugin
entrypoint. Use its Workflow directory to activate
[`workflow-review-files`](knowledge-base/plugins/knowledge-base/skills/workflow-review-files/SKILL.md)
as the primary reviewer in read-only assessment mode. Pass it the manifest's
selected targets at the pinned revision, the category's review dimension and
checks, the runtime's evidence permissions, and this caller's output contract.
Use that review Workflow for direct and delegated inspection under the
[shared coordinator and subagent rules](.github/workflows/shared/agentic-runtime.md#coordinator-and-subagent-delegation).
Read every file in each selected target completely without sampling. Have
delegated reviewers include confirmed severities in their findings for
main-Agent verification. Carry the final locked findings and severities into
history comparison.

Apply
[Assess contribution scope](knowledge-base/plugins/knowledge-base/references/agents/contribution-scope-assessment.md)
to test each primary target's Scope, owned responsibility, declared routes, and
continued necessity against supported reader needs. Trace each installed
consumer's actual selecting condition or step to a complete file or
context-sufficient section. Catalog membership and static reachability do not
establish observed Agent selection, reading, or application.

### Evidence access and completion

Classify each [verification finding](GLOSSARY.md#verification-finding) as:

- `modification-required` for a confirmed in-scope review finding with a
  coherent correction and observable acceptance criteria; or
- `verification-inconclusive` when investigation leaves a material claim or
  citation unresolved, stating the concrete impact on readers and what would
  resolve the uncertainty without inventing a rewrite from uncertainty alone.

Follow the runtime's
[external-source retrieval order](.github/workflows/shared/external-research-runtime.md#external-source-retrieval)
and check suitable alternative evidence before treating a remote source as
inaccessible. Report an invalid or inaccessible cited source even when other
evidence supports the content, distinguishing an established broken or
misleading citation from an access limitation in this run and stating the
affected claims or citations, source URLs, observed failures and attempted
retrieval methods, corroboration, and what would resolve the uncertainty. Scope
the finding to what remains broken or unresolved without prescribing a content
rewrite from an access failure alone. Classify external source-access limits as
[`verification-inconclusive`](GLOSSARY.md#verification-inconclusive); continue
reviewing remaining targets and comparing issue history without calling
`report_incomplete`, `report_missing_tool`, or `report_missing_data` solely for
external access failures.

Diagnose and recover local inspection or tool failures before treating a
required target, manifest, or capability as unavailable: fix mistaken paths,
parameters, or queries, retry transient errors, and use available read-only
equivalents within existing permissions and integrity policy. A delegated
subagent's blocked attempt is evidence for the main Agent to assess and recover.

Call `report_incomplete` once—naming the unfinished responsibility, observed
blocker, and recovery attempted—only when a required target or manifest is
genuinely missing or unreadable, the revision mismatches, a required capability
remains unavailable after recovery, or the review or history phase cannot
finish. Recording `report_incomplete`, `report_missing_tool`, or
`report_missing_data` rejects all findings and fails the workflow without
publishing content issues.

### History and finding emission

After completing the review phase, apply the imported
[shared history phase](.github/workflows/shared/verification-history-and-emission.md#history-phase)
and
[shared finding-emission rules](.github/workflows/shared/verification-history-and-emission.md#finding-events)
included in this prompt. Deliver the result only through this caller's safe
outputs, without a local review report or merge verdict.

Emit every confirmed in-scope finding that survives history comparison as
`modification-required`, regardless of severity. Record its locked `High`,
`Medium`, `Low`, or `Nit` label explicitly inside the `finding` Markdown,
including in any replacement. Use `verification-inconclusive` for unresolved
claims or citations per [Evidence access and completion](#evidence-access-and-completion).

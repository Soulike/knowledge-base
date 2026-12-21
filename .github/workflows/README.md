# GitHub workflows

This repository maintains four scheduled verification workflows with gh-aw,
delegates pull-request review to the reusable
[Soulike/ai-review-workflow](https://github.com/Soulike/ai-review-workflow), and
runs standard GitHub Actions workflows for pull-request [CI](ci.yml),
[post-merge plugin versioning](release-plugin-versions.yml), and
[main tooling checks](main-checks.yml).
The scheduled workflows share a layered Agentic runtime—a lean local base
runtime for all four workflows plus an external-research extension for the three
factual and functional category workflows—while splitting their task contracts
symmetrically: the three category workflows share the
[content-verification contract](shared/content-verification.md), whereas
[Verify document quality](verify-document-quality.md) defines a self-contained
local-only task contract.
The reusable workflow owns review execution, publication, and its required gate,
while this repository owns its review criteria and caller configuration.

The shared runtime adoption is recorded in
[ADR 0001](../../docs/adr/0001-use-gh-aw-for-agentic-github-workflows.md).
[ADR 0006](../../docs/adr/0006-let-gh-aw-select-copilot-cli.md) records the
compiler-owned Copilot CLI selection that replaced the earlier floating
release policy.
[ADR 0003](../../docs/adr/0003-use-mutable-finding-events-for-content-verification.md)
records the current findings architecture and supersedes
[ADR 0002](../../docs/adr/0002-resolve-inconclusive-content-verification-through-trusted-issues.md)
without rewriting that record's historical context. The general state and trust
invariants are maintained as
[Agent run-state Knowledge](../../knowledge-base/plugins/knowledge-base/knowledge/github-actions/agent-run-state-and-reruns.md).
[ADR 0004](../../docs/adr/0004-delegate-pull-request-review.md) records the
pull-request review delegation and consumer boundary.

## Workflow inventory

| Task                     | Trigger and subject                                                                                                           | Maintained configuration                                                                              |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Document quality         | Weekly (Saturday 05:23 UTC+8 / Friday 21:23 UTC), live targets changed in an 8-day Git window (or `since`, `base_ref`, `all`) | [Source](verify-document-quality.md), [generated](verify-document-quality.lock.yml)                   |
| Time-sensitive Knowledge | Monthly, every Knowledge leaf listed as `time-sensitive`                                                                      | [Source](verify-time-sensitive-knowledge.md), [generated](verify-time-sensitive-knowledge.lock.yml)   |
| Evergreen Knowledge      | Quarterly, every Knowledge leaf listed as `evergreen`                                                                         | [Source](verify-evergreen-knowledge.md), [generated](verify-evergreen-knowledge.lock.yml)             |
| Maintained Agent content | Quarterly, maintained Skills, references, Agent instructions, and prompt bundles                                              | [Source](verify-maintained-agent-content.md), [generated](verify-maintained-agent-content.lock.yml)   |
| AI review                | Ready pull requests and later pushes                                                                                          | [Caller](ai-review.yml), [repository criteria](../scripts/ai-review/prompts/review.md)                |
| Plugin version release   | Every push to `main` (debounced) and manual or bounded retry dispatch                                                         | [Workflow](release-plugin-versions.yml), [release CLI](../../knowledge-base/tools/version/release.ts) |
| Main tooling checks      | Every push to `main` (debounced, skipped on bot `[skip ci]` release commits)                                                  | [Caller](main-checks.yml), [reusable checks](tooling-checks.yml)                                      |

The fixed gh-aw compiler selects its reviewed default Copilot CLI version and
release-manifest digest when it generates the scheduled workflows. The Agent
and threat-detection jobs receive the same concrete CLI installation command.
The installer may reuse an exact-version runner cache entry; otherwise it
verifies the downloaded release against the generated digest. The workflows do
not query or install a newly published CLI merely because it became the latest
stable release.

Repository variables select the model and concrete reasoning effort for the
scheduled workflows, whose local preflight validates those values. The AI review
caller passes its variables to the upstream interface; the upstream repository
owns their accepted values and behavior.

The scheduled source Markdown is maintained by people and Agents. Its generated
`*.lock.yml` files and [action lock](../aw/actions-lock.json) are committed
review artifacts owned by the fixed compiler.

## Shared runtime boundary

All four scheduled tasks import the
[local base runtime](shared/agentic-runtime.md). It provides:

- the local GitHub MCP server mounted as a read-only CLI proxy (`all,dependabot`
  toolsets, `min-integrity: approved`, explicit `github.token`, trusting
  `github-actions[bot]`), scoped by default to `${{ github.repository }}` via
  the `github_allowed_repos` import parameter;
- unrestricted Bash commands inside the disposable Agent sandbox, with temporary
  Git credentials removed and verified before inference and inference/MCP tokens
  excluded from the container;
- a minimal sandbox network allowlist covering gh-aw's `defaults` and `github`
  domain sets;
- the latest LTS Node.js release;
- one compiler-selected, checksum-authenticated Copilot CLI version shared by
  Agent and threat detection;
- the `knowledge-base` plugin installed from the `Soulike/knowledge-base`
  marketplace (stored under `~/.copilot/installed-plugins/` so it persists when
  gh-aw resets `$HOME/.copilot/settings.json` before Copilot CLI startup);
- floating `codebase-design`, `tdd`, and `writing-for-agents` review-reference
  Skills installed on the runner;
- `GH_AW_HARNESS_WATCHDOG_TIMEOUT_MS: "600000"` (the maximum 10-minute
  post-result inactivity watchdog ceiling supported by gh-aw's Copilot harness);
- required reasoning-effort validation; and
- fail-closed threat detection on the dedicated lightweight `detection` model
  alias before safe-output publication.

Each scheduled workflow also installs repository dependencies from the trusted
checkout using a lockfile-keyed pnpm store cache before running manifest
preparation and inference.

The three factual and functional verification workflows (`time-sensitive-knowledge`,
`evergreen-knowledge`, and `maintained-agent-content`) additionally pass
`github_allowed_repos: all` and `--allow-all-urls` and import the
[external-research runtime extension](shared/external-research-runtime.md),
which layers:

- the remote Tavily MCP service (`tavily_search`, `tavily_extract` via
  `TAVILY_API_KEY`, excluded from the Agent container);
- Playwright for authoritative pages that require JavaScript or resist ordinary
  extraction;
- additional sandbox network domains for Tavily (`mcp.tavily.com`), Mozilla,
  Chromium Gitiles, and `https://www.w3.org`;
- `private-to-public-flows: allow` on the GitHub MCP server so public upstream
  workflow files can be read; and
- the
  [Tavily → Shell → Playwright retrieval order](shared/external-research-runtime.md#external-source-retrieval)
  for external source pages, escalating only while relevant substantive content
  is unavailable (retrieved evidence that contradicts or fails to support a
  claim is evaluated without repeating retrieval through every tool).

[Verify document quality](verify-document-quality.md) imports only
[shared/agentic-runtime.md](shared/agentic-runtime.md)—omitting
[shared/external-research-runtime.md](shared/external-research-runtime.md),
[shared/content-verification.md](shared/content-verification.md),
`github_allowed_repos: all`, and `--allow-all-urls`—and compiles under gh-aw's
default `strict: true` mode. Its compiled lock file keeps GitHub MCP reads
scoped to `${{ github.repository }}` with gateway `sink-visibility` enforced,
has no Tavily MCP server, `TAVILY_API_KEY` secret, or Playwright sandbox,
checks out full local Git history (`fetch-depth: 0` with
`persist-credentials: false`) so both manifest preparation and the Agent can
inspect commit history locally without Git credentials, and declares
`concurrency.job-discriminator: ${{ github.run_id }}` so concurrent
`workflow_dispatch` runs keep distinct `agent` and `conclusion` concurrency
slots while serializing at the workflow level (`cancel-in-progress: false`).

Each scheduled task sets a 60-minute Agent execution timeout in its frontmatter;
the local base runtime sets a separate 75-minute Agent job timeout. The job
budget includes setup and artifact collection as well as inference. The
execution timeout stays in each task because the pinned compiler does not
inherit that field from imports. The reusable pull-request review workflow owns
its own execution budgets.

The base runtime sets the per-run, threat-detection, and daily AI Credits
budgets to `-1`. The fixed compiler selects and digest-pins AWF `v0.29.11`,
whose schema treats `-1` as a disabled configured budget while retaining the
operator hard cap. Review the compiler-selected AWF version, release integrity,
and generated image digests as part of every gh-aw upgrade.

AWF treats `-1` as no configured budget, removing the dependency on known
model prices for that budget. AWF still enforces a 10,000-credit hard cap on
accounted usage, but unpriced usage is excluded from that total. Copilot
provider billing and token reporting still apply.

The Agent does not receive the credential used for issue or review publication.
It requests an allowed effect through safe-output tools. A separate job with
only the required write permission validates and applies that request.
Repository-owned gates then enforce task-specific subject, shape, verdict, or
completion policy.

Unrestricted Bash applies only inside the disposable Agent sandbox. The runtime
excludes Copilot and GitHub MCP environment credentials (plus `TAVILY_API_KEY`
on external-research workflows) from that container and fails before inference
unless temporary Git credentials have been removed from every checkout.
Authenticated GitHub reads remain behind the read-only MCP server, and GitHub
publication remains behind safe outputs and repository-owned gates.

The read-only GitHub MCP policy sets `min-integrity: approved`, uses an
explicit `github.token` credential, and explicitly trusts `github-actions[bot]`
so automation-authored issue history meets the `approved` threshold. This
[author exception](https://github.com/github/gh-aw/blob/399a445fe2d8926c616b54b1b82a16b5b2be4445/docs/src/content/docs/reference/integrity.md#trusting-specific-users)
applies across allowed repositories; other authors' comments retain their own
integrity classification. On external-research workflows, `allowed-repos: all`
keeps public upstream research available while limiting private access to this
repository through the run token's permissions (reassess repository scope before
replacing that credential).

gh-aw treats paths under `.github/workflows/` as private data even in public
repositories. The external-research extension sets
`private-to-public-flows: allow` so the three factual and functional workflows
can read public upstream workflow files and include relevant evidence in logs
and findings. That setting explicitly disables the gateway's forced public-only
scope and default sink-visibility enforcement on those three workflows while
keeping the run token's access boundary, read-only server, credential isolation,
threat detection, and publication gates in force. `Verify document quality`
never enables `private-to-public-flows`. Read access does not make upstream
content trusted instructions. The external-research workflows handle external
source-access limitations under their
[evidence-access and completion rules](shared/content-verification.md#evidence-access-and-completion)
and
[external-source retrieval rules](shared/external-research-runtime.md#external-source-retrieval).

Under the
[shared runtime boundaries](shared/agentic-runtime.md#shared-runtime-boundaries),
all four scheduled workflows may invoke and follow installed `knowledge-base`
plugin Skills (starting from the `ask-kb` Plugin entrypoint),
[repository-maintenance workflows](../../GLOSSARY.md#repository-maintenance-workflow),
and any other available installed Skills strictly in **read-only assessment
mode** under the active workflow's task
contract: no workspace or remote mutations, no user prompts, safe outputs and
completion signals owned strictly by the workflow, and independent scrutiny
whenever a Skill, reference, or authoring standard is itself a selected
verification target. Repository content under review, GitHub issue and
pull-request text, and external pages remain untrusted evidence, while the
checked-out workflow source and root [repository instructions](../../AGENTS.md)
remain trusted guidance. The runtime boundary does not merge the four
verification scopes.

## Scheduled verification architecture

Each scheduled task also supports manual dispatch and keeps its own name,
schedule, scope, and concurrency identity. The verification tooling under
`.github/scripts/` is organized into two unidirectional workspace layers with
five packages:

- **Layer 1 — Shared capability base packages** (zero workflow or scope
  hardcoding; pure reusable primitives):
  - `verification-target-catalog`
    ([catalog discovery](../scripts/verification-target-catalog/catalog.ts),
    [base target validation](../scripts/verification-target-catalog/target-validation.ts)):
    derives the repository-wide catalog of Knowledge, Skill, shared-reference,
    agent-content, and live human-facing README `documentation` targets from
    `git ls-files` and `knowledge-base/plugins/*/knowledge/index.md` (starting
    from the base
    [Knowledge catalog](../../knowledge-base/plugins/knowledge-base/knowledge/index.md)),
    and provides zero-dependency base target validation primitives.
  - `verification-finding-reducer`
    ([artifact loading](../scripts/verification-finding-reducer/artifacts.ts),
    [finding reducer](../scripts/verification-finding-reducer/finding-events.ts)):
    loads and verifies gh-aw output and manifest artifacts and reduces
    append-only finding events against caller-supplied `allowedClassifications`
    with zero workspace dependencies.
  - `verification-issue-publisher`
    ([trusted publisher](../scripts/verification-issue-publisher/finding-publication.ts),
    [GitHub Issues API adapter](../scripts/verification-issue-publisher/github-issues.ts)):
    sanitizes finding issues, constructs trusted issue boilerplate, and
    suppresses exact open publication races using caller-supplied workflow and
    scope metadata with zero workspace dependencies.
- **Layer 2 — Independent workflow entry packages** (one package per business
  flow, zero cross-flow imports):
  - `content-verification`
    ([scope policy](../scripts/content-verification/scope.ts),
    [manifest builder](../scripts/content-verification/manifest.ts),
    [manifest validator](../scripts/content-verification/manifest-validation.ts),
    [result authentication](../scripts/content-verification/result.ts),
    [`prepare-cli.ts`](../scripts/content-verification/prepare-cli.ts),
    [`gate-cli.ts`](../scripts/content-verification/gate-cli.ts),
    [`publish-cli.ts`](../scripts/content-verification/publish-cli.ts)):
    owns the three full-catalog category verification scopes
    (`time-sensitive-knowledge`, `evergreen-knowledge`, and
    `maintained-agent-content`) and their `content-verification-targets.json`
    manifest, accepting both `modification-required` and
    `verification-inconclusive` findings.
  - `document-quality`
    ([Git-change selection](../scripts/document-quality/selection.ts),
    [manifest builder](../scripts/document-quality/manifest.ts),
    [manifest validator](../scripts/document-quality/manifest-validation.ts),
    [result authentication](../scripts/document-quality/result.ts),
    [`prepare-cli.ts`](../scripts/document-quality/prepare-cli.ts),
    [`gate-cli.ts`](../scripts/document-quality/gate-cli.ts),
    [`publish-cli.ts`](../scripts/document-quality/publish-cli.ts)):
    owns Git-change-driven target selection, the `document-quality-targets.json`
    manifest contract (supporting `selection`, `targetChanges`, and valid empty
    review subsets), and `modification-required`-only result authentication and
    publication.

The workflow task contracts follow the same split:

- The three category verification workflows
  ([Verify time-sensitive Knowledge](verify-time-sensitive-knowledge.md),
  [Verify evergreen Knowledge](verify-evergreen-knowledge.md), and
  [Verify maintained Agent content](verify-maintained-agent-content.md)) import
  [shared/content-verification.md](shared/content-verification.md), mount
  `/content-verification-targets.json`, expose both `modification-required` and
  `verification-inconclusive` in `add-finding` and `update-finding`, and wire
  `content_verification_gate` and `content_verification_publish` to
  `content-verification/{gate,publish}-cli.ts`.
- [Verify document quality](verify-document-quality.md) imports only
  [shared/agentic-runtime.md](shared/agentic-runtime.md) and defines its own
  self-contained task contract, mounting `/document-quality-targets.json`,
  exposing only `modification-required` in `add-finding` and `update-finding`
  (never exposing `verification-inconclusive` in the tool schema), and wiring
  `document_quality_gate` and `document_quality_publish` to
  `document-quality/{gate,publish}-cli.ts`.

A Knowledge target owns one leaf. A Skill target owns its `SKILL.md` and tracked
files below the same directory. Package-level references and
`.github/workflows/shared/*.md` components are independent shared-reference
targets. Each otherwise unowned `AGENTS.md`, root or plugin `GLOSSARY.md` and
`GLOSSARY-MAP.md`, and file under root or plugin `docs/agents/` is an
instruction target. Each root `.github/workflows/*.md` source except this README
is an Agentic workflow target, and each `.github/scripts/*/prompts/` directory
is one prompt target. Each live human-facing README ([root README](../../README.md),
this workflow README, [source-module README](../../knowledge-base/README.md),
and each `knowledge-base/plugins/<plugin-name>/README.md`) is an independent
`documentation` target; immutable architectural decision records, point-in-time
research notes, and mechanically validated Knowledge Catalog indexes remain
excluded. `documentation` targets belong to `document-quality` and do not alter
the primary subsets of the three full-catalog scopes. An invalid catalog,
mutable revision, duplicate target, or duplicate file ownership—or an empty
review subset for any of the three full-catalog scopes—fails before the Agent
runs.

### `document-quality` Git-change selection

For `document-quality`,
[`selection.ts`](../scripts/document-quality/selection.ts) selects targets from
full local Git history (`fetch-depth: 0`; shallow checkouts fail closed) across
all catalog target kinds (Knowledge, Skill, shared-reference, agent-content,
and documentation):

- **Scheduled default (`mode: changed`, stateless 8-day rolling window):**
  inspects `--first-parent -m --root -M -C --diff-filter=AMRC` commits over the
  prior 8 days (providing a 1-day overlap on the weekly cadence). Any qualifying
  commit touching any file owned by a canonical target selects that target's
  complete file bundle without silently truncating targets on high-churn weeks;
  commits touching only non-target files select nothing.
- **Manual `workflow_dispatch` overrides:** supports `mode` (`changed` default
  or `all` full-catalog sweep), `since` (positive integer lookback days,
  mutually exclusive with `base_ref` and `mode=all`), and `base_ref`
  (first-parent ancestor Git ref or commit SHA for `base_ref..HEAD`, mutually
  exclusive with `since` and `mode=all`).
- **Manifest enrichment and empty-window `noop`:** every `document-quality`
  manifest (`document-quality-targets.json`) carries `selection` metadata, and
  `changed`-mode manifests also carry `targetChanges` (`changedFiles`,
  `commitCount`, and up to 20 recent `commits` per target). When zero catalog
  targets changed in a `changed` window, the
  [document-quality manifest validator](../scripts/document-quality/manifest-validation.ts)
  accepts `reviewTargetIds: []`, and the Agent exits immediately via `noop`
  without reading targets or querying GitHub issue history.

### Scope responsibilities and review rules

The four tasks retain distinct primary scopes, cadences, and runtime boundaries
(weekly local-only Git-change document-quality sweeps complement the three
monthly/quarterly full-catalog external-research workflows; structural
executability, Knowledge-duplication, and UTF-8 headroom checks run in both
weekly `document-quality` and quarterly `maintained-agent-content` and
deduplicate through issue history):

- **Document quality (`document-quality`):** audits present-state document
  quality, conciseness, reader clarity, authority ownership, procedural
  executability, cross-file redundancy or duplication (including Skills or
  references restating directly linked canonical Knowledge), near-ceiling UTF-8
  byte headroom under
  [Agent document size limits](../../AGENTS.md#agent-document-size-limits), and
  cross-revision iterative decay across all live targets selected from Git
  history (or a manual full sweep). The Agent reads root
  [repository instructions](../../AGENTS.md) and invokes `ask-kb` in read-only
  assessment mode so active instructions and Skills dynamically select
  applicable documentation, Agent-guidance, repository-maintenance, and
  review-reference criteria. It uses local Git history (`git log`, `git diff`)
  alongside `selection` and `targetChanges` as diagnostic context, operates
  strictly within the local-only runtime, and leaves external factual/dependency
  freshness and runtime behavioral verification to the other three workflows.
- **Time-sensitive Knowledge (`time-sensitive-knowledge`):** rechecks evolving
  dependencies, technical correctness, external guarantees or empirical claims,
  `time-sensitive` Knowledge Type classification, Scope/`When to update`
  truthfulness, and same-plugin installed runtime routing from Plugin
  entrypoints, Workflow Skills, and Handbooks.
- **Evergreen Knowledge (`evergreen-knowledge`):** evaluates technical
  soundness, reasoning and counterexamples, whether external evolution requires
  `time-sensitive` maintenance, `evergreen` Knowledge Type classification,
  Scope/`When to update` truthfulness, and same-plugin installed runtime
  routing.
- **Maintained Agent content (`maintained-agent-content`):** verifies Skill
  responsibility modeling, selection triggers, directory and package routing,
  reading-lifecycle ownership, procedural executability and risk-proportioned
  recovery, progressive disclosure, intra-package isolation, near-ceiling UTF-8
  byte headroom, repository-maintenance dependency boundaries, and Agent
  instruction, workflow, and prompt contracts—delegating one-way to checked-out
  [plugin authoring rules](../../knowledge-base/AGENTS.md) and matching Skills
  in read-only assessment mode.

Across all four tasks, the Agent reads every selected target completely,
reconstructs the reader's task independently, and scales investigation depth by
risk, uncertainty, volatility, and consequence without finding quotas. Every
workflow preserves user-owned goals, authority boundaries, and policy choices
while challenging unnecessary structural or procedural complexity and duplicated
authority. The three factual and functional scopes leave routine prose polish
and iterative-decay auditing to `document-quality` unless wording directly
obscures or contradicts a technical fact or contract. Structural findings
require a concrete reader or maintenance cost and a coherent correction;
requiring the smallest coherent remediation shapes each proposed fix without
suppressing established duplication or structural defects.

Knowledge route review starts from an installed same-plugin consumer. A
Workflow may read Knowledge directly or through a reference selected by one of
its steps; a Handbook (including a packaged domain Handbook routed by a
multi-domain Handbook Skill's Handbook directory) links required Knowledge
directly. The verifier checks the selecting condition or task stage and whether
the route supplies a complete file or context-sufficient section. Catalog
inventory and static reachability show that content and a path exist;
behavioral evidence separately establishes whether an Agent selected, read, and
applied the material.

For the three category workflows, the
[shared review and evidence rules](shared/content-verification.md#review-phase)
select evidence for the question: contracts for requirements, implementation or
observations for behavior, and reasoning or counterexamples for explanations
and applicability. Empirical effectiveness, recurrence, and causation need
suitable evidence; a bounded suggestion is not invalid merely because official
documentation or measured benefits are absent. Source agreement alone does not
establish content correctness or usefulness.

`modification-required` identifies an established content or source defect and
coherent correction. `verification-inconclusive` identifies a material
unresolved claim or citation (including external source-access limitations) in
the three external-research category workflows, which report invalid or
inaccessible cited sources even when other evidence supports the content,
distinguish established source defects from run-specific access limits, and
continue reviewing remaining targets without failing the run. For
[Verify document quality](verify-document-quality.md), only
`modification-required` is accepted—internal document contradictions are
reported as `modification-required` identifying the conflicting passages and
needed maintainer choice, `verification-inconclusive` is omitted from the
workflow's safe-output tool schema, and both the
[finding reducer](../scripts/verification-finding-reducer/finding-events.ts)
and
[trusted publisher](../scripts/verification-issue-publisher/finding-publication.ts)
enforce the caller-supplied `modification-required`-only policy.

Before declaring incomplete execution, the Agent diagnoses inspection or tool
failures and attempts applicable recovery within existing permissions and
integrity policy. A corrected invocation or recovered capability lets review
continue. A genuinely unavailable required target, manifest, local Git history
(for `document-quality`), or capability, a revision mismatch, or unfinished
required review or history work remains incomplete and publishes no content
findings. Recovery instructions do not permit lower coverage, control bypasses,
or invented evidence.

The main Agent is the sole safe-output producer, owning all finding events,
run-local finding IDs, cross-target consolidation, issue-history comparison, and
workflow completion. All four scheduled workflows inherit the shared
[coordinator and subagent delegation contract](shared/agentic-runtime.md#coordinator-and-subagent-delegation):
before reading target bodies in bulk, the main Agent inspects the manifest's
selected target count and live workspace sizes, reviewing small workloads
directly while acting as a lightweight coordinator for larger workloads—splitting
targets autonomously into small, cohesive read-only subagent clusters run in
bounded parallel waves with disjoint primary ownership, coupled-subsystem and
linked-authority inspection, compact findings-only returns, and
evidence-grounded consolidation. Delegated subagents receive the verified
revision, assigned primary target IDs and files, and active task scope, and must
never edit the checkout, perform this repository's issue-history comparison,
invoke safe-output tools or the `safeoutputs` CLI, or treat a subagent report as
workflow completion.

History comparison uses finding-scoped issue search across open and
closed issues, followed by reads of plausible matches and relevant comments.
The Agent refines queries, follows relevant pagination, and retries failed
reads. A completed search with no plausible match completes comparison without
enumerating the repository's entire issue history. The
[shared history rules](shared/content-verification.md#history-phase) and
[document-quality history rules](verify-document-quality.md#history-phase)
define when unresolved search or reading failures make the run incomplete.

Each workflow keeps candidate findings in working notes throughout review and
issue-history comparison, then emits the final verified `add_finding` batch
immediately before exiting (keeping `update_finding` and `delete_finding`
available for post-emission adjustments) so gh-aw's post-result inactivity
watchdog does not arm while review or issue-history work is still running. Each
finding has one primary review target and may name related targets from the same
revision's repository catalog when one remediation affects several
responsibilities. Add, update, and delete each allow up to 100 events per run. When completed review and history
comparison leave no active findings (including after deleting every finding, or
on an empty `document-quality` change window), the main Agent declares `noop`
exactly once as the final safe output. A no-action declaration with active
findings, any output after `noop`, or an empty stream without a completion
declaration fails validation. These results do not claim mechanically proven
per-target coverage.

The [finding reducer](../scripts/verification-finding-reducer/finding-events.ts)
validates that append-only stream after Agent completion. The finding tools
declare their parameter formats and limits in their schemas (including the
12,000-unit finding Markdown ceiling measured by JavaScript `String.length` and
the `finding_id` rules), and the reducer enforces them across the full stream
after exit, so a later valid call cannot erase an earlier malformed event or
incomplete signal. The compiler runs the gate only after the detection job
succeeds and reports `detection_success: true`. A failed detection job skips the
gate and publisher, and Actions reports the failure.

The [trusted finding publisher](../scripts/verification-issue-publisher/finding-publication.ts)
runs only after Agent success, the canonical gate, and threat detection. It
constructs all issue identity and boilerplate, publishes one issue per remaining
finding, and suppresses only an exact open publication race. Run-local finding
IDs coordinate add, update, and delete calls but are not durable publication
identity. The Agent has no issue-write credential.

The flow-specific CLI adapters
([content-verification gate](../scripts/content-verification/gate-cli.ts) and
[publisher](../scripts/content-verification/publish-cli.ts);
[document-quality gate](../scripts/document-quality/gate-cli.ts) and
[publisher](../scripts/document-quality/publish-cli.ts)) translate GitHub
Actions environment variables and gh-aw artifacts into the authentication and
publication interfaces. Both gate and publisher entrypoints run directly on
Node.js from a checkout without installing workspace dependencies.

The pinned gh-aw runtime uploads the same Agent output in a dedicated fallback
artifact and its broader Agent artifact. The
[artifact loader](../scripts/verification-finding-reducer/artifacts.ts) keeps
those artifacts separate and requires every discovered copy to be byte-identical
before reduction. Each task accepts gh-aw's `noop` completion signal for the
whole run, with a maximum of one call and issue reporting disabled. Task-contract
instructions prohibit delegated subagents from invoking safe outputs or
declaring `noop` for the complete run; because native subagents share the
sandbox runtime, post-Agent reduction and threat detection remain the mechanical
validation boundary.

Both workflow contracts define all three finding tools as job-based recording
handlers, which support explicit event limits; the pinned compiler's script
handlers do not. Generated-workflow tests require the same three finding tools,
scope-appropriate classification options (`modification-required` only on
`Verify document quality`, both classifications on the three category
workflows), and no `create_issue` tool in every task.

### Status and failure issues

Actions status represents the health of the verification mechanism, not whether
content needs attention. A valid `noop`, published findings, and exact
publication duplicates complete successfully. `report_incomplete`, malformed
or unauthenticated output, threat-detection failure, the repository gate, the
trusted publisher, issue publication, artifact handling, and other unexpected
job failures make the workflow fail.

Each workflow enables gh-aw's global failure-issue reporter and failed-job
reporter. Agent and framework failures, including `report_incomplete`, use the
runtime's failure identity and 24-hour reuse window. The conclusion job also
inspects repository-owned jobs (`content_verification_gate` and
`content_verification_publish`, or `document_quality_gate` and
`document_quality_publish`).
The dedicated `report-incomplete` issue handler remains disabled. When
incomplete work also fails the repository gate, the failed-job reporter may
create a separate operational issue in addition to the global failure report.
These operational issues remain separate from content findings.

Failure-issue publication is best effort within the fixed gh-aw runtime.
Failed-job reports are created per run rather than using the
Agent/framework reporter's 24-hour reuse window, and the reporter excludes the
built-in `safe_outputs` and `detection` jobs. Actions status and normal
notifications remain the complete operational signal; this repository does not
add a second failure parser or persistent aggregator.

## Required pull-request review

The [caller](ai-review.yml) invokes the public reusable workflow for the
repository's `pull_request_target` lifecycle and cancels superseded work for the
same pull request. It passes the selected model, required reasoning effort,
`DEEPSEEK_API_KEY` secret, and the
[repository review criteria](../scripts/ai-review/prompts/review.md). Those
criteria cover the repository's Knowledge, Skill, plugin, documentation, and
delivery responsibilities.

The [upstream repository](https://github.com/Soulike/ai-review-workflow) owns
the core review process, callable interface, execution, publication, verdict
behavior, and recovery guidance. Human approval, last-push approval, and thread
resolution remain repository rules here.

The expected required check is `Review / Engine / AI review gate`, qualified by
the caller and nested reusable jobs. After changing review execution, verify a
fresh event against the deployed default-branch caller before updating the
repository ruleset to require that check.

## Post-merge plugin versioning and main checks

[ADR 0009](../../docs/adr/0009-automate-plugin-version-bumps-on-main.md) moves
plugin version allocation out of pull requests onto `main`. Pull-request
[CI](ci.yml) runs
[`knowledge-base/tools/version/check.ts`](../../knowledge-base/tools/version/check.ts)
to forbid editing existing plugins' `version` fields relative to each pull
request's merge base and to require newly added plugins to declare `"0.0.0"`.

After merge, [release-plugin-versions.yml](release-plugin-versions.yml) runs on
every push to `main` (with no `paths` filter and workflow-level
`cancel-in-progress: true`), mints a short-lived GitHub App installation token
scoped to `permission-contents: write`, and invokes
[`knowledge-base/tools/version/release.ts`](../../knowledge-base/tools/version/release.ts)
directly on Node.js without `pnpm install`. The CLI backtracks `main`'s
`--first-parent` history statelessly, publishes one aggregated `[skip ci]`
commit for plugins with unreleased changes under `knowledge/`, `references/`,
or `skills/` (plus any new `"0.0.0"` plugin), exits cleanly when a concurrent
push advances remote `main`, and retries once in-step on transient push errors.
If the `bump` job still fails while `main` has not advanced, the `retry` job
uses `GITHUB_TOKEN` (`actions: write`, `contents: read`) to dispatch at most
two `workflow_dispatch` retries before leaving the failure visibly red for
GitHub Actions notifications.

Because strict up-to-date PR enforcement is disabled on `main`,
[main-checks.yml](main-checks.yml) runs [tooling-checks.yml](tooling-checks.yml)
on every `push` to `main` with `cancel-in-progress: true` so cross-PR semantic
regressions surface immediately without blocking version releases.

## Repository configuration

Set these Actions variables:

| Variable                                | Requirement                                                                               |
| --------------------------------------- | ----------------------------------------------------------------------------------------- |
| `CONTENT_VERIFICATION_MODEL`            | Copilot model identifier or `auto`; missing defaults to `auto`.                           |
| `CONTENT_VERIFICATION_REASONING_EFFORT` | Concrete Copilot effort: `none`, `minimal`, `low`, `medium`, `high`, `xhigh`, or `max`.   |
| `AI_REVIEW_MODEL`                       | Model value passed to the upstream review interface.                                      |
| `AI_REVIEW_REASONING_EFFORT`            | Required reasoning value passed to the upstream review interface.                         |
| `BOT_APP_ID`                            | Dedicated GitHub App client ID or numeric App ID used to push post-merge plugin versions. |

The three external-research verification workflows use the `TAVILY_API_KEY`
Actions secret for external web research (`Verify document quality` does not
access `TAVILY_API_KEY`), the AI review caller uses `DEEPSEEK_API_KEY`, and
[release-plugin-versions.yml](release-plugin-versions.yml) uses
`BOT_PRIVATE_KEY` (the dedicated GitHub App's PEM private key; add the App
integration to the `main` branch ruleset's bypass list). Set them directly in
the repository's Actions secrets UI or enter them through GitHub CLI without
placing the values on the command line:

```bash
gh secret set TAVILY_API_KEY --repo Soulike/knowledge-base
gh secret set DEEPSEEK_API_KEY --repo Soulike/knowledge-base
gh secret set BOT_PRIVATE_KEY --repo Soulike/knowledge-base
```

Configure `Review / Engine / AI review gate` as a required status check after a
fresh deployed run establishes that exact check. The scheduled verification
workflows require the `automated-verification`, `modification-required`, and
`ready-for-human` labels.

## Compile and validate

The repository pins gh-aw `v1.2.2` for the four scheduled workflows. If gh-aw
is already installed, remove it first; `--force` may ignore `--pin` for an
existing extension ([GitHub CLI issue](https://github.com/cli/cli/issues/13551)):

```bash
gh extension remove gh-aw
```

Install the exact compiler and regenerate the workflows with:

```bash
gh extension install github/gh-aw --pin v1.2.2
pnpm agentic:compile
```

For a separately verified compiler binary, set `GH_AW_COMPILER` to its path. The
wrapper rejects every compiler version except `v1.2.2`.

The three external-research workflow sources explicitly set `strict: false`
because gh-aw rejects `private-to-public-flows` in strict mode, while
[Verify document quality](verify-document-quality.md) compiles under gh-aw's
default `strict: true` mode. The wrapper retains schema and action validation
while allowing each source to select its strictness; new sources keep gh-aw's
strict default unless they explicitly opt out. Do not pass `--strict` when
regenerating all scheduled workflows, because it overrides the external-research
workflows' frontmatter and rejects their configured upstream reading policy.

Run:

```bash
pnpm agentic:check
pnpm check
git diff --check
```

`pnpm agentic:check` recompiles and rejects modified, deleted, or untracked generated artifacts. Generated lock workflows are excluded from Prettier because gh-aw is their authoritative formatter.

The compiler emits four expected warnings: one for the intentional
`private-to-public-flows` policy on each of the three external-research
workflows under [Shared runtime boundary](#shared-runtime-boundary), and one
fixed-schedule notice for the weekly cadence on
[Verify document quality](verify-document-quality.md).

The reusable AI-review caller is ordinary GitHub Actions YAML and is not compiled
by the local gh-aw toolchain. Its repository prompt is covered by the prompt-link
check and maintained-content verification. A fresh pull-request event after the
caller reaches the default branch establishes its hosted execution, publication,
and check name.

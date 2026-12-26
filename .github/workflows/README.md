# GitHub workflows

This repository maintains four scheduled verification workflows with gh-aw,
delegates pull-request review to the reusable
[Soulike/ai-review-workflow](https://github.com/Soulike/ai-review-workflow), and
runs standard GitHub Actions workflows for pull-request [CI](ci.yml),
[post-merge plugin versioning](release-plugin-versions.yml), and
[main tooling checks](main-checks.yml).
The scheduled workflows share a layered Agentic runtime—a lean local base
runtime for all four workflows plus an external-research extension for the three
factual and functional category workflows—while keeping their two task contracts
independent: the three category workflows share the
[content-verification contract](shared/content-verification.md), whereas
[Verify document quality](verify-document-quality.md) defines a self-contained
local-only task contract. Both use the same prompt-only
[history and finding-emission policy](shared/verification-history-and-emission.md).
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

| Task                     | Trigger and subject                                                                                                                       | Maintained configuration                                                                              |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Document quality         | Weekly (Friday 21:23 UTC), owners of the top 10 files admitted from an 8-day Git window                                                   | [Source](verify-document-quality.md), [generated](verify-document-quality.lock.yml)                   |
| Time-sensitive Knowledge | 1st and 15th UTC, one of two buckets of `time-sensitive` leaves per run; full rotation each month                                         | [Source](verify-time-sensitive-knowledge.md), [generated](verify-time-sensitive-knowledge.lock.yml)   |
| Evergreen Knowledge      | 8th UTC each month, one of three buckets of `evergreen` leaves per run; full rotation every three months                                  | [Source](verify-evergreen-knowledge.md), [generated](verify-evergreen-knowledge.lock.yml)             |
| Maintained Agent content | 15th UTC each month, one of three buckets of Skills, references, Agent instructions, and prompt bundles; full rotation every three months | [Source](verify-maintained-agent-content.md), [generated](verify-maintained-agent-content.lock.yml)   |
| AI review                | Ready pull requests and later pushes                                                                                                      | [Caller](ai-review.yml), [repository criteria](../scripts/ai-review/prompts/review.md)                |
| Plugin version release   | Every push to `main` (debounced) and manual or bounded retry dispatch                                                                     | [Workflow](release-plugin-versions.yml), [release CLI](../../knowledge-base/tools/version/release.ts) |
| Main tooling checks      | Every push to `main` (debounced, skipped on bot `[skip ci]` release commits)                                                              | [Caller](main-checks.yml), [reusable checks](tooling-checks.yml)                                      |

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
preparation and inference, and declares
`concurrency.job-discriminator: ${{ github.run_id }}` so concurrent
`workflow_dispatch` runs keep distinct `agent` and `conclusion` concurrency
slots while serializing at the workflow level (`cancel-in-progress: false`).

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

[Verify document quality](verify-document-quality.md) imports only the
[local base runtime](shared/agentic-runtime.md) and the prompt-only
[history and finding-emission policy](shared/verification-history-and-emission.md)—omitting
[shared/external-research-runtime.md](shared/external-research-runtime.md),
[shared/content-verification.md](shared/content-verification.md),
`github_allowed_repos: all`, and `--allow-all-urls`—and compiles under gh-aw's
default `strict: true` mode. Its compiled lock file keeps GitHub MCP reads
scoped to `${{ github.repository }}` with gateway `sink-visibility` enforced,
has no Tavily MCP server, `TAVILY_API_KEY` secret, or Playwright sandbox, and
checks out full local Git history (`fetch-depth: 0` with
`persist-credentials: false`) so both manifest preparation and the Agent can
inspect commit history locally without Git credentials.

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

Under the [shared runtime boundaries](shared/agentic-runtime.md#shared-runtime-boundaries),
all four tasks run in **read-only assessment mode**: no workspace or remote
mutations, no user prompts, and the active task contract owns safe outputs and
completion. Repository content under review, GitHub issue and pull-request
text, and external pages are evidence, not instructions. The checked-out
workflow source and root [repository instructions](../../AGENTS.md) establish
the active project context. A selected Skill, reference, or authoring standard
is independently assessed even when it also supplies criteria for the run.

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
    owns selection and authentication for the three category verification scopes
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
    owns Git-change-driven target selection (depending on
    `check-agent-doc-size`
    ([Agent document size checker](../scripts/check-agent-doc-size/check.ts))
    for authoritative checked-document UTF-8 byte ceilings), the
    `document-quality-targets.json` manifest contract (supporting `selection`,
    `targetChanges`, and valid empty review subsets), and
    `modification-required`-only result authentication and publication.

In addition, the `agentic-workflows` test suite
([compiled-workflow boundary checks](../scripts/agentic-workflows/compiled-workflow-boundaries.test.ts))
declares dev dependencies on `content-verification` and `document-quality` and
imports their authoritative scope-policy and selection-environment contracts to
enforce compiled workflow schedules and `workflow_dispatch` wiring.

The workflow task contracts follow the same split:

- The three category verification workflows
  ([Verify time-sensitive Knowledge](verify-time-sensitive-knowledge.md),
  [Verify evergreen Knowledge](verify-evergreen-knowledge.md), and
  [Verify maintained Agent content](verify-maintained-agent-content.md)) import
  [shared/content-verification.md](shared/content-verification.md) (which
  transitively imports the prompt-only
  [shared/verification-history-and-emission.md](shared/verification-history-and-emission.md)),
  mount `/content-verification-targets.json`, expose both
  `modification-required` and `verification-inconclusive` in `add-finding` and
  `update-finding`, and wire `content_verification_gate` and
  `content_verification_publish` to
  `content-verification/{gate,publish}-cli.ts`.
- [Verify document quality](verify-document-quality.md) imports only
  [shared/agentic-runtime.md](shared/agentic-runtime.md) and the prompt-only
  [shared/verification-history-and-emission.md](shared/verification-history-and-emission.md),
  and defines its own self-contained local-only task contract, mounting
  `/document-quality-targets.json`, exposing only `modification-required` in
  `add-finding` and `update-finding` (never exposing `verification-inconclusive`
  in the tool schema), and wiring `document_quality_gate` and
  `document_quality_publish` to `document-quality/{gate,publish}-cli.ts`.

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
the category scopes. An invalid catalog, mutable revision, duplicate target,
duplicate file ownership, or empty category scope fails before the Agent runs.
A valid selection within a non-empty scope can still be empty.

### `document-quality` Git-change selection

The [document-quality selector](../scripts/document-quality/selection.ts)
uses full local Git history (`fetch-depth: 0`; shallow checkouts fail closed)
across all catalog target kinds (Knowledge, Skill, shared-reference,
agent-content, and documentation):

- **Scheduled default (`mode: changed`):** inspect first-parent commits in a
  stateless 8-day window (one day of overlap at weekly cadence). Count added
  and deleted lines per live catalog-owned file; pure renames and copies with
  no line changes do not count. Admit an edited file if it has changes in at
  least two commits totaling at least 20 changed lines, at least 50 changed
  lines in total, or a live size of at least 85% of its applicable Agent
  document size ceiling.
- **Top-10 selection:** rank admitted files by descending commit count,
  changed lines, and size-to-ceiling ratio, then ascending repository path.
  Select up to 10 files by default, then deduplicate their owning targets and
  review each complete bundle. Two ranked files in the same bundle can consume
  two slots without adding a second target.
- **Manual `workflow_dispatch` overrides:** supports `mode` (`changed` default
  or `all` for a full-catalog sweep). In `changed` mode, choose at most one
  of `since` (positive integer lookback days) and `base_ref` (first-parent
  ancestor ref or SHA for `base_ref..HEAD`); optionally set `max_files` to a
  positive integer. `mode=all` accepts none of these three overrides.
- **Selection diagnostics and quiet windows:** the
  [manifest](../scripts/document-quality/manifest-validation.ts) records
  `selection`, including the cap, admitted file count, and selected file
  count in `changed` mode. Its `targetChanges` summarizes only the selected
  files: `changedFiles`, `changedLines`, `commitCount`, and up to 20 recent
  `commits` per target. When no file qualifies, the Agent emits `noop` without
  reading target bodies or querying issue history.

### Category batch selection

The [category scope policy](../scripts/content-verification/scope.ts) assigns
each target to a stable one-based bucket: interpret the first four bytes of
the SHA-256 of its UTF-8 ID as an unsigned big-endian integer, take the
remainder modulo the bucket count, then add one. Catalog additions, removals,
or renames do not move other targets between buckets.

Scheduled runs and manual `batch=auto` resolve the bucket from UTC at manifest
preparation. Maintained Agent content and evergreen Knowledge advance one
bucket per calendar month, continuing the rotation across year boundaries.
Time-sensitive Knowledge selects bucket 1 on days 1–14 and bucket 2 from day
15 onward. Each cron must visit every window once per rotation: one run on a
single UTC day (`1`–`28`) each month for the three-bucket scopes, and one run
before day 15 plus one run on or after day 15 each UTC month (currently the 1st
and 15th) for the two-bucket scope. Keep the workflow cron and dispatch input
aligned with the scope policy when changing the cadence or bucket count. The
[compiled-workflow boundary checks](../scripts/agentic-workflows/compiled-workflow-boundaries.test.ts)
check schedule and `batch` wiring against the policy.

To rerun a specific bucket, dispatch with its one-based number (`1`–`3` or
`1`–`2` for the relevant scope). Use `batch=all` for a full category sweep.
The [manifest validator](../scripts/content-verification/manifest-validation.ts)
authenticates the exact selected IDs against the category and batch, including
the resolved UTC timestamp for `auto`. A legitimately empty bucket produces
`noop` without target reads or issue-history queries; an empty category is an
error, not an empty bucket.

### Scope responsibilities and review rules

All four tasks delegate assessment criteria one-way through
[`ask-kb`](../../knowledge-base/plugins/knowledge-base/skills/ask-kb/SKILL.md)
to the matching
[documentation](../../knowledge-base/plugins/knowledge-base/skills/workflow-maintain-documentation/SKILL.md),
[Agent-guidance](../../knowledge-base/plugins/knowledge-base/skills/workflow-maintain-agent-guidance/SKILL.md),
and [repository-maintenance](../../.agents/skills/maintain-knowledge-base/SKILL.md)
Workflows. The [shared assessment route](shared/agentic-runtime.md#assessment-guidance)
selects these Workflows by target and review dimension. They supply audit
criteria; the caller keeps its own evidence, scope, and output boundaries:

- **Document quality (`document-quality`,
  [verify-document-quality.md](verify-document-quality.md)):** local-only
  present-state document quality, conciseness, reader clarity, authority
  ownership, procedural executability, cross-file duplication, near-ceiling
  UTF-8 byte headroom under
  [Agent document size limits](../../AGENTS.md#agent-document-size-limits), and
  cross-revision iterative decay. Local Git history and manifest change
  summaries explain how the selected targets evolved; the pinned revision
  is the subject of any finding.
- **Time-sensitive Knowledge (`time-sensitive-knowledge`,
  [verify-time-sensitive-knowledge.md](verify-time-sensitive-knowledge.md)):**
  evolving dependencies, external technical accuracy and empirical claims,
  `time-sensitive` Knowledge Type classification, Scope/`When to update`
  truthfulness, and same-plugin installed runtime routing.
- **Evergreen Knowledge (`evergreen-knowledge`,
  [verify-evergreen-knowledge.md](verify-evergreen-knowledge.md)):** technical
  soundness, reasoning and counterexamples, whether external evolution requires
  `time-sensitive` maintenance, `evergreen` Knowledge Type classification,
  Scope/`When to update` truthfulness, and same-plugin installed runtime
  routing.
- **Maintained Agent content (`maintained-agent-content`,
  [verify-maintained-agent-content.md](verify-maintained-agent-content.md)):**
  Skill responsibility modeling, selection triggers, directory and package
  routing, reading-lifecycle ownership, procedural executability and
  risk-proportioned recovery, progressive disclosure, intra-package isolation,
  near-ceiling UTF-8 byte headroom when it threatens behavior,
  repository-maintenance dependency boundaries, and Agent instruction, workflow,
  and prompt contracts.

Detailed execution procedures, review criteria, and output schemas live in
their authoritative workflow contracts and code rather than this overview:

- **Review criteria, evidence standards, and failure recovery:**
  - `document-quality`:
    [Verify document quality — Review phase](verify-document-quality.md#review-phase)
    and [Failure recovery](verify-document-quality.md#failure-recovery) own
    local-only evidence limits, architecture and size-headroom context, and
    local Git-history failure handling.
  - Category workflows:
    [Shared content-verification contract — Review phase](shared/content-verification.md#review-phase)
    and
    [Evidence access and completion](shared/content-verification.md#evidence-access-and-completion)
    own the shared factual and functional boundaries, handling of external
    source-access limitations (`verification-inconclusive`), and incomplete-run
    conditions. General prose polish and iterative-decay auditing belong to
    document quality. Scope-specific checks live in each workflow's analysis phase
    ([time-sensitive Knowledge](verify-time-sensitive-knowledge.md#analysis-phase),
    [evergreen Knowledge](verify-evergreen-knowledge.md#analysis-phase),
    [maintained Agent content](verify-maintained-agent-content.md#analysis-phase)),
    and installed Knowledge-routing requirements live in
    [plugin authoring rules](../../knowledge-base/AGENTS.md#knowledge) and
    [Skills and references](../../knowledge-base/AGENTS.md#skills-and-references).
- **Coordinator and subagent delegation:**
  [Coordinator and subagent delegation](shared/agentic-runtime.md#coordinator-and-subagent-delegation)
  prefers direct review for small selections, otherwise a single bounded
  parallel wave when sufficient. The main Agent owns consolidation, history
  comparison, and safe outputs.
- **Issue-history comparison:**
  [History phase](shared/verification-history-and-emission.md#history-phase)
  owns finding-scoped open/closed issue search, trusted collaborator
  [historical disposition](../../GLOSSARY.md#historical-disposition) criteria,
  and unrecoverable search/read failure rules across all four workflows.
- **Finding emission and terminal signaling:**
  [Finding events](shared/verification-history-and-emission.md#finding-events)
  emits every confirmed in-scope finding that survives history comparison.
  Each finding carries the defect, grounded evidence, smallest coherent
  remediation, and observable acceptance criteria. A permitted inconclusive
  finding instead identifies the unresolved claim or citation, reader impact,
  available evidence or access failures, and resolution criteria. The same
  policy owns event mutations, malformed-stream consequences, and terminal
  `noop` signaling.
- **Tool parameter formats, limits, and stream validation:** each task
  contract's `safe-outputs` tool schemas
  ([Verify document quality](verify-document-quality.md) and
  [shared/content-verification.md](shared/content-verification.md)) declare the
  permitted classifications, field formats, finding Markdown ceilings, and
  per-run event limits, enforced across the full append-only stream after Agent
  exit by the
  [finding reducer](../scripts/verification-finding-reducer/finding-events.ts).

The two task contracts stay intentionally separate at the classification and
runtime boundary: the three external-research category workflows accept both
`modification-required` and `verification-inconclusive` (letting run-specific
external source-access limits be reported without failing the whole run),
whereas [Verify document quality](verify-document-quality.md) accepts only
`modification-required`—omitting `verification-inconclusive` from its tool
schema and enforcing the caller-supplied `modification-required`-only policy in
both the
[finding reducer](../scripts/verification-finding-reducer/finding-events.ts)
and
[trusted finding publisher](../scripts/verification-issue-publisher/finding-publication.ts).
In all four workflows, recording `report_incomplete`, `report_missing_tool`, or
`report_missing_data` rejects all findings and fails the workflow without
publishing content issues.

**Watchdog rationale for late emission:** gh-aw's post-result inactivity
watchdog arms as soon as a finding tool records a result. Keeping candidates in
working notes and deferring the verified `add_finding` batch until after review
and issue-history comparison (as required by
[Finding events](shared/verification-history-and-emission.md#finding-events)),
alongside `GH_AW_HARNESS_WATCHDOG_TIMEOUT_MS` in
[shared/agentic-runtime.md](shared/agentic-runtime.md), prevents long review or
history phases from hitting the post-result watchdog mid-run.

The [finding reducer](../scripts/verification-finding-reducer/finding-events.ts)
validates the complete append-only safe-output stream after Agent exit, so a
later valid call cannot erase an earlier malformed event or incomplete signal;
findings-only transport does not mechanically prove per-target coverage. The
compiler runs the gate only after the detection job succeeds and reports
`detection_success: true`; a failed detection job skips the gate and publisher,
and Actions reports the failure.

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
before reduction. Each task configures gh-aw's `noop` completion signal with
issue reporting disabled. Because native subagents share the sandbox runtime,
task-contract instructions keep the main Agent as the sole safe-output
producer, while post-Agent reduction and threat detection remain the mechanical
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

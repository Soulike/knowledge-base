# Multi-PR parallel orchestration

Read this reference when `workflow-review-pull-request` reviews **two or more
independent pull or merge requests** in one request. It owns batch
orchestration, concurrent Git object prefetching, fault isolation, and per-PR
publication boundaries, while each individual PR follows
[Review a pull request](../SKILL.md).

## Roles: orchestrator vs. autonomous per-PR reviewer

Keep orchestrator duties separate from each per-PR reviewer subagent (and from
intra-PR
[Optional read-only helper subagents](../../../references/code-review/review-methodology.md#optional-read-only-helper-subagents)):

- **Main orchestrator:** Resolves each PR target, prefetches shared-checkout
  Git objects safely when applicable, dispatches one independent subagent per
  PR, compiles the cross-PR overview alongside each PR's report, and owns all
  interactive user prompts and authorized remote publication. Do **not** re-read
  every PR's source files in the orchestrator to re-verify each subagent's
  findings.
- **Per-PR reviewer subagent:** Acts as the **autonomous single primary
  reviewer** for its assigned PR, executing the complete read-only workflow per
  [Review a pull request](../SKILL.md) (the full review pipeline, including
  grounded symmetric verification and the pre-output verdict lock), and
  [Code review output](../../../references/code-review/review-output.md). Each
  subagent stays read-only, never publishes remotely, never prompts the user
  directly, and returns a fail-closed gap report strictly on
  [Safety and reliability limits](../../../references/code-review/review-methodology.md#safety-and-reliability-limits).

## Endpoint discovery and concurrent Git safety

1. Identify each PR's canonical repository, ID, platform, and immutable `base`
   and `head` SHAs before dispatch; record invalid or ambiguous targets as
   stopped/needs clarification without blocking valid PRs.
2. For multiple PRs in the **same local repository checkout**, avoid concurrent
   `git fetch` calls and shared `FETCH_HEAD` races by running **one** batched
   `git fetch --no-write-fetch-head --no-tags --no-auto-maintenance <remote> <ref1> <ref2> ...`
   in the orchestrator and passing immutable commit SHAs (never `FETCH_HEAD`)
   to subagents; otherwise inspect read-only via platform CLI/MCP tools.
3. Explicitly pass each subagent paths to
   [the PR Skill](../SKILL.md),
   [Code review methodology](../../../references/code-review/review-methodology.md),
   and the matching read-only review section
   ([GitHub](github.md#read-only-review) or
   [Azure DevOps](azure-devops.md#read-only-review)), along with its immutable
   target metadata and additive user criteria. Do not assume inherited repo
   instructions or preloaded Skills.

## Parallel dispatch, nesting, and sequential fallback

- Dispatch one subagent per valid PR in parallel, respecting active concurrency
  limits (batching in waves when needed).
- Allow nested
  [Optional read-only helper subagents](../../../references/code-review/review-methodology.md#optional-read-only-helper-subagents)
  for large/cross-cutting PRs when nesting is supported, degrading smoothly to
  single-context review under depth or concurrency limits.
- **No-subagent fallback:** When subagent delegation is unavailable, review
  each PR sequentially—completing each PR before opening the next PR's diff or
  prose—and disclose sequential execution.

## Per-PR fault isolation, output, and publication boundaries

- **Independent fault isolation:** A reliability stop per
  [Safety and reliability limits](../../../references/code-review/review-methodology.md#safety-and-reliability-limits)
  isolates to the affected PR without discarding completed independent reviews.
- **Output layout:** Lead with a compact **cross-PR overview table** (PR ID,
  reviewed `head` SHA or stop status, recommended verdict—distinguishing
  Justification-halted PRs such as `Needs changes (not justified)` from routine
  `Needs changes`—finding counts by severity, and stop/gap note), followed by
  each PR's formatted local report.
- **Per-PR publication boundary:** Confirm and execute
  [authorized publication](../SKILL.md#workflow) in the main orchestrator
  independently per PR. If one PR moved, closed, or hit a platform restriction,
  abort publication only for that PR and report honestly without blocking others.

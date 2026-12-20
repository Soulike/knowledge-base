# Multi-PR parallel orchestration

Read this reference when `workflow-review-pull-request` reviews **two or more
independent pull or merge requests** in one request. It owns batch
orchestration, concurrent Git object prefetching, fault isolation, and per-PR
publication boundaries, while each individual PR follows
[Review a pull request](../SKILL.md) and
[Code review methodology](../../../references/code-review/review-methodology/review-methodology.md).

## Roles: orchestrator vs. autonomous per-PR reviewer

Keep orchestrator duties separate from each per-PR reviewer subagent (and from
intra-PR
[Optional read-only helper subagents](../../../references/code-review/review-methodology/review-methodology.md#optional-read-only-helper-subagents)):

- **Main orchestrator:** Resolves each PR target, prefetches shared-checkout
  Git objects safely when applicable, dispatches one independent subagent per
  PR, compiles the cross-PR overview alongside each PR's report, and owns all
  interactive user prompts and authorized remote publication. Do **not** re-read
  every PR's source files in the orchestrator to re-verify each subagent's
  findings.
- **Per-PR reviewer subagent:** Acts as the **autonomous single primary
  reviewer** for its assigned PR, executing the complete read-only workflow per
  [Review a pull request](../SKILL.md),
  [Code review methodology](../../../references/code-review/review-methodology/review-methodology.md)
  (Pass 1–3, including Pass 3a/3b grounded symmetric verification and the
  pre-output verdict lock), and
  [Code review output](../../../references/code-review/review-output.md). Each
  subagent stays read-only, never publishes remotely, never prompts the user
  directly, and returns a fail-closed gap report when tools, permissions,
  visibility, or material ambiguity prevent reliable judgment.

## Endpoint discovery and concurrent Git safety

1. Identify each PR's canonical repository, ID, platform, and immutable `base`
   and `head` SHAs before dispatch; record invalid or ambiguous targets as
   stopped/needs clarification without blocking valid PRs.
2. For multiple PRs in the **same local repository checkout**, avoid concurrent
   `git fetch` calls and shared `FETCH_HEAD` races by running **one** batched
   `git fetch --no-write-fetch-head --no-tags --no-auto-maintenance <remote> <ref1> <ref2> ...`
   in the orchestrator and passing immutable commit SHAs (never `FETCH_HEAD`)
   to subagents; otherwise inspect read-only via platform CLI/MCP tools.
3. Explicitly pass each subagent paths to `SKILL.md`, `review-methodology.md`,
   the matching platform reference, its immutable target metadata, and additive
   user criteria without assuming inherited repo instructions or preloaded
   Skills.

## Parallel dispatch, nesting, and sequential fallback

- Dispatch one subagent per valid PR in parallel, respecting active concurrency
  limits (batching in waves when needed).
- Allow nested
  [Optional read-only helper subagents](../../../references/code-review/review-methodology/review-methodology.md#optional-read-only-helper-subagents)
  for large/cross-cutting PRs when nesting is supported, degrading smoothly to
  single-context review under depth or concurrency limits.
- **No-subagent fallback:** When subagent delegation is unavailable, review
  each PR sequentially—completing each PR before opening the next PR's diff or
  prose—and disclose sequential execution.

## Per-PR fault isolation, output, and publication boundaries

- **Independent fault isolation:** A tool failure, unreachable revision,
  permission gap, or ambiguity stops only that PR without discarding completed
  independent reviews.
- **Output layout:** Lead with a compact **cross-PR overview table** (PR ID,
  reviewed `head` SHA or stop status, recommended verdict, finding counts by
  severity, and stop/gap note), followed by each PR's formatted local report.
- **Per-PR publication boundary:** Confirm and publish independently per PR.
  For each authorized PR, re-verify remote `head` SHA and open state
  immediately before submitting, publish only within authorized scope, and
  verify published results; if one PR moved, closed, or hit a platform
  restriction, abort only that PR and report honestly without blocking others.

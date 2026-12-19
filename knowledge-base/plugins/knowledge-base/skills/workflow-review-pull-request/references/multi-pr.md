# Multi-PR parallel orchestration

Read this reference when `workflow-review-pull-request` is asked to review
**two or more independent pull requests or merge requests** in one request. It
owns batch orchestration, concurrent Git object prefetching, fault isolation,
and per-PR publication boundaries, while each individual PR still follows
[Review a pull request](../SKILL.md) and
[Code review methodology](../../../references/code-review/review-methodology/review-methodology.md).

## Roles: orchestrator vs. autonomous per-PR reviewer

Keep the orchestrator's responsibilities strictly separate from each per-PR
reviewer subagent (and distinct from intra-PR
[Optional read-only helper subagents](../../../references/code-review/review-methodology/review-methodology.md#optional-read-only-helper-subagents)):

- **Main orchestrator:** Resolves each PR target, prefetches shared-checkout
  Git objects safely when applicable, dispatches one independent subagent per
  PR, compiles the cross-PR overview alongside each PR's report, and owns all
  interactive user prompts and authorized remote publication. Do **not** re-read
  every PR's source files in the orchestrator to re-verify each subagent's
  findings—that collapses the context isolation multi-PR orchestration provides.
- **Per-PR reviewer subagent:** Acts as the **autonomous single primary
  reviewer** for its assigned PR, executing the complete read-only review
  workflow (comparison-base rules, incremental eligibility when applicable,
  Pass 1–3, verification and counterexample disconfirmation, and
  [Code review output](../../../references/code-review/review-output.md)
  formatting). Each subagent stays strictly read-only, never writes or
  publishes remotely, and never prompts the user directly; if tools,
  permissions, visibility, or material ambiguity prevent reliable judgment, it
  stops cleanly and returns a fail-closed gap report for its PR.

## Endpoint discovery and concurrent Git safety

1. Identify every PR's canonical repository, PR/MR ID, platform, and immutable
   `base` and `head` SHAs before dispatch. If one target is invalid or
   ambiguous, record that PR as stopped/needs clarification without blocking
   valid independent PRs.
2. When multiple PRs belong to the **same local repository checkout**, avoid
   concurrent `git fetch` calls and shared `FETCH_HEAD` races: run **one**
   batched object fetch in the orchestrator using
   `git fetch --no-write-fetch-head --no-tags --no-auto-maintenance <remote> <ref1> <ref2> ...`
   and pass immutable commit SHAs (never `FETCH_HEAD`) to subagents. Otherwise
   let each subagent inspect read-only via platform CLI/MCP tools.
3. Explicitly pass each subagent the paths to `SKILL.md`,
   `review-methodology.md`, the matching platform reference, its immutable
   target metadata, and any additive user criteria—do not assume subagents
   automatically inherit repository instructions or preload Skills.

## Parallel dispatch, nesting, and sequential fallback

- Dispatch one subagent per valid PR in parallel, respecting active runtime
  concurrency limits (and batching in waves when given many PRs).
- Do not artificially forbid nested helper subagents: if an individual PR
  subagent encounters a large or cross-cutting PR, it may use
  [Optional read-only helper subagents](../../../references/code-review/review-methodology/review-methodology.md#optional-read-only-helper-subagents)
  when the runtime supports nesting, or degrade smoothly to single-context
  review if depth or concurrency limits apply.
- **No-subagent fallback:** When the active runtime does not support subagent
  delegation, review each PR sequentially one at a time—finishing each PR's
  complete review before opening the next PR's diff or prose—and disclose that
  reviews ran sequentially without isolated subagent contexts.

## Per-PR fault isolation, output, and publication boundaries

- **Independent fault isolation:** A tool failure, unreachable revision,
  permission gap, or ambiguity on one PR stops only that PR and never cancels
  or discards completed independent PR reviews.
- **Output layout:** Present a compact **cross-PR overview table** first (PR
  identifier, reviewed `head` SHA or stop status, recommended verdict, finding
  counts by severity, and any stop/gap note), followed by each PR's complete
  formatted local review report.
- **Per-PR publication boundary:** Handle user confirmation (in interactive
  sessions without upfront authorization) and authorized remote publication
  independently per PR. For each PR authorized for publication, re-verify
  remote `head` SHA and open state immediately before submitting, publish only
  within that PR's authorized scope, and verify published results. If one PR's
  `head` moved, closed, or hit a platform restriction, abort publication only
  for that PR and report honestly without blocking other verified PRs.

---
name: workflow-watch-pull-request
description: Use when watching or resuming a pull request through ongoing review and CI activity.
---

# Watch a pull request

Own PR observation, authority boundaries, external operations, and the
continuing watch loop. Keep item decisions separate from whether to execute,
wait, or finish: a human-owned blocker or mutation freeze never stops safe
observation.

## Establish or resume the watch

Read [Establish the watch contract](references/establish-watch-contract.md) and
[Security boundaries and trust transitions](../../knowledge/security/security-boundaries.md)
before observing or mutating. On resume after execution stopped, re-observe
current Git/PR reality and reconcile any unfinished unknown-effect operation via
[Reconcile an unknown effect](references/reconcile-unknown-effect.md) before
dependent work.

If the PR is a draft and accepted intent may include entering review, also read
[Ready for review](references/ready-for-review.md). Defer
[Hand off](references/hand-off.md) until entering a handoff branch; if it was
read earlier and any waiting round, fix cycle, resumption, or compaction
occurred since, re-read it immediately before reporting. Re-establish the
contract whenever observation invalidates the watched PR identity, trusted
control revision, accepted intent, access, safe workspace, or mutation boundary.

## Observe and classify

Begin every new watch, resumed watch, and post-wait cycle with one complete
observation before mutating:

1. Read [Observe and classify the PR state](references/observe-and-classify.md)
   to capture the complete current PR snapshot (identity, aggregate diff,
   reviews/threads, CI, and automated-review publication state).
2. For each new or materially changed feedback batch (an earlier batch never
   decides a new one), ensure
   [Independent collaboration](../../references/foundation/independent-collaboration.md)
   is in context, then read and apply
   [Code review feedback handling](../../references/code-review/feedback-handling.md)
   using the contract's trusted scope basis.
3. Classify what can execute autonomously, what is still progressing, any local
   pauses or PR-wide freeze, and whether factual metadata or draft readiness
   applies. If verified observation shows the PR closed unmerged or reversed
   direction invalidating a stacked speculative draft, follow
   [Speculate on a confirmed next subtask](references/speculate-next-task.md) to
   invalidate it before choosing the next action.

## Choose the cycle action

Take the first matching branch:

1. **PR merged or closed:** verify and report the terminal state via
   [Hand off](references/hand-off.md).
2. **Safe observation cannot continue** (unusable identity, visibility, or
   runtime that cannot be restored autonomously): report an interrupted watch
   via [Hand off](references/hand-off.md).
3. **Executable autonomous work remains** (not blocked by a dependency, local
   pause, or PR-wide freeze): run the selected operations below.
4. **Relevant automation can still produce an expected result autonomously:**
   if an explicitly confirmed next subtask has no prior speculative draft
   attempt, check
   [Speculate on a confirmed next subtask](references/speculate-next-task.md)
   first; then run one waiting round via
   [Wait for results](references/wait-for-results.md).
5. **All relevant automation settled with definite retrieved results, results
   are classified, no autonomous work remains executable, and no unknown effect
   blocks verification:** verify and report normal completion via
   [Hand off](references/hand-off.md).
6. **A required automatic result is unsettled, needs human intervention, and no
   independent work or automation can advance:** report an interrupted watch via
   [Hand off](references/hand-off.md).

Failed, cancelled, or timed-out runs are definite results to classify first.
Human-owned blockers or deferred work under a freeze still permit normal
completion once relevant automation settles, whereas required human approvals
do not skip waiting for running automation. Missing evidence never establishes
completion.

## Execute admitted operations

Run only operations admitted by the current classification:

- **Source fixes:** implement and validate using the active project's workflows
  and shared feedback verification, then publish via
  [Publish fixes](references/publish-fixes.md).
- **Review replies and thread resolution:** apply
  [Reply and resolve](references/reply-and-resolve.md) after selected work
  completes and any source fix is published.
- **Factual title or description maintenance:** apply
  [Update PR metadata](references/update-pr-metadata.md).
- **Transient CI replay:** invoke the admitted validation-only replay unit once.
- **Post-remediation automated review trigger:** invoke the admitted
  full-evaluation trigger or full workflow rerun once after confirming the
  remediation is visible and no review already started, then return to
  observation.
- **Entering review:** apply [Ready for review](references/ready-for-review.md)
  and start a fresh observation afterward before dependent mutations.

On any timeout or unknown mutation result, read
[Reconcile an unknown effect](references/reconcile-unknown-effect.md) before
dependent work or retry. If new evidence changes a remedy or admission,
withhold affected operations and return to observation/classification. After an
ordinary successful step, proceed to the next dependent step directly; once the
cycle's admitted work completes, return to observation (a newly pushed head
requires its own automation results before normal completion).

## Completion criteria

Before emitting any handoff report, ensure
[Hand off](references/hand-off.md) was read freshly in the exit step
(re-reading it immediately after any waiting round, fix cycle, resumption, or
compaction), re-ground the summary in the live PR description, linked issue or
accepted intent, and complete PR contribution diff (`base...head` /
`merge-base(base, head)..head`) (or the last confirmed state when an
interruption blocks live observation), and include the
self-contained IM review-request draft whenever a colleague action remains (or
a brief PR purpose and aggregate-change anchor in the outcome report when no
colleague draft applies). Complete only after reporting a verified normal or
terminal outcome. If execution stops earlier, report an interruption honestly
and preserve any unrecoverable resume facts (accepted intent, unknown effects,
speculative draft attempt); never claim monitoring continues after execution
ends.

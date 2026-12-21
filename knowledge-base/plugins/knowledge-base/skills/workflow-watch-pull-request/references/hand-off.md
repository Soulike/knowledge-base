# Hand off

Verify and report the outcome chosen by the main workflow (normal completion,
terminal PR, or interruption), and include a copy-paste colleague message draft
when a teammate needs to take the next step.

## Verify the final state

Before reporting, reconcile any unknown remote effects via
[Reconcile an unknown effect](reconcile-unknown-effect.md), capture and
classify one final complete PR snapshot per
[Observe and classify](../SKILL.md#observe-and-classify), and recompute
[Choose the cycle action](../SKILL.md#choose-the-cycle-action) from that live
snapshot. Return to the watch loop to run that selected branch only when the
recomputed cycle action selects executing autonomous work or waiting; otherwise
report the recomputed handoff outcome below. If an interruption prevents effect
reconciliation or a complete final snapshot, report the last confirmed state,
missing evidence, and unknown effects honestly; never report an interrupted
watch as normally complete.

## Report the outcome

Lead with the PR identity, current head, and outcome:

- **Normal completion:** All relevant current-head automation settled and no
  autonomous work remains. Report remaining human decisions/interventions, an
  explicitly retained draft stopping point, or merge readiness (failed checks
  can remain only with their human-owned blocker explained—they never leave a
  PR ready to merge).
- **PR terminal:** Another actor merged or closed it; report the observed final
  state without reopening or waiting on irrelevant jobs.
- **Interrupted:** Observation/runtime could not continue or required
  automation is blocked on human intervention; identify missing results and
  preserve any unrecoverable resume facts.

Summarize published fixes, validation, replies, resolved threads, triggered
reruns/reviews, deferred work, and any speculative draft attempt. If a
speculative draft may still have a live worker in a turn-scoped runtime, apply
[Coordinate during the watch and at handoff](speculate-next-task.md#coordinate-during-the-watch-and-at-handoff)
first, then report the draft's status, branch, worktree path, starting base
commit, any unconfirmed-shutdown caveat, and that takeover waits for explicit
user continuation.

For each remaining **human-owned item**, link the blocker, state why it needs a
human, and give concrete options, tradeoffs, and a recommendation (for required
out-of-scope work: expand scope, authorize one separately scoped follow-up
issue, or defer; for recurring/disproportionate remediation: accept the
limitation, pick a smaller remedy, or fund the broader guarantee).

State clearly that monitoring has ended. If a speculative draft finishes after
handoff before the user replies, update its status per
[Speculate on a confirmed next subtask](speculate-next-task.md) without
restarting the PR watch or rebasing/pushing; if the user instructs continuing
to that subtask, follow
[Take over on user continuation](speculate-next-task.md#take-over-on-user-continuation)
(continuing never authorizes merge).

## Draft a colleague handoff message (when applicable)

When the verified final state leaves a concrete action for a colleague—initial
review/approval on a clean ready PR, re-review after addressing a **human**
reviewer's comments, weighing in on an open design/scope tradeoff, or
unblocking an external permission/CI/merge prerequisite—append a separate,
ready-to-copy message draft. Never send messages automatically or mutate PR
reviewers/assignees (human-only per
[Bound autonomous effects](establish-watch-contract.md#bound-autonomous-effects)).

Omit the draft when no colleague action is needed (merged/closed PR, local
author/env interruption, unfinished draft with no feedback ask, author-blocked
fixes, or already-approved PR awaiting author merge).

Format in plain chat-friendly Markdown matching the conversation language (no
`<details>` or complex tables; roughly 1–3 lines for a small PR, 4–6 lines for
a typical PR; for multiple PRs, group into a compact per-PR list or separate
drafts per distinct recipient):

1. **PR link and brief context:** One sentence on what it does and why (for
   human re-review, lead with what changed since their review—never frame
   automated/bot fixes as a human re-review).
2. **Exact ask:** Review and approve, re-review, weigh in on a specific
   decision (noting approval is not requested yet if asking only for
   direction), or perform a concrete unblock step—without coaching how to
   review.
3. **Verified status:** Concise scope cue plus actual CI/automated-review
   status and any caveats or skips observed in the final snapshot. Exclude
   watch internals (polling intervals, CI reruns, bot thread counts, raw SHAs,
   or local speculative-draft worktrees).

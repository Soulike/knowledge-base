# Hand off

Use the outcome selected by the main workflow: normal completion, a terminal
PR, or an interruption. This reference verifies and reports that outcome and,
when the verified state leaves a concrete action for a colleague, drafts a
concise colleague-facing handoff message; it does not introduce another
stopping rule.

## Verify the final state

Reconcile unknown operation results before dependent actions or claiming their
completion. For every outcome, retrieve one final complete paginated PR snapshot and compare the
identity, head, comments, review threads, CI, automated review publication,
reviews, and merge requirements with the expected state. Apply the main
workflow's cycle decision to the actual snapshot again.

Return to observation when the state differs or the decision selects more
work or waiting. Preserve any governing freeze while reclassifying new items.
Finish the handoff only when the actual state supports the selected outcome.
If the interruption itself prevents reconciliation or a complete final capture,
report the last confirmed state, unavailable evidence, and unknown effects
explicitly; do not describe an interrupted watch as normally complete.

## Report the outcome

Begin the handoff with the PR identity, current head, and selected outcome.
Summarize relevant automatic results and
published review evidence, remaining merge requirements, published fixes,
validation, replies, resolved threads, triggered automated review reruns,
deferred work, and any speculative draft dispatched for a confirmed next
subtask. Before ending the turn when a speculative draft is `running`, `unknown`, or
`obsolete` with a potentially still-live worker, apply
[Handle watch completion and post-watch updates](speculate-next-task.md#handle-watch-completion-and-post-watch-updates)
for turn-scoped runtimes, then report the draft's current status, branch,
worktree path, starting base commit, any unconfirmed worker-shutdown note, and
that takeover waits for the user's explicit continuation instruction. Distinguish:

- **Normal completion:** the main completion gate passes. Report the concrete
  human decisions or interventions that remain, an accepted draft stopping
  point, or readiness for human merge. Definite failed checks can remain only
  with their non-autonomous disposition and blocker explained; they do not make
  the PR ready for merge. Human merge readiness requires every other visible
  merge condition to be satisfied.
- **PR terminal:** another actor merged or closed it. Report the observed
  terminal state without reopening it or waiting for irrelevant later jobs.
- **Interrupted:** execution or necessary observation could not continue, the
  runtime stopped, or unsettled automation requires human intervention and no
  independent work or expected result can advance. Identify the missing
  results and preserve the contract's resume checkpoint. Do not report that
  the normal completion gate passed.

For each human-owned item, link the blocker, explain the authority or decision
boundary, and present concrete viable options, consequences, and a
recommendation. For required out-of-scope remediation, the choices may be to
expand intent and reassess the whole change, authorize one separately scoped
follow-up issue, or defer without creating an issue. Issue creation still
requires the contract's exact one-shot authority.

For a proportionality decision, include the original concern and realistic
impact; the applicable guarantee or quality standard and whether it is
violated; permanent state, coordination, lifecycle, testing, or maintenance
responsibility already introduced or required next; and the causal relationship
between later findings and earlier remedies. Explain whether accepting the
limitation, selecting a smaller sufficient remedy, or funding the broader
guarantee remains viable. Identify preserved work and its dependencies.

State that monitoring has ended. Normal completion describes all known relevant
automatic results having been handled; it does not promise that future external
activity cannot change the PR. If a dispatched speculative draft finishes after
this handoff before the user responds, follow
[Speculate on a confirmed next subtask](speculate-next-task.md) to record and
sync its draft status without restarting this PR's watch or preemptively
rebasing or pushing. After a human answer, apply only the authorized
decisions and interventions, then ask whether to resume watching unless the
same message already requests it. When the user instead instructs continuing to
the confirmed next subtask, follow
[Speculate on a confirmed next subtask](speculate-next-task.md#take-over-on-user-continuation)
to wait for any live draft subagent to finish and take over its work. Continuing
never authorizes merge.

## Draft a colleague handoff message

After the author-facing outcome report above, include a separate,
ready-to-copy message draft for the author to send to colleagues whenever the
verified final state leaves a concrete next action for another person. Keep
this draft separate from the author-facing watch report and output it as
copy-pasteable text only—never send external messages automatically or mutate
PR reviewers or assignments (which remain human-only per
[Bound autonomous effects](establish-watch-contract.md#bound-autonomous-effects)).

### Decide whether to include a draft

- **Include** when a colleague's action is the verified next step, such as:
  - initial review and approval on an open, ready PR whose required checks and
    automated review settled cleanly;
  - re-review after publishing fixes or replies for an earlier **human**
    reviewer's feedback;
  - weighing in on an open design, contract, scope, or tradeoff decision that
    needs a colleague or owner (including an accepted draft stopping point
    explicitly meant for early directional feedback); or
  - unblocking an external prerequisite, permission, workflow approval,
    non-author CI/infra failure, or coordinated merge (even when the watch
    ended as an interruption because that colleague-owned blocker prevented
    automation from settling).
- **Omit** when no colleague action is needed or pinging a colleague would be
  premature: a merged or closed PR with no colleague follow-up, an interruption
  caused by local environment, runtime, or author credential/visibility issues,
  an intentionally unfinished draft with no early-feedback ask, a PR still
  blocked on author-owned fixes or private scope choices, or an already
  approved PR waiting solely for the author to merge.
- **Ambiguous ownership:** When a remaining human decision could be settled
  either by the author alone or with a teammate, keep the options in the
  author-facing report and include a brief colleague-consult draft only when
  external input is plausibly needed, explicitly labeled as optional.

### Structure each PR entry

Use plain chat-friendly formatting (short lines, simple bullets, bold, and
clickable links—avoid GitHub-only syntax such as `<details>` blocks or complex
tables) matching the active conversation language unless the user requests
another. Give each PR needing a colleague:

1. **PR link and brief context:** Link the PR (and issue if helpful) and state
   in one concise sentence what it accomplishes and why. When returning to a
   **human reviewer** after addressing their earlier comments, lead with what
   changed—or stayed intentionally unchanged and why—since their review rather
   than re-explaining the whole PR. Never frame fixes for automated or bot
   review comments as a human re-review when no human has reviewed the PR yet.
2. **What the colleague needs to do:** State the exact ask up front—review and
   approve, re-review, confirm a specific design or tradeoff question (noting
   that approval is not requested yet when asking only for direction), or
   perform a specific unblocking action. Do not coach the colleague on how to
   review or invent focus areas to inspect on a routine review. Add extra
   context only when there is a real unresolved question or tradeoff needing
   their decision, a non-obvious out-of-scope boundary, or already-checked
   troubleshooting for an unblock request.
3. **Scope and verified status:** Add one short cue for effort and verified
   state from the final snapshot (approximate size or core files versus tests
   and generated files, plus actual CI and automated-review status). Report
   caveats, skipped checks, draft state, or blocking failures honestly—never
   claim checks passed or merge readiness unless verified in the final
   snapshot.

Keep the message scannable rather than a wall of text:

- Scale length to complexity: 1–3 lines for a small or single-purpose PR;
  roughly 4–6 lines for a typical single PR.
- Omit optional context that does not apply (open questions, out-of-scope
  notes, troubleshooting details) rather than writing placeholders such as
  `None`.
- Exclude watch-loop internals and author telemetry: polling intervals, CI
  reruns, counts of resolved bot threads, raw commit SHAs, file-by-file
  changelogs, and local speculative-draft worktree state.

### Handle multiple PRs

When handing off multiple PRs together (for example, several PRs completed in
the same session or grouped at the user's request), treat them as independent
PR entries using the same core elements—PR link, brief context, colleague ask,
and verified status—rather than repeating a full multi-paragraph template per
PR:

- **Shared or unknown recipients:** Default to one compact numbered or bulleted
  list, tightening each PR to 1–2 concise lines so the message stays scannable.
  Share one short opening context line only when the PRs belong to the same
  parent task, and note a review or merge order only when a real dependency
  exists.
- **Distinct known recipients or channels:** Emit separate, self-contained
  copy-pasteable drafts per recipient or group rather than mixing unrelated
  asks into one message.
- **Eligible PRs only:** Include only PRs that meet the inclusion criteria
  above (including an accepted early-feedback draft if explicitly intended);
  keep still-running, author-blocked, or otherwise excluded PRs out of the ask.

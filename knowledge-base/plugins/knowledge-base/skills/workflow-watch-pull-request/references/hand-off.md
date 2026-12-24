# Hand off

Verify and report the outcome chosen by the main workflow (normal completion,
terminal PR, or interruption), and include a standalone, chat-ready colleague
review-request draft whenever a teammate needs to take the next step.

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

When no colleague handoff draft applies below (for example, an intentionally
retained draft with no feedback ask, an author-owned blocker or decision, an
already-approved PR awaiting author merge, a local/author interruption, or a
terminal PR), add 1–2 plain-language sentences right after the outcome
anchoring why the PR exists and what its current aggregate change
does—grounded in available live PR sources (the PR description, linked issue or
accepted intent, and PR contribution diff, i.e., `base...head` /
`merge-base(base, head)..head`) or the last confirmed state
when an interruption blocks live observation—so a returning author can orient
immediately after a long watch.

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
review on a clean ready PR, re-review after addressing a **human** reviewer's
comments, weighing in on an open design/scope tradeoff, or unblocking an
external permission/CI/merge prerequisite—append a separate, ready-to-copy
instant-messaging draft. Never send messages automatically or mutate PR
reviewers/assignees (human-only per
[Bound autonomous effects](establish-watch-contract.md#bound-autonomous-effects)).

Omit the draft when no colleague action is needed (merged/closed PR, local
author/env interruption, unfinished draft with no feedback ask, author-blocked
fixes, or already-approved PR awaiting author merge).

### Re-ground in live PR sources before drafting

Write this message as a **self-contained cold-reader brief** serving two
readers in order: first the returning author doing a preliminary sanity check
after a long watch, then a colleague in instant messaging who has zero session
or issue context.

Never draft from watch memory, the PR title alone, or only the latest fix
cycle. Whenever waiting rounds, fix cycles, resumption, or compaction occurred,
re-read the accepted PR intent (including any linked issue's problem statement
for context), the current PR title and description, and the complete PR
contribution diff (`base...head` / `merge-base(base, head)..head`) before
writing (falling back to the last confirmed
state only when an interruption blocks live observation). State only
background, behavior, and design rationale supported by those verified sources
or settled session decisions—never invent motives or tradeoffs.

### Format for instant messaging

Match the active conversation language and write **2–4 short, natural,
unlabeled chat paragraphs** ready to paste straight into instant messaging:

- Keep formatting clean for raw copy-paste: avoid bold template labels (such as
  `Background:` or `Changes:`), `>` blockquote wrappers, Markdown `[text](url)`
  link syntax, `<details>`, complex tables, and excessive code backticks. Use a
  bare clickable PR URL.
- **Omit issue numbers and issue links** (such as `#123` or `fixes #123`): chat
  readers will not click through to an issue to understand a message, and the
  PR itself carries issue traceability. Inline the actual problem or goal in
  plain language instead. Include a non-PR link only when the colleague must
  open that page to act (such as a blocked workflow run in an unblock request).
- **Multiple PRs:** When handing off several eligible PRs to shared or unknown
  recipients, use one compact numbered list with a brief opening ask (adding
  one shared context line only for a shared parent task, and review/merge order
  only for a real dependency). Give each entry a plain-language subject line, a
  bare PR URL, and 2–3 concise sentences covering why it exists, what changed
  (with key rationale or caveats when relevant), and verified status. For
  distinct known recipients, emit separate self-contained drafts. Keep
  still-running, author-blocked, or otherwise ineligible PRs out of the ask.

### Cover the cold-reader information contract

Ensure a cold reader can understand the PR from the message alone without
opening an issue or decoding the diff first:

1. **Ask, plain-language topic cue, and bare PR URL:** Open with a natural ask
   paired with a concise plain-language topic cue (so chat notification
   previews and multi-PR workflows identify the PR immediately) and the bare PR
   URL.
   - For a ready PR open for normal review, **ask to review—never request or
     command approval** (approval is the reviewer's own decision; mention
     approval only to disclaim it when asking solely for early directional
     feedback, noting that formal review/approval is not needed yet).
   - For a **human re-review**, state that their earlier comments were
     addressed and ask for another look—never frame fixes for automated/bot
     review comments as a human re-review.
   - For a design/tradeoff question or unblock request, state the exact
     question or concrete action needed, without coaching how to review a
     routine PR.
2. **Why this PR exists (problem or goal):** In plain teammate language, state
   what was broken, painful, or missing—what fails or stays blocked if this PR
   is not merged. Include this even for small PRs. (For a human re-review, lead
   with what changed—or stayed intentionally unchanged and why—since their
   review instead of re-explaining the whole PR.)
3. **What changed and why this approach:** Describe the observable user-,
   system-, or workflow-level change in plain words rather than narrating diffs,
   edited file paths, or session-internal jargon. Whenever the approach is not
   self-evident, add 1–2 sentences explaining the key design reasoning,
   tradeoff, rejected alternative, or intentional out-of-scope boundary so the
   author and colleague do not have to reverse-engineer why it was built this
   way (omit only for genuinely trivial, single-obvious-fix changes; never omit
   rationale merely to shorten the message). For an unblock request, include
   already-checked troubleshooting briefly so the colleague does not repeat it.
4. **Scope feel and honest verified status:** Add a short effort/surface cue
   (such as core modules versus tests or generated files) plus actual CI and
   automated-review outcomes from the final snapshot **and any real
   verification caveat, skipped check, draft state, prerequisite dependency, or
   post-merge validation gap**—even when all CI checks are green (for example,
   when a workflow self-check ran against the target branch rather than the
   PR's updated config). Exclude watch-loop internals (polling intervals, CI reruns, bot
   thread counts, raw SHAs, or local speculative-draft worktrees), and never
   describe resolved bot comments in phrasing that implies prior human review.

Avoid two recurring failure modes: writing a **file-and-mechanism work report**
that lists edits without explaining why the PR needs to exist (translate into
problem, observable behavior, and rationale instead), and writing a
**low-information brush-off** after a long watch that merely asks for review
with a title paraphrase or only the final fix round (re-ground in live PR
sources and synthesize the full cold-reader brief instead).

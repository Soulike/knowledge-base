# Speculate on a confirmed next subtask

Speculative drafting is optional local work on an explicitly confirmed next
subtask. It does not change the watched PR's mutation freeze, human-only merge
rules, or completion. Use this reference when the watch selects the option
during waiting or the user explicitly asks to continue to the next subtask
after handoff.

## Eligibility and single-attempt cap

Attempt at most **one** local speculative draft subagent for one confirmed next
subtask only when all of the following hold:

1. **Explicitly confirmed subtask:** The user has already provided or confirmed
   the immediate next subtask in the current plan with no ambiguity. Never pick
   an unconfirmed item from an issue tracker or backlog; when unsure, skip.
2. **No prior attempt for this subtask:** The watch checkpoint reliably shows
   no prior speculative draft attempt for this subtask and no other speculative
   draft worker is active. A recorded attempt consumes the option, including
   after resumption or a setup or dispatch failure.
3. **Trust, isolation, and linked worktree:**
   - The watch contract allows local execution, and the draft workspace and
     worker follow
     [Keep PR-controlled content out of the authority path](establish-watch-contract.md#keep-pr-controlled-content-out-of-the-authority-path):
     for a stacked subtask branching from the watched PR head, that source is
     trusted or verified against accepted intent, and the worker runs without
     remote-mutation credentials.
   - The main Agent is already working inside a linked Git worktree (for
     example, `git rev-parse --git-dir` differs from
     `git rev-parse --git-common-dir`), rather than the primary clone. Working
     directly in the primary clone indicates concurrent worktrees cannot be
     assumed safe; skip when in the primary clone or unable to verify.
   - A second linked worktree will not conflict with the main workspace over
     shared build directories, lockfiles, ports, or local daemons; skip if
     non-interference is uncertain.
4. **Runtime and PR timing:** The runtime supports async background subagents
   and isolated linked worktrees; the watched PR is still open, current-cycle
   autonomous fixes are already pushed, and the next subtask does not depend on
   an unsettled human design choice on the watched PR.

When any condition is unmet or uncertain, skip speculative drafting and continue
the normal watch loop. Both independent subtasks (from the target base) and
stacked subtasks (from the watched PR head) qualify when all conditions hold.

## Dispatch the local-only draft

1. Choose an isolated linked worktree path and local branch outside the main
   worktree, note the exact starting base commit SHA (target base for an
   independent subtask, captured watched-PR head for a stacked subtask), and
   record the planned attempt (subtask, worktree path, local branch, and
   starting base commit) in the watch checkpoint before creating resources.
2. Create the linked worktree and local branch, then dispatch one background
   subagent bound strictly to that worktree (without remote-mutation
   credentials) with:
   - the confirmed subtask scope, constraints, and starting base commit;
   - a **local-only** boundary: edit, commit locally (or leave clean local
     changes), and run local checks inside its own worktree only—never push,
     create or update a PR, touch the main worktree, or start another subtask;
   - a handoff summary reporting the starting base commit, changed files and
     local commits, local validation outcomes, remaining gaps, and assumptions
     or PR dependencies.
3. Record the subagent identity in the checkpoint if dispatch confirms it.

Keep the attempt record and any outcome delivered during the watch. A draft
result does not end a [waiting round](wait-for-results.md) early. If setup,
launch, or completion fails or is unconfirmed, leave the worktree and branch
untouched and do not retry or adopt the draft. Continue the independent watch
and report what is known at handoff without waiting for, stopping, or cleaning
up the worker, even if the runtime may terminate it when the turn ends. A late
result does not reopen the watch or require an update after handoff.

## Take over on user continuation

Only after explicit user instruction to continue the subtask, refresh the
target base and consider only a retained, confirmed successful draft. Before
opening its worktree, verify that the recorded worker has stopped and that the
worktree and branch belong to that attempt. For a stacked draft, verify that
the PR was not closed unmerged and the current base contains the expected
prerequisite changes.

If those checks pass, inspect the summary, `git status`, local commits, and
diffs to confirm usable work that fits the current PR and subtask. If any
draft check fails or is uncertain, leave its resources untouched and start the
authorized subtask separately from the updated base once its prerequisites are
met.

From the updated base, transplant only in-scope draft changes above the
recorded starting base commit, including valid uncommitted changes, so earlier
PR commits are not replayed. Resolve any conflicts, compare the integrated diff
against the current base and confirmed subtask scope, and run required
validation. Clean up only the verified attempt's worktree and branch after
successful integration and confirmation that no worker or unrelated work owns
them.

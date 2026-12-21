# Speculate on a confirmed next subtask

Use this reference when a pull-request watch has an explicitly confirmed next
subtask, or when an existing speculative draft needs coordination, handoff, or
takeover.

Speculative drafting is an optional optimization. It never changes the watched
PR's normal completion boundary, mutation freeze, or human-only merge rules, and
it never runs when preconditions are unmet or uncertain.

## Eligibility and single-attempt cap

Attempt at most **one** local speculative draft subagent for one confirmed next
subtask only when all of the following hold:

1. **Explicitly confirmed subtask:** The user has already provided or confirmed
   the immediate next subtask in the current plan with no ambiguity. Never pick
   an unconfirmed item from an issue tracker or backlog; when unsure, skip.
2. **No prior attempt for this subtask:** The watch checkpoint has no prior
   speculative draft attempt for this subtask and no other speculative draft
   worker is active. Once an attempt is recorded—whether it runs, finishes,
   fails during setup or dispatch, or is invalidated—never automatically retry
   or dispatch another speculative subagent on later waiting rounds or after
   checkpoint resume.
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
3. Record the launched subagent identity in the checkpoint.
4. **Setup, dispatch, or interrupted-launch failure:** Never delete the
   checkpoint's attempt record when cleaning up—resource cleanup must not erase
   the single-attempt guard.
   - If worktree creation or dispatch fails cleanly before any worker starts,
     remove only the partial directory and temporary branch created by this
     attempt, record the attempt as failed, and continue normal waiting without
     retrying.
   - If launch times out or watch execution resumes with an unfinished or
     uncertain attempt, check runtime/process evidence before touching disk:
     if confirmed stopped with no usable draft, clean up only this attempt's
     worktree/branch and record it as failed; if confirmed stopped with usable
     local work, keep it for user continuation; if a live worker cannot be
     ruled out, leave the directory untouched and do not launch a second draft
     while normal PR observation continues.

## Coordinate during the watch and at handoff

- **Mid-wait completion:** If the draft subagent finishes during a
  [Wait for results](wait-for-results.md) round, read its output and update the
  recorded draft outcome (without reviving an already invalidated draft), then
  immediately resume waiting against the retained deadline. Do **not** fetch PR
  state, reclassify the PR, reset the polling interval, or emit a PR status
  update early.
- **Routine PR fixes:** Do not interrupt or repeatedly steer a running draft
  worker for ordinary CI or review fixes; reconcile during takeover.
- **Invalidation:** When verified observation shows the watched PR closed
  unmerged or reversed direction invalidating a stacked draft, mark the draft
  invalidated in the checkpoint (sticky—a late worker completion cannot revive
  or adopt it). Remove its temporary worktree and branch only after confirming
  no live worker still owns them.
- **Watch handoff and post-watch updates:** Do not delay reporting the watched
  PR outcome merely to wait for a running draft—except in turn-scoped runtimes
  that terminate background child agents when the main turn ends, where you
  should either wait briefly for completion or stop the worker before ending
  the turn (preserving any invalidation and avoiding mutable working-tree reads
  or deletions if shutdown cannot be confirmed). Report the draft's current
  status, branch, worktree path, starting base commit, any unconfirmed-shutdown
  caveat, and that takeover waits for the user's explicit instruction. If the
  draft finishes after handoff before the user replies, record and concisely
  report its updated status without restarting observation of the finished PR
  (or reconcile it on the next session turn if post-handoff wakeups are not
  delivered). Never preemptively rebase, push, or publish the draft.

## Take over on user continuation

Begin takeover only when the user explicitly instructs continuing to the next
subtask (never automatically because the watched PR merged):

1. **Handle invalidated, running, or uncertain workers:**
   - **Invalidated draft:** Do not adopt it. Remove its temporary worktree and
     branch once no live worker owns them, and start fresh from the updated
     target base.
   - **Still running:** Wait for the worker to finish before inspecting or
     editing its worktree; never interrupt mid-edit.
   - **Unwaitable or unconfirmed shutdown:** If the worker cannot be waited on
     and you cannot confirm it has stopped, leave its directory untouched (never
     edit or force-delete a directory with a possibly active writer) and start
     cleanly on a separate branch/worktree.
2. **Inspect the draft directly:** Once the worker is confirmed stopped and
   usable work exists, read its summary and directly inspect `git status`, local
   commits, and diffs in the draft worktree (capturing valid uncommitted draft
   changes onto the draft branch while excluding build artifacts or unrelated
   files). If the worktree is empty or unusable, start fresh on a new branch.
3. **Transplant onto the updated target base:** Refresh the target base. For a
   stacked draft, verify that the refreshed base actually contains the watched
   PR's expected changes (pause or reconcile if not). On the main working
   branch from that refreshed base, transplant only the draft changes **above**
   the recorded starting base commit SHA (for example, rebasing or
   cherry-picking that range so commits from a squash-merged or rebased watched
   PR are not replayed).
4. **Reconcile, validate, and clean up:** Compare the integrated diff against
   the final landed PR changes and confirmed subtask scope, resolve any
   conflicts or interface adjustments, run the project's required validation,
   and—once verified and confirmed free of any live worker—remove the temporary
   draft worktree and temporary draft branch.

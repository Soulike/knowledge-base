# Publish fixes

The watch contract authorizes an ordinary non-force push to the existing PR
source branch once selected fixes pass validation and the autonomy criteria.
Never force push, use `--force-with-lease`, rewrite published history, or
recreate a deleted source ref.

## Prepare focused commits and check the aggregate diff

1. Group completed fixes into focused ordinary commits—one per independent
   concern (combining concerns only when they share a root cause or coupled
   invariant), naming the technical fix clearly so replies can cite the commit.
   Run focused validation for each fix unit before committing.
2. Before pushing, inspect the **complete aggregate diff** from the captured
   base SHA through the proposed local head (earlier published fixes plus new
   local commits) and run required aggregate validation. Re-verify scope,
   proportionality, and structural coherence per
   [Code review feedback handling](../../../references/code-review/feedback-handling.md#verify-and-account-for-the-handling)
   and
   [Maintained artifact coherence](../../../references/foundation/maintained-artifact-coherence.md):
   if multi-cycle fixes accumulated local structural decay inside the PR's owned
   changes, add a clean behavior-preserving cleanup commit on top and re-run
   aggregate validation; if cleanup would expand scope, alter external
   contracts, or rewrite published history, note it for handoff instead.
3. If this recheck invalidates an item or triggers a PR-wide freeze, preserve
   unpublished commits rather than discarding them: withhold affected units
   (building a clean candidate from the captured source head if independent
   admitted units remain separable and re-validated) or withhold the entire
   push under a PR-wide freeze and return to observation/classification.
4. Once all checks pass, publish all admitted commits together in one push.

## Verify the remote ref before every push

Immediately before each push attempt:

1. Fetch the exact remote source ref through the trusted destination and
   compare its SHA against the current cycle's captured source SHA.
2. If the remote SHA moved, do **not** push—preserve local commits and return
   to complete observation to understand the remote changes first.
3. If the remote ref is missing, do **not** recreate it—re-observe the PR and
   treat a deleted branch as human intervention (unless the PR is already
   terminal).
4. If the SHA matches, run one ordinary non-force push to that exact ref.

## Handle the push outcome

- **Success:** proceed directly to the next dependent step (such as replying to
  handled threads).
- **Non-fast-forward or concurrent-ref conflict:** preserve unpublished commits
  and return to complete observation before deciding whether rebasing or
  revising unpublished work still fits the updated PR; re-validate before any
  new push attempt.
- **Hook, policy, or access rejection:** keep local work, never retry unchanged
  or bypass the control; fix autonomously only if the remedy passes the
  autonomy criteria, otherwise report human intervention required.
- **Unknown result (timeout or lost response):** read
  [Reconcile an unknown effect](reconcile-unknown-effect.md) before replying,
  retrying, or advancing dependent work.

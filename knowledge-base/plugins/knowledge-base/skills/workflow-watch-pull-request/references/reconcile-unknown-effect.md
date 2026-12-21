# Reconcile an unknown effect

A timeout, lost response, or connection error after a write does not tell you
whether it landed. Before retrying or taking dependent work, query the exact
target resource to establish what happened. Retry only when non-completion is
confirmed, the action is still authorized under current state, and replaying
cannot duplicate or clobber a completed effect; otherwise preserve the evidence
and hand the unresolved state to the human.

- **Push:** Fetch the remote source ref. If it equals the intended head or
  descends from it with all fix commits reachable, the push landed (start a new
  observation without replaying). If it still equals the exact pre-push head,
  non-completion is established—a new attempt still requires a fresh pre-push
  check. Treat a missing, divergent, or unexplained ref as human intervention.
- **Reply or thread resolution:** Inspect the target comment/thread for your
  intended reply or resolved state before posting or resolving again.
- **CI replay or automated review trigger:** Query runs for the expected head
  and post-remediation timing. Retry only when non-completion is confirmed and
  no active or completed run already covers that state.
- **Title or description update:** Re-read the PR title and description. If the
  intended text is present, treat it as complete; if another edit appeared or
  state is unclear, leave it for the human rather than overwriting.
- **Ready-for-review transition:** Re-read the PR draft state and complete
  identity per [Ready for review](ready-for-review.md): verified ready at the
  expected base and source repository, ref, and SHA confirms completion; any
  other state (including unchanged draft) stays human-owned without retrying.
- **Authorized follow-up issue:** Query the target repository for an issue by
  the expected actor matching the approved finding. One exact match confirms
  completion; retry only if absence is confirmed, and treat multiple matches or
  unclear visibility as human intervention to avoid duplicates.

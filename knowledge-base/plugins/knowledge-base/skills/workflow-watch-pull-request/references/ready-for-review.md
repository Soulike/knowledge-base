# Ready for review

Use this reference when a watched PR is a draft and the user's accepted intent
includes progressing a completed change through review.

## Authority and single-attempt rule

- Watching an intentionally unfinished draft or merely observing a PR does not
  authorize leaving draft state. Treat review progression as authorized when
  the user asks to finish and watch the PR, handle its review/CI through
  readiness, or stay with it until human input is needed—unless they explicitly
  asked to keep it a draft.
- This covers **one** draft-to-ready attempt per accepted watch intent
  (resuming after interruption does not grant a second attempt without a new
  explicit user instruction). Never convert ready back to draft, request
  reviewers, approve, enable auto-merge, or merge.

## Check readiness before transitioning

Transition from draft to ready only when all of the following hold:

1. **No human reversal:** Inspect the PR's recent draft/ready event history. If
   a human converted this PR back to draft after an earlier ready state (or
   this watch already attempted the transition), leave it as draft and report
   for human decision.
2. **Complete, clean aggregate change:** The published PR completely implements
   accepted intent with no unpublished local work, unresolved blocking
   findings, merge conflicts, failed checks, or open human decisions.
3. **Validation and metadata ready:** Every applicable pre-review check has
   passed (checks that only trigger after leaving draft may remain pending),
   the title and description accurately describe the change, and marking ready
   triggers only ordinary CI, review, and notifications (no known deployment,
   release, spending, or high-impact effect).

## Transition once and verify

1. Immediately before invoking the provider's ready-for-review operation,
   re-check the PR's draft state and base/source SHAs. If anything drifted from
   the classified snapshot, do not transition—return to observation.
2. Record the attempt and invoke the ready-for-review operation once.
3. Re-read the PR state and identity afterward:
   - **Verified ready at expected base/source SHAs:** return to a new complete
     observation before dependent mutations.
   - **Rejection, timeout, unknown result, or unexpected state/SHA:** do not
     retry and do not flip back to draft. Reconcile an unknown result via
     [Reconcile an unknown effect](reconcile-unknown-effect.md) if needed;
     otherwise leave readiness to the human and report the observed state at
     handoff without freezing unrelated safe observation (freeze further
     mutations only if the PR identity or target base unexpectedly changed).

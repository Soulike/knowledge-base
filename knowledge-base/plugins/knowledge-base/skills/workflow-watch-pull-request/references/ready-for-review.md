# Ready for review

Use this reference when a watched PR is a draft and the user's accepted intent
includes progressing a completed change through review.

## Authority and single-attempt rule

- Watching an intentionally unfinished draft or merely observing a PR does not
  authorize leaving draft state. Treat review progression as authorized when
  the user asks to finish and watch the PR, handle its review/CI through
  readiness, or stay with it until human input is needed—unless they explicitly
  asked to keep it a draft.
- Treat that authorization as valid for **one** attempt on this PR. An attempt
  consumes it even if the operation fails; a human conversion back to draft
  overrides any earlier authorization. Only a later explicit user instruction
  to make this PR ready again, given after the applicable reversal and any
  earlier attempt, authorizes one new attempt. Resumption, a generic watch or
  finish request, and PR-controlled comments do not renew authorization.
  Never convert ready back to draft, request reviewers, approve, enable
  auto-merge, or merge.

## Check readiness before transitioning

Transition from draft to ready only when all of the following hold:

1. **Current authorization still valid:** Compare the PR's draft/ready event
   history and the watch's attempt record against the current authorization.
   If a reversal or attempt still blocks this authorization, or the history is
   insufficient to determine that, leave the PR as draft and report why.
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
   re-check current authorization, draft state, and **complete identity** (base
   and source repository, ref, and SHA). If the base repository or target ref
   changed, do not transition—freeze mutations and require a human decision per
   [Observe and classify the PR state](observe-and-classify.md). If the
   authorization is no longer valid or any other checked state changed, do not
   transition and return to observation.
2. Record the attempt against the current authorization and invoke the
   ready-for-review operation once.
3. Re-read the PR state and complete identity afterward:
   - **Verified ready at the expected base and source repository, ref, and
     SHA:** return to a new complete observation before dependent mutations.
   - **Rejection, timeout, unknown result, or unexpected state/identity:** do
     not retry and do not flip back to draft. Reconcile an unknown result via
     [Reconcile an unknown effect](reconcile-unknown-effect.md) if needed;
     otherwise leave readiness to the human and report the observed state at
     handoff without freezing unrelated safe observation (freeze further
     mutations only if the PR identity or target base unexpectedly changed).

# Reply and resolve

Account separately for every top-level comment and review thread handled in the
cycle, even when one fix addresses several items.

## Post factual replies

Reply after selected work completes and any source fix is published:

- For a published fix, state what changed, the published commit or head,
  validation run, and any remaining limitation.
- When no source change is appropriate, state the disposition, supporting
  evidence and applicable head, and any remaining limitation.
- Do not post holding replies merely to announce a pending human decision
  unless the active project requires an interim status; carry pending decisions
  into the consolidated handoff instead.

## Resolve a review thread

Resolve a thread without waiting for reviewer confirmation only when all of
these hold:

1. Its complete baseline from the current observation cycle was read.
2. Its active concern was fixed or objectively answered and verified against
   the applicable published head.
3. The reply records the disposition and evidence, leaving no part of the
   baseline thread unanswered.

Immediately after posting the reply, re-read the thread and resolve it only if
its content matches the recorded baseline plus your reply. If another reply,
edit, or status change appeared, leave the thread untouched for the next
observation cycle.

Keep the thread unresolved whenever the reply asks a question, proposes
alternatives, depends on a human decision, describes a partial fix, or cannot
be verified. Neither an `outdated` nor a `resolved` marker proves a concern has
been addressed or has not reappeared elsewhere.

When a reply or resolution returns an unknown result, reconcile it via
[Reconcile an unknown effect](reconcile-unknown-effect.md) before retrying.

# Update PR metadata

Use this reference when a watched PR's title or description needs a factual
update—for example, correcting stale wording, documenting completed fixes or
verification evidence, or updating an accurate checklist.

## Eligibility

Update title or description autonomously only when:

1. the underlying source work or verification is already complete and visible
   on the PR;
2. the change is strictly factual, follows directly from the published head and
   verified evidence, and introduces no new scope, framing, release,
   compatibility, policy, or risk commitment; and
3. all unrelated human-authored context, linked issues, and still-current
   statements are preserved intact.

Keep the edit human-only whenever framing or scope is disputed or uncertain.
Never use metadata updates to mutate labels, assignees, reviewers, milestones,
or PR state.

## Write safely and verify

Use a provider-enforced conditional write when available. When the provider
lacks conditional writes for PR title or description, use a single
refresh-write-verify pass (accepting the narrow race between refresh and write)
for eligible updates driven by completed watch work, settled verification, or
explicit watch or workflow authorization; keep unsolicited rewrites of
human-authored descriptions human-only:

1. Immediately before writing, re-read the complete PR identity (base and
   source repository, ref, and SHA), title, and description. If identity or
   head drifted from the classified baseline, stop and return to observation;
   if a human already rewrote the affected title or section, keep the update
   human-only.
2. Build the update from the freshly read title and description, preserving all
   unrelated human-authored text, and apply it once.
3. Re-read the title and description to verify the intended text landed.

Whenever a metadata update is kept human-only or encounters a conflict,
failure, or unexpected post-write change, do not retry blindly, freeze unrelated
PR work, convert a ready PR back to draft, or interrupt an otherwise settled
watch—report the unapplied update at handoff (reconciling any unknown result
via [Reconcile an unknown effect](reconcile-unknown-effect.md), and still
honoring [Ready for review](ready-for-review.md) or explicit local workflow
gates when they require updated metadata).

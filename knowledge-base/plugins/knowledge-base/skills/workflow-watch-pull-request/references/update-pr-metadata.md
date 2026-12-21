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

- **Ordinary factual updates:** Require a provider-enforced conditional write
  so concurrent human edits cannot be silently overwritten. When the provider
  does not support conditional writes for PR title/description, keep ordinary
  metadata updates human-only.
- **Automated-review remediation exception:** When completing an admitted
  automated-review remediation requires updating a factually stale title or
  description and the provider lacks conditional writes, use a single
  refresh-write-verify pass (accepting only the narrow window between refresh
  and write):
  1. Immediately before writing, re-read the complete PR identity (base and
     source repository, ref, and SHA), title, and description. If identity or
     head drifted from the classified baseline, stop and return to observation;
     if a human already rewrote the same section, keep the update human-only.
  2. Build the update from the freshly read title/description and apply it once.
  3. Re-read the title and description to verify the intended text landed. On a
     conflict, failure, or unexpected post-write change, leave the metadata
     update for the human and report it at handoff rather than retrying blindly
     or freezing unrelated PR fixes.

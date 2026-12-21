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

## Refresh, write, and verify

1. Immediately before writing, re-read the current PR identity, source head,
   title, and description. If the PR identity or head drifted from the
   classified baseline, stop and return to observation; if a human concurrently
   rewrote the same section, keep the update human-only rather than overwriting
   their edit.
2. Build the update from the freshly read title/description and apply it once.
3. Re-read the title and description to verify the intended text landed. On a
   conflict, failure, or unexpected concurrent edit, leave the metadata update
   for the human and report it at handoff rather than retrying blindly or
   freezing unrelated PR fixes.

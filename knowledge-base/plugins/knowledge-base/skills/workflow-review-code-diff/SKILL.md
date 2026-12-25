---
name: workflow-review-code-diff
description: Use when reviewing local or Git diffs—uncommitted or staged edits, commits, commit ranges, or branch changes.
---

# Review a code diff

Review local or Git repository changes read-only using a bias-resistant,
evidence-backed workflow, and deliver a clear local review recommendation.

## Workflow

1. **Load core references and establish safety boundaries:**
   - Resolve packaged links relative to this `SKILL.md`. Read
     [Change review](../../references/code-review/review-methodology/change-review.md)
     and
     [Code review methodology](../../references/code-review/review-methodology/review-methodology.md)
     in full. Apply the shared safety, reliability, and guidance-selection
     rules starting now.
2. **Resolve and verify comparison endpoints:**
   - Read and apply [Selecting Git change comparison endpoints](../../knowledge/git/change-comparison-semantics.md)
     to pin exact comparison endpoints (immutable commit SHAs or working-tree
     state against an immutable base SHA), keeping three-dot merge-base
     comparisons (`A...B`) distinct from two-dot direct tree comparisons
     (`A..B`).
   - When the user did not specify an explicit target:
     1. If unambiguous uncommitted changes exist (staged, unstaged, or
        untracked files) with no competing local branch-review ambiguity,
        review the working tree against `HEAD`.
     2. Otherwise, if the working tree is clean on a feature branch ahead of
        its target branch, review `merge-base(target, HEAD)..HEAD`.
     3. Whenever genuine ambiguity exists (such as both uncommitted changes
        and unpushed branch commits, a clean default branch with no local
        changes, or an undetermined target branch), present the detected
        candidates and stop to ask the user which diff to review. In
        non-interactive execution without explicit endpoints, fail closed and
        report the missing comparison target instead of guessing.
   - Verify the resolved endpoints exist and the diff is non-empty. If a
     revision is unreachable or the diff is empty, stop and report the exact
     state.
3. **Check incremental eligibility (conditional):**
   - [Establish comparison-base authority](../../references/code-review/review-methodology/change-review.md#establish-comparison-base-authority),
     then follow
     [Select full or incremental review](../../references/code-review/review-methodology/change-review.md#select-full-or-incremental-review).
     A verifiable prior review baseline may be a user-supplied prior
     commit or round, an earlier review turn in this session, or a
     caller-supplied review-state snapshot.
4. **Execute the review and lock the verdict:**
   - Run Passes 1 and 2 via [Change review](../../references/code-review/review-methodology/change-review.md)
     or follow [Incremental code review](../../references/code-review/incremental-review.md)
     if selected. For either path, use
     [Code review methodology](../../references/code-review/review-methodology/review-methodology.md)
     for shared verification and lock the recommended verdict, findings, and
     severities before advancing to output.
5. **Format and deliver the local review:**
   - Only after Step 4 locks findings, severities, and the recommended verdict,
     read [Code review output](../../references/code-review/review-output.md)
     and deliver the deduplicated local recommendation in the user's
     conversation language (unless another language was requested) without
     re-grading, softening, or dropping locked findings.

## Completion criteria

Complete only when all applicable conditions hold:

- Exact comparison endpoints were verified (or an empty/ambiguous/unreadable
  target stopped cleanly with an explicit report or question).
- Repository files, branches, and working-tree state stayed untouched, and no
  unauthorized candidate code or commands executed.
- The review satisfied every applicable rule in
  [Change review](../../references/code-review/review-methodology/change-review.md),
  [Code review methodology](../../references/code-review/review-methodology/review-methodology.md),
  [Incremental code review](../../references/code-review/incremental-review.md)
  (when incremental), and
  [Code review output](../../references/code-review/review-output.md)—including
  Pass 3a/3b grounded symmetric verification, the pre-output verdict lock, and the
  metadata footer—or stopped cleanly on a reliability limit.

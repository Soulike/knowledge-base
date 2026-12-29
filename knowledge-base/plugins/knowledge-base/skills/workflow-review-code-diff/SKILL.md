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
     [Code review methodology](../../references/code-review/review-methodology.md)
     in full and apply its safety, reliability, and guidance-selection rules
     starting now.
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
   - For a commit-to-commit diff with a prior review baseline to verify
     (user-supplied prior commit or round, an earlier review turn in this
     session, or a caller-supplied review-state snapshot), read
     [Incremental code review](../../references/code-review/incremental-review.md)
     and select **Full** vs. **Incremental** mode before reading framing prose
     or checklists. Otherwise use **Full** mode for the resolved diff,
     including staged, unstaged, and untracked changes.
4. **Execute the review and lock the verdict:**
   - In **Full** mode, run the review pipeline in
     [Code review methodology](../../references/code-review/review-methodology.md#review-pipeline)
     in **Change review** mode, loading each stage reference as that stage
     begins.
   - In **Incremental** mode, follow
     [Incremental code review](../../references/code-review/incremental-review.md).
5. **Format and deliver the local review:**
   - Only after the review locks findings, severities, and the recommended
     verdict, read
     [Code review output](../../references/code-review/review-output.md) and
     deliver the local review recommendation.

## Completion criteria

Complete only when all applicable conditions hold:

- Exact comparison endpoints were verified (or an empty/ambiguous/unreadable
  target stopped cleanly with an explicit report or question).
- Repository files, branches, and working-tree state stayed untouched, and no
  unauthorized candidate code or commands executed.
- The review satisfied every applicable rule in
  [Code review methodology](../../references/code-review/review-methodology.md),
  [Code review verification](../../references/code-review/review-verification.md),
  [Incremental code review](../../references/code-review/incremental-review.md)
  (when incremental), and
  [Code review output](../../references/code-review/review-output.md)—including
  grounded symmetric verification, the pre-output verdict lock, and the
  metadata footer—or stopped cleanly on a reliability limit.

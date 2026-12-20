---
name: workflow-review-code-diff
description: Use when reviewing local or Git diffs—uncommitted or staged edits, commits, commit ranges, or branch changes.
---

# Review a code diff

Review local or Git repository changes read-only using a bias-resistant,
evidence-backed workflow, and deliver a clear local review recommendation.

## Workflow

1. **Load core references and establish safety boundaries:**
   - Resolve packaged links relative to this `SKILL.md`, read
     [Selecting Git change comparison endpoints](../../knowledge/git/change-comparison-semantics.md)
     and [Code review methodology](../../references/code-review/review-methodology/review-methodology.md)
     in full, and evaluate always-applicable or request-indicated installed
     Handbooks, Workflows, and environment Skills at start.
   - Keep the repository strictly read-only and non-executing by default: never
     edit files, switch branches, create commits, or disturb working-tree
     state, and never execute candidate tests, builds, scripts, hooks, or
     package installs unless the user explicitly requested read-only local
     verification, the code is trusted, and no active policy forbids execution.
2. **Resolve and verify comparison endpoints:**
   - Apply [Selecting Git change comparison endpoints](../../knowledge/git/change-comparison-semantics.md)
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
   - Only when a verifiable prior review baseline exists (user-supplied prior
     commit or round, an earlier review turn in this session, or a
     caller-supplied review-state snapshot), read
     [Incremental code review](../../references/code-review/incremental-review.md)
     and establish **Full** vs. **Incremental** mode before reading framing
     prose or checklists.
4. **Execute the review and lock the verdict:**
   - Run the complete three-pass, comparison-base-governed review in
     [Code review methodology](../../references/code-review/review-methodology/review-methodology.md)
     (or the delta-first incremental protocol when Step 3 selects Incremental
     mode), loading
     [Macro design review](../../references/code-review/macro-design-review.md)
     for Pass 2 and
     [Pass 3 checklist selection](../../references/code-review/review-methodology/checklist-selection.md)
     for Pass 3 on every reviewed diff (scaling depth proportionately;
     code-free same-head reruns without deferred backfill follow
     [Incremental code review](../../references/code-review/incremental-review.md)).
     Complete Pass 3a high-recall discovery across every non-superseded file
     and diff hunk before Pass 3b grounded symmetric verification, and lock all
     findings, severities, and the recommended verdict at the end of Pass 3b
     before Step 5. On large or cross-cutting diffs, consider read-only helper
     subagents per
     [Optional read-only helper subagents](../../references/code-review/review-methodology/review-methodology.md#optional-read-only-helper-subagents)
     to protect context quality.
   - If missing context, unreachable revisions, or access limits prevent a
     reliable review, stop immediately, explain the limitation, and ask how to
     proceed (or fail closed non-interactively).
5. **Format and deliver the local review:**
   - Only after Pass 1–3 findings, severities, and the recommended verdict are
     locked, read [Code review output](../../references/code-review/review-output.md)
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
  [Code review methodology](../../references/code-review/review-methodology/review-methodology.md),
  [Incremental code review](../../references/code-review/incremental-review.md)
  (when incremental), and
  [Code review output](../../references/code-review/review-output.md)—including
  comparison-base authority, Pass 1 before framing prose, guidance
  re-evaluation checkpoints, macro gating / Scoped Early-Exit, Pass 3a
  discovery followed by Pass 3b grounded symmetric verification (including
  anti-downgrade checks and clean-pass falsification), locking findings,
  severities, and the recommended verdict before Step 5 output formatting, and
  the metadata footer—or stopped cleanly on a reliability limit.

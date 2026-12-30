---
name: workflow-review-code-diff
description: Use when reviewing local or Git diffs—uncommitted or staged edits, commits, commit ranges, or branch changes.
---

# Review a code diff

Review the full resolved local or Git diff read-only (same-session follow-ups
use live conversation context) and deliver a concise peer-engineer
recommendation.

## Phase 1: Endpoints and code-first diff sensing

1. **Load Phase 1 references only:** Resolve relative links and read
   [change comparison semantics](../../knowledge/git/change-comparison-semantics.md),
   [review standards](../../references/code-review/review-standards.md), and
   [change-review grounding](../../references/code-review/change-review-grounding.md)
   in full. Apply read-only limits, reliability stops, and `ask-kb`
   co-selection; keep Phase 2–3 references unread until needed.
2. **Pin immutable endpoints:** Resolve exact commit SHAs (or working tree vs.
   `HEAD` SHA), distinguishing three-dot merge-base diffs (`A...B`,
   `merge-base(target, head)..head`) from two-dot diffs (`A..B`):
   - **Explicit target:** Use the requested commit, range, or working tree with
     matching semantics.
   - **Unspecified target:** Review working-tree changes (staged, unstaged,
     untracked) vs. `HEAD` when unambiguous; else on a clean feature branch
     ahead of target, review `merge-base(target, HEAD)..HEAD`; on genuine
     ambiguity (both uncommitted edits and unpushed commits, clean default
     branch, or unknown target), present candidates and ask—or fail closed
     non-interactively.
   - Verify endpoints exist, required merge bases are reachable (fail closed;
     never degrade to two-dot), and the diff is non-empty; else stop and report.
3. **Sense code-first:** Apply change-review grounding **before** commit
   messages or framing prose: pin comparison-base authority (governance edits
   are subjects), inspect a compact rename-aware summary (skipping
   lockfile/generated dumps), verify file origin (untouched debt capped at
   `Low`), build an uncontaminated **behavioral map** across full units and
   callers, note net-growth cues and scope issues, and re-evaluate `ask-kb`.

## Phase 2: Isolated direction check, then structural design pass

1. **Direction check in isolation:** Read
   [direction criteria](../../references/code-review/direction-criteria.md)
   **alone first**—before design lenses or checklists—so local mechanics cannot
   crowd out premise, alignment, strategy, or lifecycle-ROI flaws. Reconcile
   the behavioral map against contracts and any commit messages/stated goals
   (evidence leads) and run all four checks.
   - **Early stop on foundational flaws:** On a confirmed blocking
     (`High`/`Medium`) direction or approach flaw invalidating the change
     (including in a bundled diff), **stop immediately**: leave design lenses
     and checklists unread, omit design and line-level suggestions, frame
     direction-level paths forward, surface any already-observed
     [cross-cutting red-line](../../references/code-review/review-standards.md#cross-cutting-red-lines)
     hazard without further scanning, lock verdict, and jump to
     [Local review report](#local-review-report).
2. **Structural design pass (when direction clears):** Read
   [design lenses](../../references/code-review/design-lenses.md) in full, plus
   [file cohesion](../../references/code-review/file-cohesion-review.md) if
   triggered. Derive the simplest-design baseline and run all five lenses with
   Phase 1's net-growth cue, scope discipline, and ownership bar. On a blocking
   design defect superseding a local area, defer line-level checklists there
   while auditing independent areas and cross-cutting red lines across the diff.

## Phase 3: Domain checklists, verification, and local delivery

1. **Checklist discovery:** Read
   [checklist selection](../../references/code-review/checklist-selection.md)
   in full. Open matching checklists for active non-superseded areas (or the
   deferral red-line subset, additive criteria, or general-review fallback),
   run Discovery and static-blind-spot checks across active hunks and affected
   responsibilities, and load newly surfaced `ask-kb` guidance before
   verification.
2. **Verify and lock verdict:** Apply grounded symmetric verification, the
   severity rubric (clean-pass falsification and root-cause elevation), and
   pre-output verdict lock (**Needs changes** if any open `High`/`Medium`
   remains; else **Looks good**) before writing output.

### Local review report

Deliver a concise natural-language report in the user's language and direct
peer-engineer voice, structured plainly to fit the findings:

- **Verdict recommendation:** **Looks good** or **Needs changes** (never merge
  approval) with brief rationale.
- **Severity-grouped findings (`High`, `Medium`, `Low`, `Nit`; omit empty
  tiers):** Path and line range or semantic anchor, evidence and contract/goal
  impact, and a concrete fix or simpler replacement (or direction-level paths
  forward for direction blockers). State directly when clean.
- **Brief coverage note:** Reviewed comparison range (immutable SHAs or working
  tree vs. `HEAD` SHA), any early-stopped stage or deferred area with reason,
  applied checklists (or early-stop skip / general-review fallback), and any
  material unverified surface.

## Completion criteria

- Endpoints verified and non-empty (or empty/unreachable/ambiguous target
  stopped cleanly / failed closed non-interactively); repo untouched; no
  unauthorized execution.
- Code-first grounding ran before framing prose with `ask-kb` evaluated;
  isolated direction check stopped cleanly on foundational flaws without
  loading design lenses or checklists (surfacing any already-observed red-line
  hazard).
- When direction cleared, design lenses (plus file cohesion if triggered),
  semantic checklists (honoring deferral, independent areas, and red lines),
  symmetric verification, and verdict lock completed.
- Report delivers locked verdict, severity-grouped evidence-backed findings
  with fixes or direction paths forward, and brief coverage note—or stopped on
  a reliability limit.

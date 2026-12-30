---
name: workflow-review-code-diff
description: Use when reviewing local or Git diffs—uncommitted or staged edits, commits, commit ranges, or branch changes.
---

# Review a code diff

Every run reviews the full resolved local or Git diff read-only (same-session
follow-ups rely naturally on live conversation context) and delivers a concise
peer-engineer recommendation.

## Phase 1: Endpoints and code-first diff sensing

1. **Load Phase 1 references only:** Resolve links relative to this `SKILL.md`
   and read
   [Selecting Git change comparison endpoints](../../knowledge/git/change-comparison-semantics.md),
   [Code review standards](../../references/code-review/review-standards.md),
   and
   [Change-review grounding](../../references/code-review/change-review-grounding.md)
   in full. Apply their read-only limits, reliability stops, and `ask-kb`
   co-selection now; keep Phase 2 and Phase 3 references unread until their
   phases begin.
2. **Pin immutable comparison endpoints:** Resolve exact commit SHAs (or working
   tree against `HEAD`'s SHA), keeping three-dot merge-base diffs (`A...B`,
   `merge-base(target, head)..head`) distinct from two-dot direct diffs
   (`A..B`):
   - **Explicit target:** Use the requested commit, commit range, or working
     tree with matching comparison semantics.
   - **Unspecified target:** Review working-tree changes (staged, unstaged, and
     untracked files) against `HEAD` when unambiguous; else on a clean feature
     branch ahead of its target, review `merge-base(target, HEAD)..HEAD`; on
     genuine ambiguity (both uncommitted edits and unpushed branch commits, a
     clean default branch, or an unknown target), present candidates and ask—or
     fail closed non-interactively.
   - Verify endpoints exist, any required merge base is reachable (fail closed
     rather than degrading to two-dot), and the diff is non-empty; otherwise
     stop and report the exact state.
3. **Sense code-first:** Apply change-review grounding **before** reading
   commit messages or framing prose: establish comparison-base authority (edits
   to governance artifacts are subjects), inspect a compact rename-aware
   summary (skipping lockfile/generated dumps), verify file origin (capping
   untouched debt at `Low`), build an uncontaminated **behavioral map** across
   complete units and callers, note net-growth cues and scope issues, and
   re-evaluate `ask-kb` guidance for observed domains.

## Phase 2: Isolated direction check, then structural design pass

1. **Direction check in physical isolation:** Read
   [Direction and approach-viability criteria](../../references/code-review/direction-criteria.md)
   **alone first**—before opening design lenses or domain checklists—so local
   mechanism details cannot crowd out premise, alignment, strategy, or
   lifecycle-ROI flaws. Reconcile the behavioral map against governing
   contracts and any commit messages or stated goals (evidence leads only), and
   run all four checks.
   - **Early stop on foundational flaws:** On a confirmed blocking
     (`High`/`Medium`) direction or approach flaw invalidating the change
     (including inside a bundled diff), **stop immediately**: leave design
     lenses and checklists unread, omit design and line-level suggestions,
     frame direction-level paths forward, surface any severe active hazard
     already observed without further scanning, lock the verdict, and go
     straight to [Local review report](#local-review-report).
2. **Structural design pass (when direction clears):** Read
   [Structural design lenses](../../references/code-review/design-lenses.md) in
   full, plus
   [File cohesion and splitting review](../../references/code-review/file-cohesion-review.md)
   when triggered. Derive the simplest-design baseline and run the five lenses
   with Phase 1's net-growth cue, scope discipline, and ownership bar. If a
   confirmed blocking design defect supersedes a local area, defer line-level
   checklists inside that area while auditing independent areas and the three
   [cross-cutting red lines](../../references/code-review/review-standards.md#cross-cutting-red-lines)
   across the diff.

## Phase 3: Domain checklists, verification, and local delivery

1. **Semantic domain checklist discovery:** Read
   [Semantic domain checklist selection](../../references/code-review/checklist-selection.md)
   in full. Read every matching checklist for active non-superseded areas (or
   the deferral red-line subset, additive criteria, or general-review
   fallback), run Discovery and static-blind-spot checks across active hunks
   and affected responsibilities, and load newly surfaced `ask-kb` guidance
   before verification.
2. **Verify and lock verdict:** Apply grounded symmetric verification, the
   severity rubric (including clean-pass falsification and shared root-cause
   elevation), and the pre-output verdict lock (**Needs changes** if any open
   `High`/`Medium` remains; else **Looks good**) before writing the report.

### Local review report

Deliver a concise natural-language report in the user's language and direct
peer-engineer voice, using plain structure suited to the findings rather than
rigid Markdown templates:

- **Verdict recommendation:** **Looks good** or **Needs changes** (never merge
  approval) with brief rationale.
- **Severity-grouped findings (`High`, `Medium`, `Low`, `Nit`; omit empty
  tiers):** Exact path and line range or semantic anchor, evidence and
  contract/goal impact, and a concrete fix or simpler replacement (or
  direction-level paths forward for direction blockers). State directly when
  clean.
- **Brief coverage note:** Reviewed comparison range (immutable base/head SHAs
  or working tree vs. `HEAD` SHA), any early-stopped stage or deferred area and
  reason, applied checklists (or early-stop skip / general-review fallback),
  and any material unverified surface.

## Completion criteria

- Endpoints were verified and non-empty (or an empty, unreachable, or ambiguous
  target stopped cleanly interactively or failed closed non-interactively), and
  repository state remained untouched with no unauthorized execution.
- Code-first grounding ran before framing prose with `ask-kb` guidance
  evaluated; direction criteria ran in physical isolation and stopped cleanly
  on foundational flaws without loading design lenses or checklists (surfacing
  any already-observed severe hazard).
- When direction cleared, structural design lenses (plus file cohesion if
  triggered), semantic checklists (honoring area-scoped deferral, independent
  areas, and cross-cutting red lines), grounded symmetric verification, and the
  verdict lock completed.
- The report states the locked verdict, severity-grouped evidence-backed
  findings with fixes or direction-level paths forward, and the brief coverage
  note—or stopped cleanly on a reliability limit.

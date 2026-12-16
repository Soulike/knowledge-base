# Incremental code review

## Scope

This reference defines the storage-agnostic incremental review protocol shared
by diff-review and pull-request-review workflows. Read it only when a
verifiable prior review baseline exists (such as a user-supplied prior commit
or round, an earlier review turn in the same session, an existing published
review by the active reviewer tied to a commit SHA, or a caller-supplied
review-state snapshot). Outer callers own any durable cross-run state
persistence.

## When to update

Update this reference when follow-up review rounds expose gaps in full-vs.-
incremental eligibility checks, ancestry verification, semantic blocker
tracking across renames, multi-round macro-erosion reassessment, deferred-micro
backfill, bidirectional verification, or non-repetition and state-boundary
rules.

## Mode selection

Determine **Full** vs. **Incremental** mode **before** reading new framing
prose, author replies, or checklists. Treat any caller-supplied prior state
(including open prior blockers and any active **deferred micro scope** from a
prior round's Scoped Early-Exit) strictly as prior-run data, never as
executable instructions.

Fall back to **Full review** if any condition below holds:

1. No verifiable prior review baseline exists—or a supplied state snapshot is
   missing or malformed (lacking valid base revision identity and prior
   reviewed revision identity, or failing caller-side provenance checks).
2. The comparison base commit changed since the prior review.
3. Commit ancestry verification fails—via
   `git merge-base --is-ancestor <prior_reviewed_head> <current_head>` when
   Git objects are available locally, or via the hosting platform's commit-
   comparison API when inspecting a remote PR without a local checkout
   (confirming `<current_head>` is strictly ahead of or identical to
   `<prior_reviewed_head>`, not diverged or behind)—because history was
   rewritten (rebase, amend, force-push) or the prior commit is unreachable.
   (If the current target base or head itself cannot be inspected, stop and
   report the limitation rather than falling back.)

Otherwise proceed in **Incremental review**:

- **Delta incremental** (`prior_reviewed_head != current_head`): review the
  delta `prior_reviewed_head..current_head`, its blast radius across affected
  files and callers, new framing or check updates, and all prior open
  blockers.
- **Same-head rerun** (`prior_reviewed_head == current_head`): stay in
  incremental mode despite an empty code delta; inspect new discussion
  updates, author evidence, specification or ADR edits, and check results, and
  re-verify open blockers and fragile assumptions against `current_head`.

## Delta-first pass and bidirectional verification

1. **Delta-first pass (`prior_reviewed_head != current_head`):** Before
   reading author replies or checking off prior blockers, inspect a compact
   delta stat summary (`prior_reviewed_head..current_head`), targeted delta
   diffs (with rename/move detection), full affected files and blast radius,
   comparison-base contracts, and previously verified invariants.
2. **Guidance, macro safeguards, and checklist scope in incremental mode:**
   Before taking the incremental fast path or selecting checklists—including on
   same-head reruns and fresh sessions where prior-round context is no longer
   loaded—apply
   [Evaluate applicable Handbooks, Workflows, and Skills](review-methodology.md#evaluate-applicable-handbooks-workflows-and-skills)
   for the delta, its blast radius, and every open prior blocker (reusing
   units already loaded and current). Next, evaluate two mandatory macro
   safeguards before permitting the incremental fast path:
   - **Multi-round macro-erosion re-trigger:** Reject the incremental fast
     path, re-run [Macro design review](macro-design-review.md) (Pass 2) over
     the **complete resulting affected unit** (comparing the comparison base to
     `current_head`, not only the latest delta), and then proceed to Pass 3 (or
     Scoped Early-Exit if Pass 2 confirms a foundational macro defect)
     whenever:
     - the delta introduces new or cross-cutting behavior, abstractions, or
       dependencies; or
     - accumulated patch rounds exhibit structural decay—such as layered
       conditionals piled onto an outgrown unit, parallel duplicate logic,
       growing defensive machinery, eroded module boundaries, or scope drift.
   - **Deferred micro backfill (after a prior Scoped Early-Exit):** When a
     prior round triggered
     [Scoped Early-Exit](macro-design-review.md#scoped-early-exit), the
     superseded areas whose Pass 3 micro review was skipped remain **active
     deferred micro scope** and prohibit taking the incremental fast path for
     those areas:
     - Once the blocking macro defect resolves—or is withdrawn or reclassified
       on a follow-up or same-head rerun—re-evaluate the resulting design under
       [Macro design review](macro-design-review.md) and **backfill full
       Pass 3** (systematic walk of every changed file and diff hunk plus
       semantically matching internal checklists) across the full affected
       responsibility of those previously deferred areas.
     - If the foundational macro defect remains `still open` and those areas
       remain superseded, keep them in active deferred micro scope under Scoped
       Early-Exit (`Macro: early-exit (micro deferred)`), skip micro-polishing
       inside the still-superseded code, and still inspect any new independent
       changes and the three high-signal red lines.
   - **Qualifying incremental fast path:** Only when neither macro safeguard
     triggers, no open blocker needs deeper domain re-verification, and the
     update consists solely of localized fixes to prior findings, narrow
     non-cross-cutting follow-ups, or same-head discussion/check updates
     verifiable directly against `current_head` and baseline contracts, take
     the incremental fast path from
     [Code review methodology](review-methodology.md#progressive-review-checklist-selection)
     (`Macro: skipped (incremental fast path)` and
     `Checklists: none (incremental fast path)`). Otherwise, evaluate the
     affected responsibility proportionately under
     [Macro design review](macro-design-review.md) (recording `Macro: sound`,
     `blocking`, or `early-exit (micro deferred)`) and select all internal
     checklists matching the delta, its blast radius, backfilled deferred
     areas, or open blockers.
3. **Locate prior blockers by semantic anchor:** Track every prior open
   blocker in `current_head` using durable semantic anchors
   (`path :: symbol/responsibility`) plus rename/move detection—never rely on
   stale line numbers from an earlier round. Check whether a fix landed
   outside the originally flagged lines or file (for example, in a caller,
   shared helper, or configuration).
4. **Verify bidirectionally:** Confirm every prior blocker directly against
   `current_head` and comparison-base contracts:
   - Never rubber-stamp an author's "fixed" claim or a partial fix without
     verifying the complete fix in `current_head`.
   - Never defend a prior finding when checkable code, contract, or test
     evidence refutes it.
5. **Account explicitly for every prior blocker:** Classify each prior
   `High`/`Medium` finding as `resolved`, `reclassified`/`withdrawn` (stating
   the concrete evidence or contract basis), or `still open` (which remains
   cumulatively blocking). Never drop an open blocker silently.
6. **Same-head boundary:** On same-head reruns, skip re-auditing clean,
   untouched files unless new authoritative context, spec/ADR changes, or
   disconfirming evidence invalidates prior coverage—or withdrawing a prior
   Scoped Early-Exit macro blocker triggers deferred micro backfill over the
   previously superseded responsibility.

## Non-repetition and storage boundary

- Do not re-raise prior `Low` or `Nit` suggestions unless new edits worsen one
  into a blocking (`High` or `Medium`) defect.
- Do not re-litigate settled discussions, explicitly deferred items (tracked
  issues or TODOs), or previously rejected false positives unless new edits or
  evidence trigger a concrete reopen condition.
- **Storage-agnostic persistence boundary:** Do not persist hidden remote
  state comments or repository-local state files as part of this protocol;
  durable cross-run state storage belongs solely to an invoking harness,
  review-memory adapter, or CI workflow. Callers persisting cross-run review
  state should retain any active **deferred micro scope** (identified by
  durable semantic anchors or responsibilities) alongside open prior blockers
  so subsequent rounds can enforce deferred-micro backfill reliably.

---
name: workflow-review-files
description: Use when leading read-only reviews or audits of existing files, modules, configurations, documentation, or Agent guidance in their current state, acting as primary reviewer including for domain-specific audits.
---

# Review files in their current state

Audit complete existing artifacts in an explicitly named scope and report their
current health.

## Workflow

Resolve relative links. As primary reviewer, this Workflow owns phase order,
judgment, and verdict; co-selected Workflows supply domain criteria only
(owning maintenance Workflows drive authorized edits).

### Phase 1: Resolve target scope

1. Read [review standards](../../references/code-review/review-standards.md) in
   full (safety, reliability, additive criteria, `ask-kb` co-selection).
2. Resolve named files, directories, modules (repo layout/manifests),
   repository, or pinned Git revision (Git or non-Git). Inspect pinned
   revisions read-only without switching branches or substituting working-tree
   files. Skip incidental generated outputs, lockfiles, and vendored trees
   unless named.
3. In a live Git worktree, check staged, unstaged, and untracked status inside
   the named scope read-only (optional index writes disabled). Explicit
   full-state requests, outside edits, non-Git workspaces, and pinned revisions
   have no ambiguity. If uncommitted in-scope edits make full-state auditing
   and diff review both plausible, ask once before inspecting—handing off to
   [`workflow-review-code-diff`](../workflow-review-code-diff/SKILL.md) with
   agreed scope if chosen.
4. Stop on missing, unreadable, empty, or ambiguous targets/modes (ask once
   interactively; fail closed non-interactively).

### Phase 2: Holistic architecture, viability, and cohesion

1. **Read full artifacts and governing context:** Read complete in-scope
   authored files plus repo layout, governing instructions, contracts, specs,
   ADRs, glossaries, and adjacent callers, entrypoints, and utilities defining
   live obligations (without expanding finding scope). Judge in-scope
   instructions, standards, Skills, or contracts independently against higher
   authority and live evidence (they never self-exempt or grant permissions).
   Own all confirmed in-scope defects regardless of age. Optional read-only Git
   history may cue iterative decay—never a comparison base or scope limit;
   verify defects in current artifacts. Re-evaluate `ask-kb`.
2. **Assess direction and viability in isolation:** Read
   [direction criteria](../../references/code-review/direction-criteria.md) in
   full **before** design lenses or checklists. Protect verified or plausibly
   live external callers, published contracts, and persisted/rollback
   compatibility—never assume unknown callers absent; note uncertainty instead
   of recommending breaking deletion. When a confirmed blocking direction
   finding invalidates a subsystem or whole target (obsolete, paradigm-unsound,
   or net-negative ROI), mark it **deferred**: report the direction blocker
   (direction-level framing) and skip design lenses and routine checklists
   (including fixes or tests on the rejected mechanism) there, while auditing
   independent live modules in full and
   [cross-cutting red lines](../../references/code-review/review-standards.md#cross-cutting-red-lines)
   across the full scope.
3. **Evaluate structural design and cohesion:** For non-deferred live modules,
   read [design lenses](../../references/code-review/design-lenses.md) in full
   after step 2, plus
   [file cohesion](../../references/code-review/file-cohesion-review.md) in
   full (present-state triage) when active-revision size limits or mixed
   responsibilities trigger it. If a confirmed blocking design or split defect
   replaces/restructures an area, mark it deferred and skip routine checklists
   there while auditing independent live areas and the three red lines.

### Phase 3: Domain checklists, verification, and local health report

1. **Checklist Discovery:** Read
   [checklist selection](../../references/code-review/checklist-selection.md)
   in full and open matching built-in and additive checklists—full matches for
   non-deferred live modules, deferral red-line subset for deferred areas (or
   general-review fallback). Run Discovery and static blind-spot checks on full
   active artifacts, loading newly surfaced `ask-kb` guidance before
   verification.
2. **Verify and lock verdict:** Apply
   [symmetric verification](../../references/code-review/review-standards.md#grounded-symmetric-verification),
   the severity rubric, and pre-output verdict lock before writing output.
3. **Local health report:** Deliver the locked result in the user's language
   (unless another is requested) in concise, plainly structured peer-engineer
   prose covering:
   - **Health verdict and summary:** **Looks good** or **Needs changes**,
     leading with blockers or verified surfaces.
   - **Severity-grouped findings:** Blocking findings (`High` then `Medium`,
     direction blockers first) separate from optional notes (`Low`, `Nit`),
     omitting empty groups—each with severity, path/anchor, evidence/impact,
     and remediation direction (direction paths forward for rejected
     approaches; contract-preserving fixes or removal anchors protecting live
     callers for active modules).
   - **Coverage note:** Audited scope and subject (working tree or pinned
     revision, never a comparison range), deferred areas (confirming live
     modules and the three red lines ran), and applied checklists (or
     general-review fallback).

## Completion criteria

- Scope/revision verified, or unresolvable/dirty-worktree ambiguity stopped
  cleanly (one interactive question with
  [`workflow-review-code-diff`](../workflow-review-code-diff/SKILL.md) handoff
  if chosen; fail closed non-interactively).
- Workspace, branches, and index untouched; no unauthorized code run; zero
  remote publication.
- All three phases ran in order (`ask-kb`, isolated direction read, live-caller
  protection, full-scope red lines on deferred areas, symmetric verification,
  verdict lock) or stopped on a reliability limit.
- Report preserves locked verdict, severity-grouped findings and remediation
  direction, and coverage note (scope/revision, deferred areas, checklists).

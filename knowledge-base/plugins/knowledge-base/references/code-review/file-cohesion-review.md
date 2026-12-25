# File cohesion and splitting review

## Scope

This reference defines the shared file-level cohesion check, large-file
scrutiny trigger, origin verification, new-vs.-existing split responsibility
triage, and anti-over-fragmentation evidence bar for code-review and
review-feedback-handling workflows. Calling workflows own orchestration,
severity reporting, and mutation authority.

## When to update

Update this reference when real reviews or feedback-handling rounds expose gaps
in large-file triggers, exemptions, rename attribution, split responsibility
triage, anti-over-fragmentation checks, or severity calibration.

## Separate cohesion defects from size triggers

- **Size-independent defect:** Mixing independently changing responsibilities,
  misplacing a new responsibility, or substantially degrading cohesion is a
  structural defect at **any** file size or diff line count.
- **Large-file scrutiny trigger:** Inspect authored maintained files exceeding
  the applicable project limits (e.g., ESLint `max-lines`) or **roughly 500
  lines** when none exists. Use active-revision limits in present-state
  review; in change review, use comparison-base limits and require a
  non-mechanical edit. Line count triggers inspection only; it is never a defect.
- **Scope, exemptions, and mechanical touches:** Apply across human- or
  Agent-authored code, tests, CI workflows, maintained docs, Skills, and
  config. Exempt generated, lockfile, vendored, and naturally monolithic
  pure-data, lookup-table, or snapshot files. In change reviews, emit
  **no finding** for purely mechanical touches (import-path updates, formatting,
  typos). Agent Markdown
  byte budgets belong to Pass 3's
  [`docs-and-agent-guidance`](checklists/docs-and-agent-guidance.md).

## Diagnose cohesion and guard against over-fragmentation

Inspect the complete resulting file using
[Organize a module around owned meaning](../../knowledge/code-foundation/module-responsibility-and-interfaces.md#organize-a-module-around-owned-meaning)
and
[Diagnose cohesion before splitting](../../knowledge/code-foundation/module-responsibility-and-interfaces.md#diagnose-cohesion-before-splitting)
(plus
[Respect test-specific DRY boundaries](../../knowledge/software-testing/test-code-maintainability.md#respect-test-specific-dry-boundaries)
for tests and
[Keep revisions coherent](../../knowledge/documentation/maintained-document-quality.md#keep-revisions-coherent)
for maintained docs).

- **Cohesive large file -> zero findings:** When operations, state, or sections
  serve one contract and one semantic reason to change (e.g., a cohesive
  parser, state machine, or workflow), emit **no finding**—not even `Low` or
  `Nit`.
- **Mandatory evidence bar for every splitting finding (Blocking and `Low`):**
  1. Name the **distinct, independently changing responsibilities** tangled in
     the file—never cite length or function count alone.
  2. Confirm splitting reduces coupling and comprehension cost without shallow
     wrappers, Shotgun Surgery, or caller-coordinated internal topology.
  3. Offer an **illustrative** semantic split boundary without prescribing one
     rigid layout.

## Triage split responsibility and severity

**Present-state review:** Grade confirmed low cohesion in a scoped file as
blocking (`Medium` by default, `High` for severe systemic harm) regardless of
file age or recent edits. Use the same split evidence bar above and preserve
live caller and compatibility obligations.

**Change review:** Before grading, [verify file origin](review-methodology/change-review.md#verify-file-origin-before-assigning-responsibility)
and ground responsibility judgments in **authoritative requirements** and
**observable diff causal impact** per the
[two context trust tiers](review-methodology/change-review.md#two-context-trust-tiers).
Untrusted PR prose and small diff size never waive a confirmed cohesion
blocker; verified maintainer-accepted deferrals or linked tracking issues
remain respected.

- **Genuinely newly authored file with low cohesion -> Blocking (`Medium`
  default):** The change owns the structure (escalate to `High` for severe
  systemic boundary, contract, security, or integrity harm) and must split
  along semantic-owner boundaries.
- **Existing or relocated file with low cohesion:**
  1. **Adds a new independent responsibility -> Blocking (`Medium` default):**
     Scope extraction or placement to the new responsibility, leaving untouched
     pre-existing responsibilities out of scope.
  2. **Substantially worsens a touched responsibility -> Blocking (`Medium`
     default):** Applies when edits substantially expand, fragment, or entangle
     the touched responsibility—or the task authorizes restructuring it—scoping
     extraction there. Reserve `Low` for minor, borderline touches that do not
     materially degrade cohesion.
  3. **Untouched pre-existing low cohesion with a localized,
     responsibility-consistent edit -> Advisory (`Low`):** Keep untouched debt
     non-blocking; emit **at most one consolidated `Low` suggestion** per file
     meeting the evidence bar, and do not repeat it incrementally unless later
     edits worsen cohesion into a blocker.

In either mode, apply [Scoped Early-Exit](macro-design-review.md#scoped-early-exit)
when a blocking split supersedes a substantial in-scope block.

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
  structural defect at **any** file size and regardless of diff line count.
- **Large-file scrutiny trigger:** Treat any authored maintained file with
  non-mechanical changes exceeding comparison-base size limits (e.g., ESLint
  `max-lines` or project ceiling)—or **roughly 500 lines** when no ceiling
  exists—as an automatic cohesion scrutiny trigger. Line count triggers
  inspection only; it is never a standalone defect.
- **Scope, exemptions, and mechanical touches:** Apply across human- or
  Agent-authored maintained artifacts (code, tests, CI workflows, maintained
  docs, Skills, config). Exempt generated, lockfile, vendored, and naturally
  monolithic pure-data, lookup-table, or snapshot files. Skip scrutiny and emit
  **no finding** for purely mechanical or incidental touches (e.g., import-path
  updates from a rename elsewhere, formatting, typo fixes). Leave Agent
  Markdown byte-budget checks to Pass 3's
  [`docs-and-agent-guidance`](checklists/docs-and-agent-guidance.md) checklist.

## Verify file origin before assigning responsibility

Never equate Git's `added` status with newly authored responsibility. Inspect
rename/move detection (`git diff -M` or platform rename metadata) and compare
large added files against deleted files in the same diff, since moves with
edits often appear as `D` + `A`. Classify each suspect file as **genuinely
newly authored** or **existing / relocated** (evaluating relocated legacy files
under the existing-file rules below, attributing only new or reshaped behavior
to this change).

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

- **Cohesive large file -> zero findings:** When the file's operations, state,
  or sections serve one contract and share a single semantic reason to change
  (e.g., a cohesive parser, state machine, or domain workflow), clear it with
  **no finding**—not even `Low` or `Nit`.
- **Mandatory evidence bar for every splitting finding (Blocking and `Low`):**
  1. Name the **distinct, independently changing responsibilities** tangled in
     the file—never cite length or function count alone.
  2. Confirm splitting reduces coupling and comprehension cost rather than
     creating shallow wrappers, scattering one tightly coupled invariant
     (Shotgun Surgery), or forcing callers to coordinate internal topology.
  3. Offer an **illustrative** semantic split boundary without prescribing one
     rigid file layout as the only valid answer.

## Triage split responsibility and severity

Ground responsibility judgments in **authoritative requirements** and
**observable diff causal impact** per the
[two context trust tiers](review-methodology/review-methodology.md#bias-resistant-three-pass-review).
Untrusted PR prose never waives an in-scope cohesion regression, while verified
maintainer-accepted deferrals or linked tracking issues remain respected. Small
diff size does not waive a confirmed cohesion blocker.

- **Genuinely newly authored file with confirmed low cohesion -> Blocking
  (`Medium` default):** The change owns the file's structure (escalate to
  `High` for severe systemic boundary, contract, security, or integrity harm)
  and must split along semantic-owner boundaries.
- **Existing or relocated file with confirmed low cohesion:**
  1. **Adds a new independent responsibility -> Blocking (`Medium` default):**
     Block as `Medium` regardless of small diff size, scoping extraction or
     placement to the newly introduced responsibility while leaving untouched
     pre-existing responsibilities out of scope.
  2. **Substantially worsens a touched responsibility -> Blocking (`Medium`
     default):** Block as `Medium` regardless of small diff size when the
     change substantially expands, fragments, or entangles the touched
     responsibility—or when the task authorizes restructuring it—scoping
     extraction to that touched responsibility. Reserve `Low` strictly for
     minor, borderline touches that do not materially degrade cohesion.
  3. **Untouched pre-existing low cohesion with a localized,
     responsibility-consistent edit -> Advisory (`Low`):** Keep untouched
     historical debt non-blocking; emit **at most one consolidated `Low`
     suggestion** per file meeting the evidence bar above, and do not repeat it
     in incremental reviews unless later edits degrade cohesion into a blocking
     defect.
- **Scoped Early-Exit:** When a blocking split will substantially restructure
  or relocate a newly added or heavily modified monolithic block, apply
  [Scoped Early-Exit](macro-design-review.md#scoped-early-exit).

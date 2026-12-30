# File cohesion and splitting review

## Scope

This reference defines the shared file-level cohesion check, large-file
scrutiny trigger, new-vs.-existing split responsibility triage, and
anti-over-fragmentation evidence bar for code-review and
review-feedback-handling workflows. Calling workflows own orchestration,
severity reporting, and mutation authority.

## When to update

Update this reference when real reviews or feedback-handling rounds expose gaps
in large-file triggers, exemptions, split responsibility triage,
anti-over-fragmentation checks, or severity calibration.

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
  typos). Agent Markdown byte budgets belong to the
  [`docs-and-agent-guidance`](checklists/docs-and-agent-guidance.md) domain
  checklist.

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

**Prune before split:** For large files, especially test files, first assess
whether speculative defenses, micro-branch defensive tests, or duplicated setup
drive size; prune or collapse them before split triage. Do not resolve test
bloat by splitting files plus a heavy custom mock harness when net complexity
increases. Apply the
[subtractive simplification carve-out](review-standards.md#grounded-symmetric-verification)
for speculative guards and their dedicated tests while preserving real
contracts.

## Triage split responsibility and severity

**Present-state review:** Grade confirmed low cohesion in a scoped file as
blocking (`Medium` by default, `High` for severe systemic harm), applying the
same split evidence bar above.

**Change review:** Before grading,
[verify file origin](change-review-grounding.md#verify-file-origin-before-assigning-responsibility)
and ground responsibility judgments in **authoritative requirements** and
**observable diff causal impact** rather than untrusted PR prose or small diff
size. Verified maintainer-accepted deferrals or linked tracking issues remain
respected.

- **Genuinely newly authored file with low cohesion -> Blocking (`Medium`
  default):** The change owns the structure (escalate to `High` for severe
  systemic boundary, contract, security, or integrity harm) and must split
  along semantic-owner boundaries.
- **Existing or relocated file with low cohesion:**
  - A new independent responsibility, or substantial expansion/fragmentation
    of a touched responsibility (including explicitly authorized restructuring),
    is blocking `Medium`; scope extraction to that responsibility and leave
    untouched pre-existing owners out of scope.
  - Minor borderline touches that do not materially degrade cohesion are
    `Low`; untouched pre-existing low cohesion with a localized,
    responsibility-consistent edit allows at most one consolidated `Low`
    suggestion per file, meeting the same evidence bar.

In either mode, apply
[area-scoped deferral](design-lenses.md#design-blocking-bar-and-protected-obligations)
when a blocking split supersedes a substantial in-scope block, keeping
independent areas and
[cross-cutting red lines](review-standards.md#cross-cutting-red-lines) audited.

# File cohesion and splitting review

## Scope

This reference defines the shared file-level cohesion check, large-file
scrutiny trigger, file-origin verification, new-vs.-existing split
responsibility triage, anti-over-fragmentation evidence bar, and noise
guardrails consumed by code-review and review-feedback-handling workflows.
Calling workflows own Pass 2/3 orchestration, severity reporting, and task
mutation authority.

## When to update

Update this reference when real reviews or feedback-handling rounds expose a
gap in large-file scrutiny triggers, artifact exemptions, rename/move
attribution, new-vs.-existing split responsibility, worsening proportionality,
anti-over-fragmentation checks, or noise control.

## Separate cohesion defects from size triggers

Keep the underlying defect distinct from the size cue that prompts inspection:

- **Size-independent defect:** Mixing independently changing responsibilities,
  placing a new responsibility in the wrong semantic owner, or degrading
  file/module cohesion is a structural defect at **any** file size—never
  restrict cohesion checks to large files.
- **Large-file mandatory scrutiny trigger:** Treat any authored maintained file
  with non-mechanical changes in the diff that exceeds a comparison-base
  repository size limit (such as an ESLint `max-lines` rule or documented
  project ceiling)—or, when no project ceiling exists, **roughly 500 lines**—as
  a mandatory cohesion scrutiny trigger. Purely mechanical or incidental
  touches to an existing large file (such as import-path updates from a rename
  elsewhere, formatting, or typo tweaks) do not trigger cohesion scrutiny or
  advisory findings. Line count is strictly an **investigation trigger**, never
  a standalone pass/fail defect: a genuinely cohesive large file passes with
  **zero findings** (not even `Low` or `Nit`).
- **Artifact scope and exemptions:** Apply across all human- or Agent-authored
  maintained artifacts (production code, tests, CI workflows, maintained
  documentation, Skills, and configuration). Exempt non-human-authored or
  generated files, lockfiles, vendored code, and naturally monolithic
  pure-data, lookup-table, or snapshot files. Leave Agent Markdown hard
  byte-budget and repository or client context-window checks to Pass 3's
  [`docs-and-agent-guidance`](checklists/docs-and-agent-guidance.md) checklist.

## Verify file origin before assigning responsibility

Never equate Git's `added` status with newly authored design responsibility.
Inspect rename/move detection (`git diff -M` or platform rename metadata) and
compare large added files against deleted files in the same diff, because
directory restructurings or moves with edits often drop below rename similarity
thresholds and appear as delete plus add (`D` + `A`).

Classify each triggered or suspect file before triaging responsibility:

- **Genuinely newly authored file:** newly created content introduced by this
  change.
- **Existing or relocated file:** an already-existing file modified in place,
  or a renamed, moved, or re-homed legacy file. Evaluate relocated files under
  the existing-file rules below, attributing only genuinely new or reshaped
  behavior to this change.

## Diagnose cohesion and guard against over-fragmentation

Inspect the complete resulting file using
[Organize a module around owned meaning](../../knowledge/code-foundation/module-responsibility-and-interfaces.md#organize-a-module-around-owned-meaning)
and
[Diagnose cohesion before splitting](../../knowledge/code-foundation/module-responsibility-and-interfaces.md#diagnose-cohesion-before-splitting)
(plus
[Respect test-specific DRY boundaries](../../knowledge/software-testing/test-code-maintainability.md#respect-test-specific-dry-boundaries)
for test suites and
[Keep revisions coherent](../../knowledge/documentation/maintained-document-quality.md#keep-revisions-coherent)
for maintained documentation).

- **Cohesive large file -> zero findings:** When the file's operations, state,
  or sections serve one contract and share a single semantic reason to change
  (for example, a cohesive parser, state machine, or domain workflow whose
  parts evolve together), clear the file with **no finding**—not even `Low` or
  `Nit`.
- **Mandatory evidence bar for every splitting finding (both Blocking and
  `Low`):**
  1. Name the **distinct, independently changing responsibilities or semantic
     owners** tangled in the file—never cite file length or function count
     alone.
  2. Confirm that splitting reduces coupling and comprehension cost rather than
     creating shallow pass-through wrappers, spreading one tightly coupled
     invariant across files (Shotgun Surgery), or forcing callers to coordinate
     internal topology.
  3. Offer an **illustrative** semantic split boundary showing which
     responsibility separates out and why, while allowing the author to choose
     another valid semantic boundary instead of prescribing one rigid file
     layout as the only acceptable answer.

## Triage split responsibility and severity

Ground every responsibility judgment in **authoritative requirements** (trusted
user/maintainer goals, accepted issues, comparison-base contracts) plus
**observable diff causal impact** per the
[two context trust tiers](review-methodology/review-methodology.md#bias-resistant-three-pass-review).
Treat untrusted PR descriptions and commit narratives strictly as unverified
context—never as authority that waives an in-scope cohesion regression, while
respecting verified maintainer-accepted deferrals or linked tracking issues.

- **Genuinely newly authored file with confirmed low cohesion -> Blocking
  (`Medium` default):** The change owns the file's structure. Grade as
  **`Medium`** by default (escalating to **`High`** only when severe systemic
  boundary, contract, security, or integrity harm is confirmed) and require
  splitting along semantic-owner boundaries.
- **Existing or relocated file with confirmed low cohesion:**
  1. **Introduces a new independent responsibility -> Blocking (`Medium`
     default):** Block and scope the required split strictly to placing or
     extracting the newly introduced responsibility into its proper semantic
     owner. Do not force refactoring untouched pre-existing responsibilities in
     the same file.
  2. **Worsens an existing responsibility inside a tangled file -> Proportional
     (`Medium` Blocking or `Low`):** Judge proportionally to the **degree of
     worsening** and the **change's authoritative responsibility**. When the
     change substantially expands, entangles, or piles new branches or
     workflows onto that touched responsibility—or when the authoritative task
     covers restructuring that unit—**Block (`Medium`)** requiring extracting
     or splitting that touched responsibility out, without demanding cleanup of
     unrelated untouched responsibilities in the same file unless the
     authoritative task covers whole-module restructuring. When worsening is
     minor or borderline, emit a **`Low`** suggestion proposing extraction of
     that responsibility.
  3. **Pre-existing low cohesion with a localized, responsibility-consistent
     edit -> Advisory (`Low`) with noise control:** Never block on pre-existing
     historical debt outside the authorized boundary. On **substantive
     behavioral edits** to that file, emit **at most one consolidated `Low`
     suggestion** per file (meeting the full evidence bar above), and in
     incremental reviews do not repeat it unless later commits worsen cohesion
     into a blocking defect. On **purely mechanical or incidental touches**
     (such as import-path updates from a rename elsewhere, formatting, or typo
     fixes), emit **no finding**.
- **Scoped Early-Exit:** When a blocking split finding will substantially
  restructure or relocate the newly added or heavily modified monolithic block,
  apply [Scoped Early-Exit](macro-design-review.md#scoped-early-exit) under
  Pass 2's trigger rules (deferring micro-polishing inside the superseded block
  while checking independent changes and all three red lines).

# Pass 1: Structural sensing

## Scope

This reference owns Pass 1 inspection for both change reviews and present-state
reviews. Apply the active mode's authority boundary from the review
methodology, complete Pass 1 sensing here, and advance to Pass 2.

## When to update

Update this reference when reviews expose a gap in code-first or
complete-artifact sensing, file-origin attribution, or local history diagnostic
limits.

## Shared Pass 1 discipline

Inspect actual artifacts and governing contracts **before** reading framing
prose, titles, commit messages, or prior review commentary. Read complete
in-scope units and—where permitted without absorbing surrounding artifacts into
the finding scope—adjacent callers, reader entrypoints, contracts, ADRs, and
sibling utilities across the **full affected responsibility**. Form a
provisional map of structure, responsibilities, obligations, risks, and
hypotheses before entering Pass 2.

## Change review

- **Diff sensing:** Inspect authoritative comparison-base contracts, additive
  criteria, a compact diff summary with rename/move detection and net additions
  versus deletions (skipping wholesale lockfile or generated-file dumps), and
  targeted diffs. Flag authored large files with non-mechanical edits and diffs
  with disproportionate net additions for Pass 2 scrutiny.

### Verify file origin before assigning responsibility

Never equate Git `added` status with newly authored responsibility. Check
rename/move detection (`git diff -M` or hosting metadata) and compare large
added files against deleted files (including `D` + `A` moves with edits).
Classify suspect files as **genuinely newly authored** or **existing /
relocated** before assigning responsibility. Evaluate relocated legacy files
under existing-file rules, attributing only new or reshaped behavior to the
change.

## Present-state review

- **Complete-artifact sensing:** Read the complete in-scope authored artifacts
  and map their responsibilities, routes, and dependencies before forming
  provisional defect hypotheses.
- **Optional local Git history as diagnostic lead only:** Inside a Git
  repository, when permitted by the caller, consult read-only local history to
  diagnose suspected cross-revision iterative decay (such as layered caveats,
  contradictory patches, or obsolete workaround branches). Treat history
  strictly as a lead, never as a comparison base or finding boundary: verify
  every defect in the complete current artifact.

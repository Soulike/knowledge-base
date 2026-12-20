# Testing checklist

Evaluate whether the change provides honest, durable automated protection for
changed observable behavior and whether new or edited tests add independent
fault detection at the right seam. Treat substantial redundant, duplicate,
mislayered, and ineffective tests as carrying the same harm and blocking
severity as missing test coverage—they inflate maintenance and CI cost, add
flakiness, and create false confidence.

## What to inspect

- **Target production branches and existing suites:** Before judging any
  changed production path or any substantial added, edited, or downshifted test
  block, inspect the target production branch and search existing owning-layer
  test suites, downstream-owner test suites, and static or schema gates
  (typecheck, lint, declarative schema validation).
- **Observable contracts, seams, and mutation resistance:** Inspect new or
  altered observable contracts, rejection boundaries, security checks, and
  failure or state-combination paths alongside test layer, seam placement, test
  doubles, and assertion oracles—checking whether a simple realistic production
  mutation would still pass all covering tests and static gates.
- **Ownership shifts and execution setup:** When a behavior-preserving change
  shifts implementation or validation to an upstream dependency, static or
  declarative schema gate, or another independently tested owner, verify
  equivalence across supported paths, confirm the new owner enforces the
  replaced contract, and identify locally owned seam checks (wiring,
  transforms, configuration, error mapping) that must remain. Inspect runner
  discovery globs and test isolation boundaries.

## Defect signals

- **Test tampering or reward hacking:** Skipped, deleted, weakened, or rewritten
  assertions masking production defects, or production code hardcoding visible
  test inputs.
- **Missing automated protection:** Changed observable contracts, edge cases,
  rejection boundaries, security checks, or reachable degraded, partial, stale,
  or contradictory state paths lacking automated tests and static-gate
  enforcement.
- **Assertion blind spots and weak oracles:** Narrow test inputs (such as
  testing only non-empty strings while omitting `null`, `""`, `0`, or `false` on
  a strict `undefined` check) that let a simple realistic production mutation
  pass with no other covering protection; tautological assertions recomputing
  expected output with production logic or comparing constants to themselves;
  weak shape-only checks missing semantic faults; negative assertions without a
  positive control proving the path can succeed; and fragile prose or inventory
  snapshots replacing behavioral invariants.
- **Redundant, duplicate, mislayered, or obsolete tests:** Substantial added or
  edited test blocks repeating coverage already enforced by an owning-layer
  test, static gate, or downstream owner beyond focused local seam checks;
  costly journeys or matrix loops iterating dimensions that production and
  wiring code show cannot alter the exercised branch or observable outcome;
  broad or end-to-end tests used when a narrower owning seam detects the
  complete realistic fault without cross-boundary risk; and retained green
  tests after an ownership shift that only re-verify the new owner's internals.
- **Coupled seams, unvalidated doubles, and execution hazards:** Tests coupled
  to private internals breaking on permitted refactors; mocks placed above the
  behavior under test; unvalidated doubles accepting arbitrary inputs; brittle
  hand-rolled harnesses bypassing the real owning seam or standard utility;
  tests cementing behavior production does not own; shared mutable state,
  leaked temp files, timers, or env vars, wall-clock or ordering flakiness; and
  new test files outside configured runner discovery globs.

## Severity calibration

- **`High` (blocking):** Confirmed test tampering or reward hacking (skipped,
  deleted, weakened, or rewritten tests masking production defects, or
  production code hardcoding visible test inputs), and discovery or harness
  changes silently disabling existing suites or required verification gates.
- **`Medium` (blocking):**
  - Significant missing automated protection for changed observable contracts,
    rejection boundaries, security checks, or reachable failure and
    state-combination paths not enforced by static gates (name the contract,
    slipping regression, and owning seam).
  - Confirmed assertion blind spots, tautological assertions, or weak oracles
    bypassable by a simple realistic production mutation with no other covering
    protection (demonstrate the specific realistic mutation).
  - Substantial redundant, duplicate, mislayered, ineffective, or
    post-ownership-shift obsolete test blocks introduced or modified within the
    change's authorized scope (cite the inspected production path and existing
    coverage, narrower owning seam, or non-divergent matrix dimension; confirm
    no locally owned seam check is lost; direct dropping only when existing
    protection covers the fault, otherwise direct relocating to the owning
    seam).
  - Over-coupled tests breaking on permitted refactors, mocks bypassing
    behavior under test, unvalidated doubles hiding contract mismatches, or
    execution-trustworthiness defects (shared state, leaked resources,
    flakiness, or uncollected new test files).
- **`Low` (optional):** An isolated redundant assertion inside an otherwise
  valid test protecting a distinct fault, or minor test-organization polish
  preserving fault detection and seam placement. Trivial pass-throughs,
  constants, framework internals, and invariants already proven by static
  checks need no new tests, and untouched pre-existing test debt outside the
  diff remains non-blocking.

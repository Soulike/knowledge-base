# Testing checklist

Evaluate whether in-scope behavior has honest, durable automated protection
and whether in-scope tests provide independent
fault detection at the right seam. Treat substantial redundant, duplicate,
mislayered, and ineffective tests as carrying the same blocking severity as
missing coverage.

## What to inspect

- **Production branches, sibling suites, and static gates:** Before judging any
  in-scope production path or substantial test block, inspect the target
  production path and search existing owning-layer
  suites, downstream-owner suites, and static/schema gates (typecheck, lint,
  declarative schema validation).
- **Mutation resistance, ownership shifts, transition residue, and runners:**
  Check whether a simple realistic production mutation would still pass all
  covering tests and static gates. When validation or implementation shifts to
  an upstream dependency, static/schema gate, or another tested owner, verify
  equivalence across supported paths and confirm local seam checks (wiring,
  transforms, config, error mapping) remain. When a change replaces, refactors,
  migrates, or removes behavior, check whether added or retained tests and
  assertions protect a live post-change contract or merely verify transition
  away from a retired pre-change state with no remaining live obligation or
  reachable reintroduction path. Inspect runner discovery globs and isolation
  boundaries.

## Defect signals

- **Test tampering or reward hacking:** Skipped, deleted, weakened, or
  rewritten assertions masking production defects; production code hardcoding
  visible test inputs; or discovery/harness misconfigurations or changes
  silently disabling suites.
- **Missing automated protection:** In-scope observable contracts, concurrent or
  overlapping state transitions lacking overlap coverage, edge cases,
  rejection/security boundaries, or reachable degraded/partial/stale/
  contradictory states lacking tests and static-gate enforcement.
- **Assertion blind spots and weak oracles:** Narrow inputs (e.g., testing only
  non-empty strings while omitting `null`, `""`, `0`, or `false` on a strict
  `undefined` check) letting a simple realistic production mutation pass with
  no other covering protection; tautological assertions recomputing expected
  output with production logic or comparing constants to themselves;
  producer–test mirrored hardcoding where both independently copy the same
  volatile upstream path, step, or field snapshot (detecting local producer
  mutations while drifting silently together when the upstream authority
  changes); shape-only checks missing semantic faults; concurrency checks
  asserting only that overlapping executions completed without throwing while
  omitting preserved final-state or snapshot invariants; negative assertions
  without a positive control; or fragile prose/inventory snapshots replacing
  behavioral invariants.
- **Redundant, duplicate, mislayered, or obsolete tests:** Substantial in-scope
  blocks repeating coverage already enforced by an owning-layer test,
  static gate, or downstream owner beyond local seam checks; costly journeys or
  matrix loops across dimensions production/wiring show cannot alter the branch
  or outcome; broad/end-to-end tests where a narrower owning seam catches the
  fault without cross-boundary risk; retained green tests after an ownership
  shift that only re-verify the new owner's internals; or isolated obsolete
  tests kept solely for deleted or retired internal production code (while
  protecting self-guaranteed owning-seam tests on extracted reusable modules).
- **Spent change-verification and pre-change-state residue:** Tests, assertions
  (standalone or paired inside new-behavior tests), old-versus-new comparison
  checks, or transition fixtures and test-only adapters committed to the
  permanent suite solely to verify that a change moved away from a retired
  pre-change state, once the resulting system retains no live obligation or
  reachable mechanism (such as supported older clients, live persisted or
  wire-format legacy inputs, an active staged-cutover or compatibility path, a
  shared or upstream default, or a security boundary) that can produce or
  reintroduce that state.
- **Coupled seams, unvalidated doubles, and execution hazards:** Tests coupled
  to private internals breaking on permitted refactors; mocks above behavior
  under test; unvalidated doubles accepting arbitrary inputs; brittle custom
  harnesses bypassing the real seam; tests cementing unowned behavior; shared
  mutable state, leaked temp files/timers/env vars, or wall-clock/ordering
  flakiness; or uncollected test files outside runner discovery globs.

## Severity calibration

- **`High` (blocking):** Confirmed test tampering, reward hacking, or
  discovery/harness misconfigurations or changes silently disabling suites or
  verification gates.
- **`Medium` (blocking):**
  - Significant missing automated protection not enforced by static gates (name
    contract, slipping regression, owning seam).
  - Confirmed assertion blind spots, tautological assertions, mirrored
    producer–test upstream snapshots, or weak oracles bypassable by a simple
    realistic production mutation or upstream contract drift with no other
    covering protection (demonstrate the specific mutation or drift path).
  - Substantial redundant, duplicate, mislayered, ineffective, or obsolete
    tests (such as post-ownership-shift retests and isolated tests bound solely
    to deleted internal code; spent change-verification residue is graded `Low`
    below) within authorized scope (cite inspected production path and existing
    coverage, narrower seam, or non-divergent dimension; confirm no local seam
    check is lost; drop only when existing protection covers the fault or the
    retired internal subject has no live obligation, else relocate).
  - Over-coupled tests, mocks bypassing tested behavior, unvalidated doubles
    hiding contract mismatches, or execution-trustworthiness defects.
- **`Low` (optional):** Spent change-verification and pre-change-state
  transition-residue tests, assertions, or transition-only fixtures when
  current live-contract protection for the resulting behavior is otherwise
  intact (surface them for cleanup without blocking; if a transition check
  leaves the resulting live contract unprotected, grade that missing protection
  as `Medium`); an isolated redundant assertion inside an otherwise valid test
  protecting a distinct fault; or minor test-organization polish. Trivial
  pass-throughs, constants, framework internals, and statically proven
  invariants need no new tests.

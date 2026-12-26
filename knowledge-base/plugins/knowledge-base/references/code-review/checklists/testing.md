# Testing checklist

Evaluate whether in-scope behavior has honest, durable automated protection
and whether in-scope tests provide independent fault detection at the right
seam. Treat substantial redundant, duplicate, mislayered, and ineffective tests
as carrying the same blocking severity as missing coverage.

## What to inspect

- **Production branches, sibling suites, and static gates:** Before judging any
  in-scope production path or substantial test block, inspect the target
  production implementation and search existing owning-layer suites,
  downstream-owner suites, and static/schema gates (typecheck, lint,
  declarative schema validation).
- **Fault sensitivity, ownership shifts, lifecycle, and runners:** Check
  whether a simple realistic production mutation would still pass all covering
  tests and static gates. When validation or implementation shifts to an
  upstream dependency, static/schema gate, or another tested owner, verify
  equivalence across supported paths and confirm local seam checks remain. When
  behavior is replaced, refactored, migrated, or retired, separate ongoing
  live-contract checks from temporary pre-change transition checks. Inspect
  runner discovery globs and isolation boundaries.

## Defect signals

- **Test tampering or reward hacking:** Skipped, deleted, weakened, or
  rewritten assertions masking production defects; production code hardcoding
  visible test inputs; or runner/harness changes silently disabling suites.
- **Missing automated protection:** Unprotected observable contracts,
  overlapping/concurrent state transitions, edge cases, rejection/security
  boundaries, or reachable degraded/partial/stale/contradictory states lacking
  tests or static-gate enforcement.
- **Weak oracles and assertion blind spots:** Narrow inputs letting simple
  realistic mutations pass, tautological assertions, producer–test mirrored
  hardcoding of volatile upstream snapshots, shape-only or throw-only checks
  (including concurrency checks omitting preserved state/snapshot invariants),
  negative assertions without positive controls, or fragile prose/inventory
  snapshots.
- **Redundant, duplicate, mislayered, or obsolete tests:** Substantial blocks
  repeating coverage enforced by an owning-layer test, static gate, or
  downstream owner beyond local seam checks; costly journeys or matrix loops
  across non-divergent dimensions or wider seams than needed;
  post-ownership-shift retests of upstream internals; or isolated tests bound
  solely to retired internal code (while preserving owning-seam unit coverage
  on extracted reusable modules).
- **Spent change-verification residue:** Committed tests, assertions,
  old-versus-new comparison checks, or transition-only fixtures/adapters
  verifying only departure from a retired pre-change state with no remaining
  live obligation or reachable reintroduction path.
- **Coupled seams, unvalidated doubles, and execution hazards:** Tests coupled
  to private internals, mocks bypassing tested behavior, unvalidated doubles,
  brittle custom harnesses bypassing real seams, tests cementing unowned
  behavior, leaked shared/ambient state or timing flakiness, or uncollected
  test files outside runner discovery.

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

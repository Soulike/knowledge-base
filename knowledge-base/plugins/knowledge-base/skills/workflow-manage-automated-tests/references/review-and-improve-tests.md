# Review and improve tests

Use this procedure when [Route by task intent](../SKILL.md#route-by-task-intent)
selects existing or proposed tests, suites, harnesses, runners, fixed-point
diffs, failures, flakiness, cost, or refactoring/retirement. Complete
[Establish authority, scope, and reading](../SKILL.md#establish-authority-scope-and-reading)
first. Evaluate every item before changing it; a failing expectation or green
run does not by itself establish that a test protects locally owned behavior.

## Evaluate protection and diagnose the problem

1. Map tests and live production behaviors bidirectionally when coverage or
   value is in scope. Inspect production control flow (or specs and planned
   seams pre-implementation) and local and enforcing downstream-owner suites
   for competing coverage of the same fault. Apply
   [Test coverage obligations](../../../knowledge/software-testing/test-coverage-obligations.md)
   for supported inputs, downshifting, ownership shifts, and temporary
   transition checks; record unowned tests and unprotected live behaviors.
2. Apply [Test effectiveness](../../../knowledge/software-testing/test-effectiveness.md)
   for fault-revealing scenarios, oracles, seams, and doubles; apply
   [Test-code maintainability](../../../knowledge/software-testing/test-code-maintainability.md)
   for test-side defects. Report a missing production seam separately rather
   than hiding it in mocks or builders.
3. For a changed migration obligation, apply
   [Migration retirement assessment](../../../references/software-design/migration-retirement-assessment.md).
   For runtime/resource claims, apply
   [Test execution cost](../../../knowledge/software-testing/test-execution-cost.md).
4. Diagnose with evidence proportional to the concern:
   - **Consistent failure:** reproduce when practical, test competing
     hypotheses, and locate production, test, fixture/harness, runner, or
     infrastructure ownership.
   - **Intermittent outcome:** bind evidence to revision, command, platform,
     concurrency, retry policy, and environment; use a bounded before/after
     protocol with retries disabled or every attempt recorded. Prefer a
     controlled perturbation to repetition; retirement needs no flake
     reproduction, but a replacement must test the new owning seam.
   - **Collection or selection:** compare expected and actual identities
     bidirectionally across project entrypoints, including result/skip paths,
     hooks, cleanup, scheduling, concurrency, and isolation.
   - **Cost:** establish a reproducible baseline when practical using the same
     metric, aggregate, environment, and runner configuration; establish
     trustworthy execution before attributing noisy measurements.
5. Record an evidence-backed disposition for each item: retain, strengthen,
   replace, refactor, consolidate, retire, add coverage, use non-test
   validation, or report unresolved evidence. Preserve unresolved protection;
   missing evidence blocks deletion, suppression, or weaker assertions.

## Improve or report

1. Preserve a production defect exposed by a valid test as product evidence;
   fix production instead of weakening the test. For ineffective coverage,
   strengthen or replace it at the owning seam; route uncovered gaps to
   [Write effective tests](write-effective-tests.md).
2. Refactor within authorized scope without dropping distinct fault checks,
   weakening assertions/oracles, sharing mutable state, or hiding a missing
   production seam. Consolidate or retire only when retained coverage catches
   the same fault, no live contract remains, or verified ownership transfer
   places enforcement on a dependency, static/schema gate, or tested owner
   while focused wiring stays covered. Apply
   [Respect test-specific DRY boundaries](../../../knowledge/software-testing/test-code-maintainability.md#respect-test-specific-dry-boundaries).
3. Repair reliability at the diagnosed owner. When tests for real managed
   components rely on custom mounting, interaction, shim, or cleanup plumbing
   without a mature framework library, evaluate adoption under
   [Dependency and supply-chain security](../../../knowledge/security/dependency-supply-chain-security.md)
   and stop for user approval under project policy rather than patching the
   harness. Pure logic and intentional layer-mocked units need no such
   dependency.
4. Reduce execution cost only at a diagnosed hotspot without weakening
   protection or execution trust. For diagnostic or review-only requests,
   report dispositions, evidence, proposed changes, and validation needs
   without editing.

## Prove every result

1. Confirm collection of retained or added tests through project entrypoints.
   Verify each final protection claim against
   [Test coverage obligations](../../../knowledge/software-testing/test-coverage-obligations.md)
   and [Test effectiveness](../../../knowledge/software-testing/test-effectiveness.md):
   named faults must fail and permitted changes must pass. Verify equivalent
   retained protection for consolidation, new-owner enforcement for transfer,
   and no live obligation for retirement.
2. For refactoring, compare collected identities before and after (including
   split cases and parameter rows); verify distinct fault checks and
   independent oracles, using reversible mutations when helpers or tables
   could obscure them; confirm fresh per-case state and cleanup on success and
   failure under [Trustworthy test execution](../../../knowledge/software-testing/trustworthy-test-execution.md).
3. For reliability or cost repairs, compare like-for-like pre/post evidence
   under the bounded protocol, exercising cleanup; disclose missing baselines
   and inconclusive gaps. For runner changes, verify inventories and result
   paths rather than relying on a green aggregate.
4. Restore all temporary mutations, perturbations, sentinels, clocks,
   resources, processes, fixtures, and environment changes; inspect the
   working tree and run focused and broader checks required for the scope.

Finish when every item is completed or explicitly blocked, unauthorized,
review-only, or inconclusive. Report each disposition, diagnosed owner,
performed/skipped checks and outcomes, remaining gaps, and applicable migration
dispositions.

# Review and improve tests

Use this procedure when [Route by task intent](../SKILL.md#route-by-task-intent)
selects review, diagnosis, updating, refactoring, repair, consolidation, or
retirement of existing or proposed tests, suites, harnesses, runners, or test
execution. Complete
[Establish authority, scope, and reading](../SKILL.md#establish-authority-scope-and-reading)
first so authority rules, scope, evidence mode, and all needed Knowledge and
shared references are loaded.

Evaluate every in-scope item independently before changing any test or
execution setting. Neither a requested edit, a failing expectation, nor an
unchanged green run after a behavior-preserving change proves a test still
protects locally owned behavior.

## Evaluate protection and classify the problem

1. **Map tests and live production behaviors bidirectionally** when coverage or
   test value is in scope. Establish required behavior independently of test
   names, author explanations, or passing history. For new, proposed, or
   downshifted blocks—or before retiring/replacing broader tests—inspect the
   target production implementation (or spec/planned seams pre-implementation)
   and search both local and enforcing downstream-owner test suites (stopping
   at that enforcing owner) for competing coverage of the same fault rather
   than judging from titles or diffs alone. Apply
   [Test coverage obligations](../../../knowledge/software-testing/test-coverage-obligations.md)
   (including
   [supported contracts and inputs](../../../knowledge/software-testing/test-coverage-obligations.md#bound-coverage-to-supported-contracts-and-inputs)
   for reusable modules,
   [marginal protection](../../../knowledge/software-testing/test-coverage-obligations.md#find-marginal-protection)
   when downshifting so retired higher-layer assertions are not translated 1:1,
   [reassessing tests after ownership shifts](../../../knowledge/software-testing/test-coverage-obligations.md#reassess-tests-after-ownership-shifts)
   when behavior-preserving changes move enforcement to a dependency, static/
   schema gate, or another tested owner, and
   [keeping change-verification tests temporary](../../../knowledge/software-testing/test-coverage-obligations.md#keep-change-verification-tests-temporary)
   so checks anchored to a retired pre-change state do not remain in the suite
   without a live obligation or reachable reintroduction path) and
   [Test effectiveness](../../../knowledge/software-testing/test-effectiveness.md).
   Record both unowned tests and unprotected live behaviors.
2. **Check fault-revealing state and scale dimensions** for stateful,
   integration, or variable-shape modules per
   [Select fault-revealing scenarios](../../../knowledge/software-testing/test-effectiveness.md#select-fault-revealing-scenarios)
   and
   [scale and input shape](../../../knowledge/software-testing/test-effectiveness.md#treat-scale-and-input-shape-as-fault-dimensions)
   (applying
   [Test execution cost](../../../knowledge/software-testing/test-execution-cost.md)
   to runtime/resource claims).
3. **Apply migration retirement criteria** via
   [Migration retirement assessment](../../../references/software-design/migration-retirement-assessment.md)
   when migration obligations changed or ended.
4. **Inspect test-code structure** against
   [Test-code maintainability](../../../knowledge/software-testing/test-code-maintainability.md),
   separating test-side structural defects from growing unrelated collaborator
   wiring that signals a missing production seam or mixed module responsibility
   (record missing production seams as design findings rather than hiding them
   behind mocks or wrapper builders).
5. **Classify applicable concerns:**

   | Concern                 | Evidence required                                                                                                             |
   | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
   | Effectiveness           | Established requirement, fault and permitted variation, independent oracle, owning seam, and competing protection             |
   | Maintainability         | Specific test-side structural defect distinct from missing production seams, plus protection and isolation invariants to keep |
   | Consistent failure      | Stable signature and evidence locating the defect in production, test, harness, or infrastructure                             |
   | Intermittent outcome    | Exact execution conditions, attempt outcomes, and a bounded comparison protocol                                               |
   | Collection or selection | Expected and actual identities plus honest run, fail, and legitimate-skip paths                                               |
   | Execution cost          | Comparable baseline and candidate using the same cost basis                                                                   |

6. **Assign one evidence-backed disposition per item:** `keep`, `strengthen`,
   `replace`, `refactor`, `consolidate`, `delete`, `add coverage`,
   `no test owed`, or `unresolved`. Reserve **`refactor`** for
   behavior-preserving structural improvements retaining every distinct fault
   check; **`consolidate`** for redundant tests whose fault is already caught
   by retained coverage; and **`delete`** (or **`replace`** with a focused seam
   check) when no live contract remains or verified ownership transfer moves
   enforcement to an upstream dependency, static/schema gate, or tested owner.
   An unresolved value decision blocks deletion, suppression, assertion
   weakening, or replacement with less protection.

## Establish branch-specific evidence

- **Maintainability:** Locate each test-side structural defect per
  [Test-code maintainability](../../../knowledge/software-testing/test-code-maintainability.md),
  confirm the production seam is sound (recording missing seams separately),
  and note the collected test identities, fault checks, independent oracles,
  and isolation/cleanup invariants refactoring must preserve unchanged.
- **Consistent failure:** Reproduce the stable signature when practical, test
  competing hypotheses, and identify whether the owner is production, test,
  fixture/harness, runner config, or infrastructure.
- **Intermittent outcome:** Bind evidence to exact revision, command, platform,
  concurrency, retry policy, and environment. For a retained test, define a
  bounded before/after protocol (retries disabled or every attempt recorded),
  preferring a controlled perturbation of the suspected mechanism over unfocused
  repetition. Removing a test needs no flake reproduction; a replacement tests
  at its new owning seam.
- **Collection, selection, skip, or runner changes:** Compare expected and
  actual test identities bidirectionally across affected project-declared
  entrypoints, covering result/skip paths, hooks, cleanup, scheduling,
  concurrency, and isolation.
- **Execution cost:** Establish a reproducible baseline before editing when
  practical using the same metric, aggregate, environment, and runner config,
  confirming trustworthy execution before attributing noisy measurements.

A larger timeout, higher retry count, weaker assertion, or single favorable
timing sample is never a diagnosis.

## Improve or report

Apply each item's disposition cleanly (for diagnostic or review-only requests,
report dispositions, evidence, proposed changes, and needed validation without
editing):

- Preserve a production defect exposed by a valid test as product evidence;
  fix production rather than weakening the test.
- Strengthen or replace ineffective tests at their owning seam; route verified
  `add coverage` gaps (including uncovered local/wiring gaps after
  downshifting) to [Write effective tests](write-effective-tests.md).
- For **`refactor`**, restructure tests, helpers, or layout within authorized
  scope and project conventions per
  [Respect test-specific DRY boundaries](../../../knowledge/software-testing/test-code-maintainability.md#respect-test-specific-dry-boundaries)
  without dropping distinct cases, weakening assertions/oracles, sharing
  mutable state, or hiding a missing production seam.
- **`consolidate`** or **`delete`** only when retained coverage catches the
  same fault, no live contract remains, or verified ownership transfer places
  enforcement on a dependency, static/schema gate, or tested internal owner
  while focused seam wiring stays covered.
- Repair unreliable or brittle tests at the diagnosed owner. When tests driving
  real framework-managed components or lifecycles rely on hand-rolled mounting,
  interaction, shim, or cleanup harnesses without a mature framework testing
  library, evaluate adopting one per
  [Dependency and supply-chain security](../../../knowledge/security/dependency-supply-chain-security.md)
  and stop to request user approval under project policy rather than patching
  custom harness plumbing (keep pure logic and intentionally layer-mocked unit
  tests free of unnecessary testing-library dependencies). Preserve loaded
  Knowledge evidence boundaries (e.g., headless web UI semantic checks do not
  prove visual layout or keyboard navigation).
- Reduce execution cost only at a diagnosed hotspot while preserving protection
  and execution trust, and leave unresolved protection intact while gathering
  evidence.

## Prove every result

1. Through relevant project-declared entrypoints, confirm collection of
   affected tests that are retained or added.
2. Verify every final protection claim against
   [Test coverage obligations](../../../knowledge/software-testing/test-coverage-obligations.md)
   and [Test effectiveness](../../../knowledge/software-testing/test-effectiveness.md).
   Confirm that tests relied on for protection catch the named faults and
   tolerate permitted changes. For consolidation, verify equivalent retained
   protection; for ownership transfer, verify the new owner's enforcement and
   focused seam checks. For deletion because no live contract remains, verify
   that no test is owed under the applicable coverage criteria, such as
   [retirement of tests bound solely to deleted code](../../../knowledge/software-testing/test-coverage-obligations.md#retire-tests-bound-solely-to-deleted-code).
   Preserve unresolved protection.
3. For **`refactor`**, prove behavioral protection and execution trust stayed
   intact:
   - **Collection:** compare pre- and post-refactor collected test identities
     (accounting for split cases or parameterized rows) so no case silently
     disappears.
   - **Fault sensitivity:** verify every distinct fault check and independent
     oracle still fires, using safe reversible temporary mutations when
     extracted helpers or tables could obscure a branch check.
   - **Per-case isolation and cleanup:** confirm extracted builders create
     fresh per-case mutable state with owned cleanup on success and failure per
     [Trustworthy test execution](../../../knowledge/software-testing/trustworthy-test-execution.md).
4. For reliability repairs, compare pre- and post-change runs under the bounded
   protocol, exercising owned cleanup on success and failure (disclosing any
   missing pre-change sample or inconclusive gap).
5. For collection/selection/skip/runner changes, prove affected inventories and
   result paths rather than relying on a green aggregate.
6. For cost changes, compare the same metric and aggregate under comparable
   conditions, state environmental limits, and recheck effectiveness and trust.
7. Restore every temporary mutation, perturbation, sentinel, clock, resource,
   process, fixture, and environment change, then run focused and broader
   project checks required for the changed scope.

Finish only when every item's own disposition is completed or explicitly
blocked, unauthorized, review-only, or inconclusive. Report each disposition,
diagnosed owner, performed/skipped checks, remaining evidence gaps, and any
[Migration retirement assessment](../../../references/software-design/migration-retirement-assessment.md)
dispositions when selected.

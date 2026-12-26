# Write effective tests

Use this procedure when [Route by task intent](../SKILL.md#route-by-task-intent)
selects new or expanded automated protection, including `add coverage` items
from a test review. Complete
[Establish authority, scope, and reading](../SKILL.md#establish-authority-scope-and-reading)
first so local rules, contracts, commands,
[Test coverage obligations](../../../knowledge/software-testing/test-coverage-obligations.md),
[Test effectiveness](../../../knowledge/software-testing/test-effectiveness.md),
and any conditionally required guidance are loaded.

## Decide whether coverage is owed

1. Treat a request or plan to add a test as a proposal to evaluate, not proof
   that a test is required.
2. When
   [Defensive scope and boundary ownership](../../../knowledge/software-design/defensive-scope-and-boundary-ownership.md)
   applies, establish an accepted requirement, supported execution path, and
   semantic owner independently of current code and proposed tests. If
   production ownership is not established, assign **Production responsibility
   not established**, do **not** design or add a test, and report the missing
   or conflicting evidence (do not edit production unless authorized).
3. For each established production behavior, apply
   [Test coverage obligations](../../../knowledge/software-testing/test-coverage-obligations.md)
   (including
   [Bound coverage to supported contracts and inputs](../../../knowledge/software-testing/test-coverage-obligations.md#bound-coverage-to-supported-contracts-and-inputs)
   for reusable modules) and
   [Test effectiveness](../../../knowledge/software-testing/test-effectiveness.md)
   (for representation or synchronization assertions) to identify the live
   contract, realistic fault, local owner, executable seam, and static gates.
4. Verify competing protection against actual production ownership before
   claiming a gap—especially when adding narrower tests or downshifting retired
   higher-layer assertions per
   [Find marginal protection](../../../knowledge/software-testing/test-coverage-obligations.md#find-marginal-protection):
   - **Inspect production control flow** (or the spec and planned seams
     pre-implementation, re-verifying once implemented) to confirm an uncovered
     local branch, transform/error mapping, distinct state/scale dimension, or
     unverified boundary wiring rather than an already-covered shared handler
     or pass-through.
   - **Search both local and enforcing downstream-owner suites** (stopping at
     that enforcing owner—schema, validator, adapter, client, repository, or
     shared handler) for tests catching the same fault; never infer a gap from
     test titles or translate retired higher-layer assertions 1:1.
5. Assign one supported coverage disposition:
   - **No automated test owed:** no local executable behavior, or a static or
     external check already owns the claim.
   - **Existing protection sufficient:** current local, downstream, or static
     evidence already catches the named fault.
   - **New or modified test required:** a live behavior has an uncovered fault.
6. Separate temporary change-verification checks and transition scaffolding
   anchored to pre-change state from permanent live-contract protection per
   [Keep change-verification tests temporary](../../../knowledge/software-testing/test-coverage-obligations.md#keep-change-verification-tests-temporary),
   carrying dispositions from
   [Migration retirement assessment](../../../references/software-design/migration-retirement-assessment.md)
   when migration obligations apply.

Do not design or implement a test until a concrete protection gap is
established.

## Design and write the test

For every required test:

1. Name the production fault that must make it fail, a permitted change it must
   tolerate, the owning seam, independent oracle, observable failure, fixture,
   and project-declared command—choosing the narrowest owning seam that
   exercises the behavior without restating implementation.
2. Apply
   [Select fault-revealing scenarios](../../../knowledge/software-testing/test-effectiveness.md#select-fault-revealing-scenarios)
   (including
   [scale and input-shape dimensions](../../../knowledge/software-testing/test-effectiveness.md#treat-scale-and-input-shape-as-fault-dimensions)
   when the contract admits materially varying input size or shape) and
   [Trustworthy test execution](../../../knowledge/software-testing/trustworthy-test-execution.md)
   for fixtures, isolation, async/clocks, cleanup, platforms, and external
   processes.
3. For multi-case suites involving async work, real I/O, services,
   subprocesses, databases, containers, or real-time waits—or explicit cost
   tradeoffs—apply
   [Test execution cost](../../../knowledge/software-testing/test-execution-cost.md#overlap-independent-waits-with-intra-suite-concurrency)
   without replacing a required real integration seam with a mock merely for
   speed.
4. Distinguish intentionally layer-mocked unit tests (which may use low-level
   primitives without extra dependencies) from tests driving real
   framework-managed components or lifecycles. When driving real controls
   requires mounting, interaction simulation, global shims, or DOM/lifecycle
   cleanup and the project lacks a mature framework testing library, evaluate
   established libraries per
   [Dependency and supply-chain security](../../../knowledge/security/dependency-supply-chain-security.md)
   and stop to request user approval under project policy rather than
   hand-rolling custom harness plumbing.
5. Check placement and append-bloat before writing—especially during
   downshifting, suite extension, or review-remediation rounds—applying
   [Respect test-specific DRY boundaries](../../../knowledge/software-testing/test-code-maintainability.md#respect-test-specific-dry-boundaries):
   place tests in the semantic owner's file (never copying another subsystem's
   mounting harness into an unrelated test file), keep distinct behaviors in
   separate cases, report growing unrelated collaborator wiring as a missing
   production seam instead of hiding it in a helper, and refactor touched
   helpers/baselines within authorized scope before appending.
6. When edits are authorized, implement the smallest coherent coverage change
   without copy-pasting setup blocks or cramming unrelated assertions into an
   existing case to shrink the diff. For planning/assessment requests, report
   the disposition, placement/helper plan, and proposed test without editing.

## Prove execution and protection

For authorized implementations, verify every reliance on automated protection:

1. Run the narrowest project-declared entrypoint and confirm the runner reports
   every relied-upon test—including reorganized or refactored existing tests—as
   collected.
2. Use a safe, reversible temporary mutation when required by the project or
   needed to prove the new/refactored test catches its named fault. Restore
   every temporary perturbation and remove any temporary change-verification
   tests, fixtures, or pre-change-state assertions written only to drive or
   confirm the transition once no live obligation or reachable reintroduction
   path remains
   ([Keep change-verification tests temporary](../../../knowledge/software-testing/test-coverage-obligations.md#keep-change-verification-tests-temporary)),
   then inspect the working tree afterward.
3. For **No automated test owed**, run the applicable static, schema, or
   non-test validation instead. For **Production responsibility not
   established**, report the missing requirement, supported path, or owner
   without manufacturing validation.
4. Exercise relevant success, failure, cleanup, and supported-environment paths
   per
   [Trustworthy test execution](../../../knowledge/software-testing/trustworthy-test-execution.md),
   then run broader static and behavioral checks required for the changed scope.

For an implementation, finish only when every target behavior has a supported
disposition, every production-responsibility gap is reported without a
cementing test, every automated protection claim is collected and effective,
every no-test disposition has its applicable validation, and every temporary
perturbation and spent change-verification test or assertion is gone. For a
plan or assessment, finish without executing or editing tests when each
disposition, proposed protection (with placement or helper-reuse plan), and
missing evidence item is explicit. In both modes, report performed and skipped
checks with their outcomes.

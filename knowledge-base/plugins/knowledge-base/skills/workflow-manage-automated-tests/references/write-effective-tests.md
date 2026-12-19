# Write effective tests

Use this procedure when [Route by task intent](../SKILL.md#route-by-task-intent)
selects new or expanded automated protection, including `add coverage` work
identified during a test review. Complete
[Establish authority, scope, and reading](../SKILL.md#establish-authority-scope-and-reading)
first so active-working-directory rules, target contracts, existing evidence
paths, project-declared commands,
[Test coverage obligations](../../../knowledge/software-testing/test-coverage-obligations.md),
and [Test effectiveness](../../../knowledge/software-testing/test-effectiveness.md)
(plus any conditionally required Knowledge or shared references) are loaded.

## Decide whether coverage is owed

1. Treat a request or plan to add a test as a proposal to evaluate, not evidence
   that a test is required.
2. For each target behavior that required
   [Defensive scope and boundary ownership](../../../knowledge/software-design/defensive-scope-and-boundary-ownership.md),
   apply it before treating current code as a production contract. Establish an
   accepted requirement, supported execution path, and semantic owner
   independently of the implementation and proposed test.
3. When that evidence does not establish that production should own the
   behavior, assign **Production responsibility not established**. Do not design
   or add a test for it. Report the missing or conflicting evidence and the
   production move, removal, deferral, or human decision indicated by the loaded
   guidance; do not edit production unless the surrounding task authorizes that
   change.
4. For each established production behavior, apply
   [Test coverage obligations](../../../knowledge/software-testing/test-coverage-obligations.md)
   to identify the live contract, realistic defect, local behavioral ownership,
   executable owned seam, and any static gate that could catch the fault. Before
   choosing representation or cross-artifact assertions, also use
   [Test effectiveness](../../../knowledge/software-testing/test-effectiveness.md)
   to establish the requirement they would fix before treating current
   agreement as a protection subject. For a reusable module, compare its
   established interface contract with the protection supplied by all current
   consumers. Distinguish values excluded before the operation by an enforced
   boundary, invalid values representable by its call signature or data shape
   that a real supported path can deliver when the module owns validation, and
   valid values unused by current consumers. Do not treat a caller convention as
   a coverage boundary.
5. Before assigning a coverage gap—especially when adding narrower tests or
   downshifting assertions from a retired higher-layer test (such as browser
   end-to-end or broad integration)—verify competing protection against actual
   production ownership rather than test titles or retired assertion wording:
   - **Inspect the target production implementation** when it already exists to
     confirm that the candidate scenario exercises an uncovered locally owned
     branch, local transform or error mapping, distinct reachable state or scale
     dimension, or unverified boundary-wiring seam—rather than another input
     entering an already-covered shared handler or a pass-through delegating to
     an already-tested downstream owner. For pre-implementation planning or
     test-first design where production code does not yet exist, inspect the
     target specification, planned seam boundaries, and existing local or
     downstream suites, then re-verify against implemented control flow once
     code is written.
   - **Search both local and downstream owner test suites**—the owning test file
     and the test suite of the downstream collaborator or semantic owner that
     actually enforces the candidate fault (such as a schema, validator,
     adapter, client, repository, or shared-handler suite, stopping at that
     enforcing owner rather than tracing transitively across unrelated layers)—
     for coverage catching the same production fault. Never infer a coverage gap
     merely because an input label, caller name, or retired higher-layer
     assertion string does not appear verbatim in narrower test titles.
   - **Do not translate retired higher-layer assertions 1:1:** when existing
     local or downstream tests already catch the shared-handler or downstream
     fault, assign **Existing protection sufficient** for that branch and add
     narrower coverage only for genuinely uncovered local behavior or unverified
     caller-to-owner wiring.
6. Assign one supported coverage disposition:
   - **No automated test owed:** the change has no local executable behavior or
     an applicable static or external validation owns the claim.
   - **Existing protection sufficient:** current evidence already catches the
     realistic fault.
   - **New or modified test required:** a live behavior has an uncovered fault.
7. Identify migration-only scaffolding separately from permanent protection, and
   carry dispositions from
   [Migration retirement assessment](../../../references/software-design/migration-retirement-assessment.md)
   when migration obligations apply.

Finish this step when every target behavior has a disposition and rationale. Do
not design or implement a test until a concrete protection gap is established.

## Design and write the test

For every required test:

1. Name the production fault that must make it fail, a relevant permitted change
   it must tolerate, the owning seam, independent oracle, observable failure,
   fixture, and project-declared command. For representation or synchronization
   checks, apply
   [Test effectiveness](../../../knowledge/software-testing/test-effectiveness.md)
   to bound the protection claim before choosing the assertion.
2. For behavior that is stateful or spans an integration boundary, use
   [Test effectiveness](../../../knowledge/software-testing/test-effectiveness.md)
   to identify independently variable state dimensions and select a complete
   reachable combination that exposes the named fault before finalizing the
   fixture. Add another combination only when it exposes a distinct live fault.
3. For a module whose established contract admits materially varying input size or
   shape, identify whether depth, breadth, density, ordering, contention, failure
   position, or another dimension can expose the named fault. Use the smallest
   bounded deterministic fixture that reaches that state and assert contract
   invariants instead of a copied execution trace. Do not add a scale case solely
   because the unit accepts a collection. Apply
   [Test execution cost](../../../knowledge/software-testing/test-execution-cost.md)
   when the protection claim depends on runtime or resource measurements.
4. Choose the narrowest test that exercises the owned behavior without
   restating the implementation or relying on unrelated behavior.
5. Apply
   [Trustworthy test execution](../../../knowledge/software-testing/trustworthy-test-execution.md)
   to collection, fixtures, ambient state, cleanup, time, ordering, retries,
   concurrency, platforms, and external processes that affect the result.
6. When authoring multi-case tests involving asynchronous work, real I/O,
   external services, subprocesses, databases, containers, or real-time waits—or
   deciding an explicit cost tradeoff—read and apply
   [Test execution cost](../../../knowledge/software-testing/test-execution-cost.md).
   Default to considering bounded intra-suite concurrency (and concurrent
   independent setup or teardown) rather than leaving cases sequential out of
   habit, keeping cases sequential when they are fast synchronous in-memory unit
   checks, lack isolation, contend on CPU or memory, or conflict with runner
   hooks or project conventions. Do not replace a required real integration seam
   with a mock merely to make the test cheaper.
7. Distinguish existing tests that use low-level framework primitives only
   because they mock or isolate a layer (such as view-mocked container tests)
   from tests that must mount, drive, and observe real framework-managed
   components or lifecycles. Do not treat low-level primitives in isolated
   tests as a convention to hand-roll custom DOM mounting, global environment
   shims, synthetic event dispatching, control queries, or cleanup harnesses
   around real controls. Whenever driving real framework-managed lifecycles
   requires mounting rendered controls, simulating user interactions, shimming
   runtime globals, or managing DOM/lifecycle cleanup and the project lacks an
   established framework testing library, evaluate mature ecosystem testing
   libraries from current authoritative sources and
   [Dependency and supply-chain security](../../../references/security/dependency-supply-chain-security.md),
   then obtain user approval under the active project's dependency policy
   before adding a test-scoped dependency; keep pure logic and intentionally
   layer-mocked unit tests free of unnecessary testing-library dependencies.
8. Fit the remaining test design to the active project's conventions and
   available seams. When the production design prevents effective testing,
   report the missing seam rather than hiding it behind a larger fixture or
   more mocks.
9. Perform an iterative placement and append-bloat check before adding new cases
   or assertions—especially when downshifting higher-layer tests, extending
   suites, or during follow-up review-remediation rounds—against the criteria
   and four boundaries in
   [Test-code maintainability](../../../knowledge/software-testing/test-code-maintainability.md):
   - Confirm that the target test file is the semantic owner of the tested
     behavior and its setup: if adding the case would copy another component's
     or subsystem's setup or mounting harness into an unrelated owner's test
     file, place the test in the semantic owner's test file that already owns
     that harness instead.
   - Inspect the target file and adjacent cases for avoidable test-side
     repetition, multi-behavior sprawl, or mixed semantic owners. Extend an
     existing test case only when added assertions complete that same behavior;
     keep distinct behaviors in separate cases.
   - When growing unrelated collaborator wiring points to production coupling,
     report the missing production seam (step 8) instead of wrapping it in a
     test helper.
   - Otherwise, before appending new coverage, refactor or place the touched
     tests within the authorized test scope and active-project test layout
     conventions—reusing or extracting compliant local helpers, parameterizing
     uniform matrices, or splitting cases or suites—while preserving existing
     behavioral protection, independent oracles, and per-case isolation.
10. When edits are authorized, implement the smallest coherent coverage change.
    That boundary scopes which behavioral risks and contracts receive coverage;
    it never licenses copy-pasting inline setup blocks, leaving duplicated
    baselines unfactored, or appending unrelated assertions into an existing
    case to minimize the line diff. For a planning or assessment request, report
    the disposition, structural placement or helper-reuse plan, and proposed
    test without editing.

Finish this step when each new or modified test can fail for its named fault,
pass for the intended behavior, tolerate relevant permitted changes, has an
independently established requirement and expected result, keeps fault-relevant
inputs explicit without avoidable setup duplication, and sits with its semantic
owner.

## Prove execution and protection

1. For each disposition that relies on automated protection, run the narrowest
   project-declared entrypoint and confirm that the runner reports every relied-
   upon test—including any existing tests reorganized or refactored alongside
   the addition—as collected.
2. For a new or modified test, use a safe, reversible mutation when it is
   required by the active project or needed to establish that the test catches
   its named fault (or that refactored existing cases preserved fault
   sensitivity). Restore every temporary change and inspect the working tree
   afterward.
3. For a **No automated test owed** disposition, perform the applicable static,
   schema, external-integration, or other non-test validation instead of test
   collection or mutation.
4. For **Production responsibility not established**, verify and report the
   absent or conflicting requirement, supported path, or semantic owner instead
   of manufacturing test or non-test validation for the unowned behavior.
5. Exercise relevant success, failure, cleanup, and supported-environment paths
   required by
   [Trustworthy test execution](../../../knowledge/software-testing/trustworthy-test-execution.md)
   for the tests that execute.
6. Run the broader static and behavioral checks required by the active project
   and changed scope.

For an implementation, finish only when every target behavior has a supported
disposition, every production-responsibility gap is reported without a
cementing test, every automated protection claim is effective and collected,
every no-test disposition has its applicable validation, and every temporary
mutation or sentinel is gone. For a plan or assessment, finish when each
disposition, proposed protection, and missing evidence item is explicit. Report
performed and skipped checks with their outcomes.

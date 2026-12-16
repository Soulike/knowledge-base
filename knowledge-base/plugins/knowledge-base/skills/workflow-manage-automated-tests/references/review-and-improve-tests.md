# Review and improve tests

Use this procedure when [Route by task intent](../SKILL.md#route-by-task-intent)
selects review, diagnosis, updating, refactoring, repair, consolidation, or
retirement of existing or proposed tests, suites, harnesses, runners, or test
execution. Complete
[Establish authority, scope, and reading](../SKILL.md#establish-authority-scope-and-reading)
first so authority rules, scope, evidence mode, and all Knowledge and shared
references needed by the identified concerns are loaded.

Evaluate and complete every in-scope item independently. A file, suite, or
change may contain tests with different concerns and dispositions.

Before changing an existing test or its execution, establish the live contract
it should protect and assign its disposition through this procedure. Neither a
requested edit or failing expectation—nor an unchanged green run after a
behavior-preserving change—establishes that a test still protects locally owned
behavior.

## Evaluate protection and classify the problem

1. When coverage or test value is in scope, map tests and live production
   behaviors in both directions. Independently establish each test's required
   behavior and expected result; examine its name, author's retention rationale,
   and passing history as evidence rather than accepting them as justification.
   Identify its realistic fault, relevant permitted changes, independent oracle,
   observable failure, and competing test or static evidence. When auditing
   newly added, proposed, or downshifted test blocks—or verifying competing
   protection before replacing or retiring a broader test—open and inspect the
   target production implementation (or the specification and planned seam
   boundaries when reviewing proposed pre-implementation tests) and search both
   the local owning test file and the test suite of the downstream collaborator
   or semantic owner that actually enforces the candidate fault (such as a
   schema, validator, adapter, client, repository, or shared-handler suite,
   stopping at that enforcing owner) for coverage catching the same production
   fault, rather than judging coverage from test titles or diff text alone.
   Apply
   [Test coverage obligations](../../../knowledge/software-testing/test-coverage-obligations.md)
   and [Test effectiveness](../../../knowledge/software-testing/test-effectiveness.md)
   to local behavioral ownership, marginal protection, and representation or
   cross-artifact assertions before deciding their value. Record tests with no
   established behavior and behaviors with no identified protection instead of
   dropping either from the review. For a reusable module, compare its
   established interface contract with protection supplied through current
   consumers. Distinguish values excluded before the operation by an enforced
   boundary, invalid values representable by its call signature or data shape
   that a real supported path can deliver when the module owns validation, and
   valid values unused by current consumers. Do not treat one caller's
   convention as an enforced module boundary.
2. When a behavior-preserving change kept existing tests green while shifting
   where implementation or enforcement lives—such as delegating custom logic to
   a host runtime, framework, or library, moving runtime checks into a
   compiler, lint, or declarative schema gate, extracting logic to another
   independently tested owner, or collapsing redundant branches—re-evaluate
   existing tests targeting the replaced mechanism against the new boundary
   under
   [Reassess tests after ownership shifts](../../../knowledge/software-testing/test-coverage-obligations.md#reassess-tests-after-ownership-shifts).
   First confirm the new owner satisfies the replaced contract across supported
   paths, coercion rules, options, and versions, then separate redundant
   upstream, static-engine, or cross-layer checks to retire or relocate from
   focused seam tests to retain or adapt (wiring, schema or option
   registration, forwarding, local transforms and failure mapping, un-delegated
   guards, and configured upstream contract reliance).
3. When downshifting or retiring broader higher-layer tests (such as browser
   end-to-end or broad integration tests) to narrower owning seams, inspect the
   target production implementation and search both local and downstream owner
   suites for each retired assertion's underlying fault under
   [Find marginal protection](../../../knowledge/software-testing/test-coverage-obligations.md#find-marginal-protection)
   rather than translating retired assertions 1:1 into `add coverage` or
   `replace` items. Assign `consolidate` or `delete` where existing local or
   downstream tests already catch the shared-handler or downstream fault, and
   route only genuinely uncovered local behavior or unverified boundary wiring
   to [Write effective tests](write-effective-tests.md).
4. For behavior that is stateful or spans an integration boundary, identify the
   independently mutable boundaries represented or omitted by the fixture.
   Check whether assumed consistency, retained derived state, or an unexamined
   healthy fallback hides the named fault.
5. For a module whose established contract admits materially varying input size or
   shape, identify whether the current fixtures omit a depth, breadth, density,
   ordering, contention, failure-position, or other dimension that exposes a
   distinct live fault. Require the smallest bounded deterministic fixture and a
   contract-level invariant or independent oracle. Do not infer a stress-test
   obligation from collection input alone, and apply
   [Test execution cost](../../../knowledge/software-testing/test-execution-cost.md)
   to runtime or resource claims.
6. When the review includes tests or support affected by a changed migration
   obligation, or forms part of a final migration assessment, apply
   [Migration retirement assessment](../../../references/software-design/migration-retirement-assessment.md)
   and carry its artifact dispositions and completion gate through the review.
7. Inspect test-code structure and maintainability against the criteria in
   [Test-code maintainability](../../../knowledge/software-testing/test-code-maintainability.md).
   Separate test-side structural defects from growing unrelated collaborator
   wiring that signals a missing production seam or mixed module
   responsibility.
8. Classify every item by the concerns that actually apply:

   | Concern                 | Evidence required                                                                                                             |
   | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
   | Effectiveness           | Established requirement, fault and permitted variation, independent oracle, owning seam, and competing protection             |
   | Maintainability         | Specific test-side structural defect distinct from missing production seams, plus protection and isolation invariants to keep |
   | Consistent failure      | Stable signature and evidence locating the defect in production, test, harness, or infrastructure                             |
   | Intermittent outcome    | Exact execution conditions, attempt outcomes, and a bounded comparison protocol                                               |
   | Collection or selection | Expected and actual identities plus honest run, fail, and legitimate-skip paths                                               |
   | Execution cost          | Comparable baseline and candidate using the same cost basis                                                                   |

9. Assign each test or behavior a supported disposition: `keep`, `strengthen`,
   `replace`, `refactor`, `consolidate`, `delete`, `add coverage`,
   `no test owed`, or `unresolved`. Use **`refactor`** strictly for
   behavior-preserving structural improvements that retain every distinct
   behavioral case and fault check while improving clarity, isolation, or
   organization; reserve **`consolidate`** strictly for redundant tests where
   retained coverage already catches the same realistic fault and overlapping
   cases are removed; use **`delete`** (or **`replace`** with a focused seam
   check) when no live contract remains or confirmed ownership transfer places
   the replaced behavior under an upstream dependency, static/schema gate, or
   independently tested owner. Do not infer protection from test count or line
   coverage, and do not assume a failing or flaky test is defective merely
   because its outcome is disruptive.
10. Record production seams or module responsibilities that prevent direct,
    effective testing—including growing unrelated collaborator wiring across
    tests—as design findings rather than hiding them behind more mocks, broader
    fixtures, or test-only wrapper builders.

Finish this step when every scoped item has its own concern set and disposition
tied to concrete evidence. An unresolved value decision blocks deletion,
suppression, assertion weakening, or replacement with less protection.

## Establish branch-specific evidence

- For **maintainability**, locate each concrete test-side structural defect
  against
  [Test-code maintainability](../../../knowledge/software-testing/test-code-maintainability.md),
  confirm the underlying production seam is sound (recording any missing
  production seam separately as a design finding rather than wrapping it), and
  record the exact collected test identities, behavioral protections,
  independent oracles, and isolation/cleanup invariants that refactoring must
  preserve unchanged.
- For a **consistent failure**, reproduce the stable signature when practical,
  form competing hypotheses, and identify whether the owner is production, the
  test, its fixture or harness, runner configuration, or infrastructure.
- For an **intermittent outcome**, bind the evidence to an exact revision,
  command, platform, concurrency, retry policy, and relevant environment. For a
  retained test, define a bounded before-and-after protocol with retries disabled
  when supported or every attempt captured. Prefer a controlled perturbation of
  the suspected mechanism over unfocused repetition. A remove disposition does
  not require reproducing a flake; a replacement uses conditions relevant to its
  new owning seam.
- For **collection, selection, skip, or runner changes**, compare expected and
  actual test identities in both directions and account for result and skip
  outcomes, lifecycle hooks, cleanup, scheduling, concurrency, isolation, and
  affected project-declared entrypoints as applicable.
- For **execution cost**, establish a reproducible baseline before editing when
  practical. Use the same metric, aggregate, environment, and relevant runner
  configuration for control and candidate; establish execution trust before
  attributing noisy measurements.

Finish this step when each applicable claim has mechanism-level evidence or an
explicit gap. A larger timeout, retry count, reduced assertion, or favorable
single timing sample is not a diagnosis.

## Improve or report

Handle every item according to its own evidence and disposition:

- Preserve a production defect exposed by a correct test as product evidence;
  repair production rather than weakening the test.
- Strengthen or replace an ineffective test at the seam that owns the behavior.
- For an **add coverage** disposition on uncovered live behavior (including
  verified gaps remaining after downshifting a higher-layer test), apply
  [Write effective tests](write-effective-tests.md).
- For a **`refactor`** disposition, restructure the affected tests, helpers, or
  suite layout within authorized scope and active-project test layout
  conventions following the four boundaries in
  [Test-code maintainability](../../../knowledge/software-testing/test-code-maintainability.md).
  Keep the refactoring behavior-preserving: never drop distinct behavioral
  cases, weaken assertions or oracle independence, introduce shared mutable
  state, or conceal a missing production seam behind a test helper.
- Consolidate or delete only when retained evidence catches the same realistic
  fault, no live contract remains, or confirmed ownership transfer places the
  replaced behavior under an upstream dependency, enforced static or schema
  gate, or independently tested internal owner while focused seam tests protect
  wiring, configuration, and locally owned behavior.
- Repair a retained unreliable or brittle test at the diagnosed owner: test,
  fixture, harness, runner configuration, infrastructure, or production. When
  tests that drive real framework-managed components or lifecycles rely on
  hand-rolled mounting, interaction simulation, global shims, or cleanup
  harnesses and the project lacks a mature framework testing library, evaluate
  adopting an established testing library under
  [Dependency and supply-chain security](../../../references/security/dependency-supply-chain-security.md)
  and the active project's dependency and approval policy, then stop and request
  user approval rather than patching custom harness plumbing; do not require
  that library for pure logic or intentionally view-mocked unit tests. Preserve
  the evidence boundaries of loaded Knowledge (such as headless web UI semantic
  checks not proving visual layout or keyboard navigation).
- Reduce execution cost only at a diagnosed hotspot while preserving protection
  and execution trust.
- Leave unresolved protection intact while gathering evidence.

When edits are authorized, apply the smallest coherent changes that satisfy all
in-scope dispositions—including behavior-preserving test refactoring within
authorized scope—and preserve unrelated behavior and user work. For a
diagnostic or review-only request, report the disposition, evidence, proposed
change, and validation still required without editing.

## Prove every result

1. Confirm affected tests are collected through the relevant project-declared
   entrypoints.
2. Apply
   [Test coverage obligations](../../../knowledge/software-testing/test-coverage-obligations.md)
   and [Test effectiveness](../../../knowledge/software-testing/test-effectiveness.md)
   to every final protection claim. A retained, strengthened, or replacement
   test must catch its named fault and tolerate relevant permitted changes. A
   consolidation or deletion must leave equivalent protection, confirm that an
   upstream dependency, enforced static or schema gate, or independently tested
   internal owner satisfies the retired contract while seam wiring stays
   covered, or establish that no test is owed. Preserve unresolved protection
   when its requirement remains uncertain.
3. For a **`refactor`** disposition, prove that behavioral protection and
   execution trust remain unchanged:
   - **Test collection:** compare pre- and post-refactor collected test
     identities through the relevant project-declared entrypoints (accounting
     explicitly for split single-behavior cases or parameterized rows) so no
     behavioral case is silently dropped or uncollected.
   - **Fault sensitivity:** verify that every distinct fault check, independent
     oracle, and failure detection remains intact, using safe, reversible
     temporary mutations when extracting builders, splitting cases, or
     parameterizing tables could obscure or weaken a branch check.
   - **Per-case isolation and cleanup:** confirm that extracted builders produce
     fresh per-case mutable state with owned lifecycle cleanup on success and
     failure under
     [Trustworthy test execution](../../../knowledge/software-testing/trustworthy-test-execution.md),
     with no newly shared mutable state or order dependence.
4. For a reliability repair, compare relevant pre- and post-change executions
   under the bounded protocol. Exercise owned cleanup on success and failure and
   state when a pre-change sample could not be obtained. Report the result as
   verified only when the evidence establishes both trustworthy execution and
   preserved protection; otherwise report the exact inconclusive gap.
5. For collection, selection, skip, or runner changes, prove the affected
   inventories and result paths rather than relying on a green aggregate.
6. For cost changes, compare the same metric and aggregate under comparable
   conditions, report environmental limits, and recheck effectiveness and
   execution trust.
7. Restore every temporary mutation, perturbation, sentinel, clock, resource,
   process, fixture, and environment change. Run the focused and broader checks
   required by the active project and changed scope.

Finish only when every item's own disposition is completed or explicitly
blocked, unauthorized, review-only, or inconclusive; completion of one branch
does not satisfy another. Report each disposition, diagnosed owner, performed
and skipped checks, and remaining evidence gaps. When
[Migration retirement assessment](../../../references/software-design/migration-retirement-assessment.md)
was selected, include its artifact dispositions and completion status within the
accepted task boundary.

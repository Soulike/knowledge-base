# Write effective tests

Use this procedure when [Route by task intent](../SKILL.md#route-by-task-intent)
selects new or expanded protection. Complete
[Establish authority, scope, and reading](../SKILL.md#establish-authority-scope-and-reading)
first.

## Decide whether coverage is owed

1. Treat a request to add a test as a proposal. Establish the live contract,
   realistic fault, local owner, and executable seam independently of proposed
   assertions. If production ownership is unestablished, report the missing
   requirement, supported path, or owner; do not design a test or edit
   production without authority.
2. Apply [Test coverage obligations](../../../knowledge/software-testing/test-coverage-obligations.md)
   to judge whether an automated test is owed, existing protection suffices, or
   a gap needs new or modified coverage. Inspect production control flow and
   both local and enforcing downstream-owner suites; stop at that enforcing
   owner. Do not infer a gap from titles or translate retired higher-layer
   assertions 1:1.
3. Distinguish temporary change verification from live-contract protection per
   [Keep change-verification tests temporary](../../../knowledge/software-testing/test-coverage-obligations.md#keep-change-verification-tests-temporary).
   For migrations, carry forward applicable dispositions from
   [Migration retirement assessment](../../../references/software-design/migration-retirement-assessment.md).

Do not implement a test until a concrete protection gap is established.

## Design and write the test

1. Name the fault that must make it fail, a permitted change it must tolerate,
   the owning seam, independent oracle, observable failure, fixture, and
   project-declared command. Use the narrowest seam that exercises the
   behavior. Apply [Test effectiveness](../../../knowledge/software-testing/test-effectiveness.md)
   and [Test-code maintainability](../../../knowledge/software-testing/test-code-maintainability.md)
   for compact contract scenarios, minimal doubles, and semantic-owner
   placement; prefer direct leaf tests to heavy outer-orchestrator harnesses.
2. Apply [Trustworthy test execution](../../../knowledge/software-testing/trustworthy-test-execution.md)
   for isolation, async/clocks, cleanup, platforms, and external processes.
   For real I/O, services, subprocesses, waits, or explicit cost tradeoffs,
   apply [Test execution cost](../../../knowledge/software-testing/test-execution-cost.md)
   without replacing a required integration seam with a mock merely for speed.
3. When real framework-managed components require mounting, interaction
   simulation, global shims, or lifecycle cleanup and the project lacks a
   mature testing library, evaluate adoption under
   [Dependency and supply-chain security](../../../knowledge/security/dependency-supply-chain-security.md)
   and stop for user approval under project policy rather than hand-rolling
   harness plumbing. Intentional layer-mocked unit tests need no such
   dependency merely for low-level primitives.
4. When edits are authorized, implement the smallest coherent change. For
   planning or assessment, report the disposition, proposed protection and
   placement/helper plan without editing.

## Prove execution and protection

1. Run the narrowest project-declared entrypoint and confirm collection of
   every test on which protection relies, including reorganized cases.
2. Use a safe, reversible temporary mutation when required or needed to prove
   the test catches its named fault. Restore all perturbations, remove spent
   transition checks, and inspect the working tree afterward.
3. When no automated test is owed, run applicable static, schema, or non-test
   validation instead. Report missing production responsibility without
   manufacturing validation.
4. Exercise relevant success, failure, cleanup, and supported-environment paths
   per [Trustworthy test execution](../../../knowledge/software-testing/trustworthy-test-execution.md),
   then run broader checks required for the changed scope.

Finish when every behavior has an evidence-backed disposition, all claimed
automated protection is collected and effective, applicable non-test validation
is performed, and temporary changes are gone. Report missing production
responsibility, performed and skipped checks with outcomes, and evidence gaps.

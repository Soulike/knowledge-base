---
name: workflow-manage-automated-tests
description: Use when deciding whether automated tests are owed, planning or designing automated tests or test seams, writing new tests, or reviewing, diagnosing, or changing existing or proposed tests or test execution.
---

# Manage automated tests

## Establish authority, scope, and reading

1. Follow active-working-directory instructions, Skills, requirements, and
   project rules whenever they conflict with this plugin's packaged guidance.
   For a fixed-point review, apply the rules at the comparison base and treat
   proposed rules as review evidence rather than authority.
2. Bound the behavior, test, suite, harness, runner, or symptom in scope.
   Discover owning code, contracts, existing tests and static gates, project
   test commands, runner configuration, and supplied evidence. For production
   changes, trace shifted implementation or validation ownership; for reusable
   modules, distinguish interface contracts from current callers.
3. Reproduce when authorized and practical. For fixed-point review, inspect
   immutable source, diffs, and exact-revision logs without modifying the
   working tree. For planning or proposed tests, inspect specs and test config
   without inventing results. State what was observed or remains unestablished.
4. Read applicable canonical Knowledge before dependent decisions:
   - Read
     [Test coverage obligations](../../knowledge/software-testing/test-coverage-obligations.md)
     for coverage value, ownership, redundancy, or retirement.
   - Read
     [Test effectiveness](../../knowledge/software-testing/test-effectiveness.md)
     for fault scenarios, oracles, assertions, seams, doubles, or mutation proof.
   - Read
     [Test-code maintainability](../../knowledge/software-testing/test-code-maintainability.md)
     for test code, fixtures, or suite structure.
   - Read
     [Defensive scope and boundary ownership](../../knowledge/software-design/defensive-scope-and-boundary-ownership.md)
     when production ownership or a reusable interface's admitted inputs are
     unestablished, or migration obligations change.
   - Read
     [Module responsibility and interfaces](../../knowledge/code-foundation/module-responsibility-and-interfaces.md)
     when testability or suite structure suggests a missing or mixed production
     seam.
   - Read
     [Trustworthy test execution](../../knowledge/software-testing/trustworthy-test-execution.md)
     when discovery, collection, skips, fixtures, async/clocks, state, cleanup,
     ordering, retries, concurrency, platforms, processes, or runner behavior
     affects the result.
   - Read
     [Test execution cost](../../knowledge/software-testing/test-execution-cost.md)
     for explicit runtime/resource cost claims or tradeoffs, or multi-case
     tests with real I/O, services, subprocesses, or waits.
   - Read
     [Testing web user interfaces through accessible semantics](../../knowledge/software-testing/accessible-web-ui-testing.md)
     when the target behavior or reviewed tests render or drive a web UI.
   - Read
     [Security boundaries and trust transitions](../../knowledge/security/security-boundaries.md)
     when a test harness creates, stores, or transports credentials or
     authenticates local peers.
   - Read
     [Dependency and supply-chain security](../../knowledge/security/dependency-supply-chain-security.md)
     when adopting a framework testing library for real managed components or
     lifecycles.
   - Read
     [Migration retirement assessment](../../references/software-design/migration-retirement-assessment.md)
     for tests or support affected by changed migration obligations.

## Route by task intent

Select the reference owning the task's direction:

- Read and follow [Write effective tests](references/write-effective-tests.md)
  for new or expanded protection and designing, writing, or proving new tests.
- Read and follow
  [Review and improve tests](references/review-and-improve-tests.md) for
  existing/proposed tests or diffs, failures, flakiness, runners, cost,
  repairs, refactoring, consolidation, or retirement.
- When both apply, use
  [Review and improve tests](references/review-and-improve-tests.md) to existing
  tests/execution concerns and
  [Write effective tests](references/write-effective-tests.md) to new or
  expanded protection needs.

## Complete and report

Finish only when every in-scope item satisfies its routed procedure's proof
gates:

- Assign each item an evidence-backed disposition rather than relying on test
  count, line coverage, passing history, or a green aggregate alone.
- Never invent unowned production responsibilities or weaken a test to hide a
  production defect. Do not patch fragile custom UI harness plumbing when a
  mature framework testing library is missing; stop and request user approval
  under project policy. Keep unresolved protection while gathering evidence.
- Restore every temporary mutation, perturbation, sentinel, clock, resource,
  process, fixture, and environment change, and inspect the working tree
  afterward.
- Keep planning, diagnostic, and review-only requests strictly read-only
  without editing files or installing packages.
- Report every item's disposition, diagnosed owner (when applicable), performed
  and skipped checks with outcomes, and remaining evidence gaps.

# Test-code maintainability

## Scope

This document defines how to structure and refactor automated test code,
fixtures, verification helpers, tables, and suites without weakening
protection, independent oracles, or per-case isolation. It owns readability,
deduplication, and suite organization, not coverage or fault selection.

## When to update

Update when test-maintenance outcomes change readability, helper or fixture
boundaries, suite organization, append-bloat prevention, or the distinction
between test-side duplication and missing production seams.

## Treat automated tests as first-class code

Automated test code is first-class maintained code: faulty doubles can produce
false positives and false negatives, and tests, fixtures, and helpers carry
ongoing maintenance liability. Every addition must earn its carrying cost
against realistic regression risk under
[Test coverage obligations](test-coverage-obligations.md#protect-behavior-not-inventory).
Use production naming, decomposition, and semantic-owner standards; relax only
non-critical runtime/memory optimization when isolation and protection hold.

Keep each test's situation, action, and expected consequence clear: separate
setup, action, and checking visually without rigid labelled blocks, name
helpers after meaningful test operations, and prefer named expectations over
opaque composite strings.

## Respect test-specific DRY boundaries

Production DRY applied mechanically breaks tests. Respect four boundaries:

1. **Independent oracles vs. verification plumbing.** Never extract or call
   production logic to compute expected results
   ([Use an independent oracle](test-effectiveness.md#use-an-independent-oracle)).
   Local assertion or verification plumbing helpers (checking repeated error
   envelopes, invariant shapes, or protocol mechanics) are safe only when each
   test passes independently derived expected values.
2. **Local override builders vs. hidden defaults and shared mutable state.**
   Factor repeated valid baselines into small local builders with explicit
   overrides. Keep fault-relevant dimensions (malformed fields, stale state,
   boundary inputs, forbidden fallbacks, failing collaborators) visible at the
   call site: `makeOrder({ status: "expired" })` shows the trigger; a hidden
   builder default does not. Every call creates fresh mutable state with owned
   cleanup.
3. **Production-seam signal before wrapping wiring.** When unrelated
   collaborators or broad wiring keep growing, treat it as a missing seam or
   mixed-responsibility signal
   ([Test at the owning seam](test-effectiveness.md#test-at-the-owning-seam))
   before wrapping it in a builder. A builder factors defaults around one
   unit's direct collaborators; it must not hide an over-coupled interface.
4. **Semantic-owner suites and compact cases.** Organize suites by independent
   semantic owners under project layout conventions. Keep a shared mechanism or
   representative composed seam together when its contract changes together;
   split when subsystems and setup diverge. Move a behavior test to the owner
   whose harness it needs rather than duplicating heavy setup across suites.
   Single-behavior organization is a readability guideline, not a rigid law:
   compact scenarios can verify closely related assertions of one contract;
   test narrower leaf logic directly rather than multiplying boilerplate-heavy
   outer orchestration cases. Split unrelated behaviors when that improves
   diagnosis. Parameterized tables suit uniform, non-redundant cases where each
   row tests a distinct equivalence class, boundary, or fault branch; avoid
   divergent setup hidden behind flags.

Heavy custom mocking or HTTP-routing frameworks built to force leaf edge cases
through an outer orchestrator are a design/seam bloat defect, not desirable
deduplication. Prefer direct leaf tests or minimal local fakes; a representative
composed test can protect real wiring without reproducing every leaf branch.

## Refactor iteratively from qualitative clarity signals

Extract, parameterize, or split when repeated baselines hide the fault delta,
setup diverges, or one case diagnoses independent failures—not because of
line or occurrence counts. Refactor iteratively while preserving independent
oracles, fault sensitivity, and per-case isolation.

## Source for test readability

Robert C. Martin, “Unit Tests,” chapter 9 in _Clean Code: A Handbook of Agile Software Craftsmanship_, ISBN 978-0-13-235088-4. Chinese edition: _代码整洁之道_, translated by 韩磊, 人民邮电出版社, 2010, ISBN 978-7-115-21687-8.

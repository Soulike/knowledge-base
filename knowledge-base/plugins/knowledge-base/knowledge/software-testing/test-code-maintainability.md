# Test-code maintainability

## Scope

This document defines framework-independent principles for structuring,
factoring, organizing, and iteratively refactoring automated test code, local
fixture builders, verification helpers, parameterized tables, and test suites as
first-class maintained code without weakening behavioral protection, oracle
independence, or per-case isolation. It governs test-side readability,
deduplication boundaries, and suite organization rather than deciding whether
coverage is owed or which behavioral faults, seams, or execution guarantees a
test must establish.

## When to update

Update this document when real test-maintenance outcomes, refactoring reviews,
or recurring test-suite defects change the boundaries for test readability,
verification helpers, fixture builders, parameterized tables, semantic-owner
suite organization, append-bloat prevention, or distinguishing test-side
duplication from missing production seams.

## Treat automated tests as first-class code

Automated test code is first-class maintained code governed by the same naming,
decomposition, anti-duplication, semantic-owner organization, and
iterative-refactoring standards as production code. Relax only non-critical
runtime or memory micro-optimization for readability when isolation, execution
trust, behavioral protection, and suite resource limits hold.

Keep each test's situation, action, and expected consequence clear: separate
setup, action, and checking visually without rigid labelled blocks, name
helpers after meaningful test operations, and prefer named expectations over
opaque composite strings.

## Respect test-specific DRY boundaries

Naive production DRY breaks tests when applied mechanically. Respect four
test-specific boundaries:

1. **Independent oracles vs. verification plumbing.** Never extract or call
   production logic to compute expected results
   ([Use an independent oracle](test-effectiveness.md#use-an-independent-oracle)).
   Local assertion or verification plumbing helpers (checking repeated error
   envelopes, invariant shapes, or protocol mechanics) are safe only when each
   test passes independently derived expected values.
2. **Local override builders vs. hidden defaults and shared mutable state.**
   Factor repeated valid baselines—domain records, dependency wiring,
   synchronization barriers, or assertion setups—into small local builders
   accepting explicit overrides. Keep every fault-relevant dimension (malformed
   fields, stale state, boundary inputs, forbidden fallbacks, failing
   collaborators) explicit at the call site rather than in builder defaults:
   `makeOrder({ status: "expired" })` shows the trigger while eliding valid
   baseline fields, whereas a default `makeOrder()` silently setting
   `status: "expired"`, a fallback cache, or a failing stub hides what drives
   the outcome. Each builder call must create fresh per-case mutable state with
   owned lifecycle cleanup.
3. **Production-seam signal before wrapping wiring.** When unrelated
   collaborators or broad environment wiring keep growing across tests, treat
   that first as a missing production-seam or mixed-responsibility signal
   ([Test at the owning seam](test-effectiveness.md#test-at-the-owning-seam))
   before wrapping it in a builder. A local wiring builder factors valid
   defaults around a sound seam (one unit's direct collaborators); it must not
   conceal an over-coupled interface forcing unrelated subsystems into tests.
4. **Semantic-owner suites, single-behavior cases, and uniform parameterized
   tables.** Organize and split test suites by independently changing semantic
   owners under active-project test layout conventions—never PR-, ticket-, or
   change-event-themed mega-files. Keep a single-file home for a genuinely
   shared cross-cutting mechanism (e.g., shared error mapping or telemetry) or
   a representative end-to-end composed seam whose contract changes together;
   split when subsystems, collaborators, and setup diverge. Treat the need to
   copy another component's or subsystem's setup or mounting harness into an
   unrelated owner's test file as a misplaced-owner signal: move the behavior
   test into the semantic owner's test file where that harness belongs rather
   than duplicating heavy harnesses across owner suites. Extend an existing
   test case only when added assertions complete that same behavior; keep a
   distinct behavior in a separate case (sharing valid baselines via a local
   override builder or compact table) and split multi-behavior cases instead of
   appending unrelated assertions. Limit parameterized tables to uniform,
   non-redundant matrices where each row tests a distinct equivalence class,
   boundary, or fault branch—no redundant rows or conditional flags hiding
   divergent setup.

## Refactor iteratively from qualitative clarity signals

Trigger extraction, parameterization, and splitting from qualitative repetition
and clarity signals—duplicated baselines obscuring the fault delta, divergent
collaborator setup in one file, or one case diagnosing independent failures—not
universal line-count caps or mechanical occurrence-count thresholds. Refactor
helpers, fixtures, and suite layout iteratively as coverage grows while
preserving independent oracles, fault sensitivity, and per-case isolation.

## Source for test readability

Robert C. Martin, “Unit Tests,” chapter 9 in _Clean Code: A Handbook of Agile Software Craftsmanship_, ISBN 978-0-13-235088-4. Chinese edition: _代码整洁之道_, translated by 韩磊, 人民邮电出版社, 2010, ISBN 978-7-115-21687-8.

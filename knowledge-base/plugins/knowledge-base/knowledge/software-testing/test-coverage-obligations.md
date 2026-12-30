# Test coverage obligations

## Scope

This document defines when automated protection is owed, locally owned,
redundant, or ready to retire. It governs coverage decisions across local
execution, external and static checks, and ownership shifts; test construction
and organization have separate responsibilities.

## When to update

Update when real defects, suite audits, or ownership shifts change coverage
justification, supported inputs, marginal protection, or retirement.

## Protect behavior, not inventory

Automated test code is itself maintained code: faulty doubles can create false
positives or false negatives, and every test, fixture, and helper carries
ongoing maintenance liability. Each must earn that carrying cost against
realistic regression risk. A test earns its place by detecting a realistic
violation of a supported contract without rejecting permitted changes. Test
count, line coverage, and proximity to changed code are discovery aids, not
proof. Identify:

1. the production change that should make the test fail;
2. why that change violates a live contract;
3. whether another test or static gate already rejects it;
4. whether the test observes the behavior strongly enough to distinguish the
   defect; and
5. which permitted changes, including compatible dependency updates, must leave
   it passing.

Add protection when no existing test or static gate rejects the named fault.
Missing evidence for a requirement leaves an ownership question to resolve; it
does not permit removing an existing commitment.

Observable behavior changes normally need protection for the new contract.
Behavior-preserving changes need no ceremonial tests; existing tests verify
external equivalence during the change, then require reassessment if ownership
shifts ([Reassess tests after ownership shifts](#reassess-tests-after-ownership-shifts)).

Static guarantees stop at their boundary. A compiler proves properties of
checked code, but a type annotation on network, database, file, or deserialized
data is not runtime validation; parsing, normalization, compatibility handling,
and rejection at those seams can require tests.

Consider a fault-revealing scenario while designing the interface:
uncontrollable inputs or unobservable effects at the owning seam surface design
issues. Test-first feedback does not make a transition check permanent
([Keep change-verification tests temporary](#keep-change-verification-tests-temporary)).

## Establish the owned behavior

A test must execute locally owned behavior that its environment can run and
observe. Locally interpreted configuration is local behavior; a declaration
consumed only by an unavailable external system lacks a local seam. Test local
interpretation, transformation, validation, or assembly and transport through
the owning interface. Use platform syntax/schema validation or the real
integration when proportionate instead of manufacturing local tests for external
semantics.

Execute local scripts, CLI tools, or hooks and assert outputs, exit status, or
side effects rather than matching source text, which can pass when behavior
breaks. Assert source form only when form itself is the contract (such as
compatibility with a parser unavailable locally), using a structural parser
when structure matters.

### Separate local emission logic from static external-consumer text

An emitter owns assembly and transport: placement, delimiters, encoding,
escaping, and conditional selection, filtering, merging, or overrides. Cover
that contract once, without importing a static constant as its own oracle or
asserting every sentence. Editing an unconditionally emitted static payload
does not add local behavior: a substring assertion merely repeats the constant;
use existing transport coverage plus applicable schema or syntax validation and
external-runtime verification when proportionate. Local code that conditionally
selects, computes, or enforces content still earns tests for semantic
differences across inputs.

### Bound coverage to supported contracts and inputs

Apply the [two-tier module-boundary doctrine](../code-foundation/module-responsibility-and-interfaces.md#make-each-module-self-contained-across-its-interface).
Public/reusable interfaces and cross-trust or privileged effect-owning
boundaries need exhaustive contract coverage for every admitted input/state;
current callers cannot narrow that contract. In a closed application,
proportionate internal coverage follows realistic faults and owned behavior:
entry-validated or controlled inputs need not be revalidated at every seam.
`export` alone does not promote an internal unit. Inspect interfaces, enforced
gates, and real supported paths; a consumer test proves integration, not the
whole reusable contract.

Classify candidate inputs before treating them as coverage obligations:

1. Values blocked on every supported path by an enforced static gate, opaque
   constructor, schema, or non-bypassable runtime boundary do not become
   supported because a cast, private mutation, or impossible fixture creates
   them.
2. Values representable by the signature or shape that violate an owned
   invariant earn rejection coverage only when a real supported producer or
   path can deliver them and the module owns interpreting them or admitting
   their side effects; protect both the failure and absence of callbacks,
   persistence, or other prevented effects.
3. Values admitted by a reusable interface but unused by current callers remain
   governed by its contract; judge them against distinct faults and competing
   protection, not caller demand alone.

Apply [Defensive scope and boundary ownership](../software-design/defensive-scope-and-boundary-ownership.md)
when producer, supported path, invariant, or effect owner is unestablished.
Tests follow production ownership; they do not create it.

## Find marginal protection

Common test shapes add little or no independent protection when:

- A test repeats a guarantee whose accept-or-reject shape is directly readable
  from a declaration; non-obvious refinements, transformations, security
  boundaries, and unchecked runtime seams remain worth exercising.
- A substring or regex check asserts verbatim clauses inside an unconditionally
  emitted static payload whose assembly and transport are already covered
  ([Separate local emission logic from static external-consumer text](#separate-local-emission-logic-from-static-external-consumer-text)).
- A test retests an upstream framework mechanism without asserting local
  transformation, arguments, side effects, failure propagation, or wiring.
- Extra inputs hit an already-covered branch without exposing a distinct
  boundary, failure mode, or reachable state dimension.
- The same result is asserted across layers when only one layer owns it.
- A narrower test merely translates a retired higher-layer assertion when the
  path enters an already-covered handler or tested downstream owner, adding no
  local branch, transform/error mapping, distinct state/scale dimension, or
  unverified wiring.
- A runtime assertion repeats a property enforced across relevant code by a
  compiler, linter, schema generator, or equivalent static gate.

Prefer a static gate for a broadly expressible property lacking one, not a
single example; unchecked runtime inputs still need coverage. Redundancy
depends on independent faults and ownership, not wording: similar tests can
guard separate branches, and differently named tests can fail for the same
reason. When downshifting, retain only locally owned behavior, distinct states,
or wiring not already covered by local or downstream tests.

## Reassess tests after ownership shifts

Keep existing tests intact during a behavior-preserving change to verify
external equivalence; afterward, retain only those that catch locally owned
faults. Reassess when implementation or validation moves to a runtime,
framework, library, static/schema gate, or another tested owner, or redundant
paths collapse.

Confirm the new owner enforces the contract across supported paths, coercion
rules, options, and versions. Then retire tests that only retest upstream
internals, schema engines, or another layer's rules; keep focused checks for
wiring, schema/option registration, forwarding, local transforms/error mapping,
undelegated guards, and reliance on configured upstream behavior.

## Retire tests bound solely to deleted code

Tests whose sole subject is deleted or retired internal production code do not
justify keeping dead production paths alive; retire those isolated tests
together with the removed implementation once reachability confirms no live
consumer or compatibility obligation remains. Keep direct seam protection for
every surviving contract—including self-guaranteed unit coverage on extracted
reusable modules independently of outer integration suites.

## Keep change-verification tests temporary

The permanent suite protects current live contracts, not how a change departed
from a prior state. Remove transition-only assertions, old-versus-new checks,
fixtures, and adapters once no live obligation or reachable reintroduction path
remains. Retain a prior-state check only for supported older clients, live
persisted/wire-format inputs, unresolved compatibility or staged cutover, an
upstream default, or a security boundary that can reintroduce it. Express
exclusivity or completeness through the current contract.

## Source for early feedback

Robert C. Martin, “Unit Tests,” chapter 9 in _Clean Code: A Handbook of Agile Software Craftsmanship_, ISBN 978-0-13-235088-4. Chinese edition: _代码整洁之道_, translated by 韩磊, 人民邮电出版社, 2010, ISBN 978-7-115-21687-8.

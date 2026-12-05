# Test effectiveness

## Scope

This document defines framework-independent principles for deciding whether an
automated test provides useful behavioral protection and for choosing the fault
scenario, fixture, seam, oracle, assertions, doubles, and test structure that
keep that protection effective and maintainable.

## When to update

Update this document when evidence from real defects, test maintenance, module
decomposition, or mutation analysis changes criteria for valuable coverage,
fault-revealing scenarios, redundant assertions, misleading oracles, test
layers, fixture builders, suite organization, test-structure design signals, or
realistic faults a test should expose.

## Protect behavior, not inventory

A test earns its place by detecting a realistic violation of a supported
contract without rejecting permitted changes. Establish the requirement
independently of the assertion, its name, or its author's explanation. Test
count, line coverage, and proximity to changed code are discovery aids, not
proof of protection. Useful coverage identifies:

1. the production change that should make the test fail;
2. why that change violates a live contract;
3. whether another test or static gate already rejects it;
4. whether the test observes the behavior strongly enough to distinguish the
   defect; and
5. which permitted changes—in the unit under test or compatible internal
   updates inside integrated dependencies—must leave the test passing.

Add protection when no existing test or static gate rejects the named fault.
Missing evidence for a requirement leaves an ownership question to resolve; it
does not permit removing an existing commitment.

Externally observable behavior changes normally need protection for the new
contract. Behavior-preserving changes—renames, pure type tightening, or
removing unreachable branches—gain nothing from ceremonial tests; existing
tests and static gates supply the evidence.

Static guarantees stop at their boundary. A compiler proves properties of
checked code, but a type annotation on network, database, file, or deserialized
data is not runtime validation; parsing, normalization, compatibility handling,
and rejection at those seams can require tests.

Consider a fault-revealing scenario while designing the production interface;
uncontrollable inputs or unobservable effects at the owning seam surface design
issues before dependencies harden. Test-first development supplies early
feedback without making a scenario realistic or an oracle independent.

## Establish the owned behavior

A test must execute behavior owned by code the declared test environment can
run and observe. File type does not decide ownership: locally interpreted
configuration is local behavior, whereas declarations consumed only by an
unavailable external system lack a local seam. Parsing an external declaration
locally to assert a literal restates source without exercising external
behavior; apply platform syntax or schema validation and verify the real
integration when proportionate. Test local interpretation, transformation,
validation, or transmission through the owning interface; otherwise use
non-test validation instead of manufacturing a test.

Execute local scripts, CLI tools, or hooks and assert outputs, exit status, or
side effects rather than matching source text, which can pass when behavior
breaks. Assert source form only when form itself is the contract (such as
compatibility with a parser unavailable locally), using a structural parser
when structure matters.

Evaluate a reusable module from its established interface contract separately
from current caller conventions; a consumer test proves one caller's
integration without narrowing the contract or proving reachability. Inspect the
complete interface, enforced gates, and real supported producers and paths
without forcing a separate file or layer when existing tests exercise the
owning seam.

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
3. Values accepted by the complete interface but unused by current consumers
   remain governed by the contract; judge coverage by a distinct realistic
   fault and competing protection rather than caller demand alone.

Apply
[Defensive scope and boundary ownership](../software-design/defensive-scope-and-boundary-ownership.md)
first whenever producer, supported path, invariant, validation owner, or
effect-owning boundary is unestablished. Tests follow production ownership;
they do not create it.

## Find marginal protection

Common test shapes add little or no independent protection when:

- A test repeats a guarantee whose accept-or-reject shape is directly readable
  from a declaration; non-obvious refinements, transformations, security
  boundaries, and unchecked runtime seams remain worth exercising.
- A test retests an upstream framework mechanism without asserting local
  transformation, arguments, side effects, failure propagation, or wiring.
- Extra inputs hit an already-covered branch without exposing a distinct
  boundary, failure mode, or reachable state dimension.
- The same result is asserted across layers when only one layer owns it.
- A runtime assertion repeats a property enforced across relevant code by a
  compiler, linter, schema generator, or equivalent static gate.

When a broadly expressible static property lacks a gate, prefer adding the gate
over testing one example; static analysis does not replace runtime coverage for
unchecked inputs. Redundancy depends on independent failure, not textual
similarity: similar tests can guard separate branches, while differently
written tests can be redundant when they fail only for the same reason.

## Select fault-revealing scenarios

After naming the live contract and realistic defect, identify states that vary
independently and affect that defect—authority, derived store, persistence
record, immutable artifact, cache, external dependency, or async step. Model
only contract-participating dimensions; uniformly healthy, consistent fixtures
can miss the named fault.

Choose reachable degraded, partial, stale, absent, or contradictory
combinations exposing distinct live faults rather than a Cartesian product or
impossible states. A combination earns coverage when it can occur and changes
an owned decision, capability, failure, or side effect.

Control every independently meaningful input. When a fallback, cache, or
retained derived value exists, specify whether using it is permitted or
forbidden rather than relying on fixture defaults. When a contract requires
both a retained capability and absence of a secondary authority, fallback,
mutation, or side effect, assert both alongside a positive control proving the
fixture can exercise the capability.

For orchestration forwarding collaborator results, a call assertion proves the
interaction but not that the returned value reached the downstream decision.
For each forwarded value, name a plausible wiring fault (omission, substitution
with another snapshot or context, or swapped results), pick fixtures where
correct and faulty forwarding yield different semantic outcomes at the
decision-owning seam, and assert that outcome. Treat call assertions as
supplemental unless interaction is the contract, split into focused scenarios
when one fixture cannot distinguish forwarded values, and apply
[controlled mutation evidence](#prove-the-test-has-teeth) when unsure.

For example, if current configuration leaves an input unclassified while
historical configuration selects no action, forwarding the historical result
yields no action whereas omitting it fails as unclassified; fixtures yielding
the same decision cannot prove forwarding.

Schema parsing and dismissal checks do not prove freshness, identity, or
precondition checks elsewhere. Exercise each independently implemented
admission or execution path that can omit a required check, asserting that
stale or mismatched input changes the semantic outcome at the owner rather than
merely being accepted or forwarded.

Cover detailed combinations at the narrowest owning seam, adding a
representative composed check at the highest-risk user-observable state (such
as when transport can drop or substitute values) instead of defaulting to the
happy path when cross-boundary wiring can fail. Avoid generic "unavailable"
fixtures leaving a forbidden fallback or cache unexamined: test reachable
partial failure (e.g., an available resource whose prepared artifact is missing
while a cache remains), asserting both the required outcome and no fallback
ran, plus a separate reachable contradiction where surviving derived data must
not act as a second authority.

### Treat scale and input shape as fault dimensions

When a contract admits materially varying input size or shape, model dimensions
changing reachable correctness state—size, depth/execution waves,
breadth/fan-out, density, ordering, contention, early/late failure,
cancellation position, and mixes of successful, satisfied, failed, blocked, and
pending work—only when they expose a named fault (stack exhaustion, incomplete
propagation, order dependence, starvation, resource conflicts) missed by small
fixtures. Accepting a collection alone creates no stress-test obligation.

Use the smallest bounded deterministic fixture reaching the dimension (generated
when clearer) and assert contract invariants—prerequisite ordering, concurrency
and conflict limits, order independence, one outcome per admitted item,
transitive failure propagation, cancellation policy, and state release—not a
copied trace or production algorithm. Do not multiply fixtures for one fault
and dimension, and keep correctness fixtures environment-stable; elapsed time,
throughput, memory, and operation growth need their own contract and metric
under [Test execution cost](test-execution-cost.md) rather than diagnostic
timeouts.

## Use an independent oracle

Derive expected results independently from the code under test; calling
production logic on both sides, importing the tested constant, or
reimplementing the algorithm mirrors defects, as can comparing unverified
artifacts. Reusable test-side verification plumbing stays independent when each
test passes independently derived expected values.

For snapshots, structural equality, and text matching, establish why a
supported consumer or commitment requires fixed representation or
synchronization; matching artifacts alone do not prove protection. A committed
generated artifact promised to match current generation needs equality
protection against missed regeneration plus separate generator-correctness
evidence; shared-defect blindness limits the claim without invalidating
synchronization protection.

When a justified parity or output-equivalence contract requires outputs to
agree except for bounded documented differences or volatile fields, do not
check only a fixed allowlist of shared fields, which misses unmatched new
fields. Validate expected exclusions where required so renamed or removed paths
do not stay silently unused, mask or remove only those justified paths, and
assert structural equality across remaining governed fields and covered
context; restrict subset-only checks to contracts coupling only named fields.

Use hand-derived outcomes, external contracts, invariants, or a simpler model
on the smallest fault-revealing fixture, observing contract-required effects
(retry attempts and outcome, not only configured count). Check a relevant
permitted variation and realistic violation when judging assertion strength—a
reasoning check, not a mandate to mutate every test. Exercise each reachable
short-circuit outcome in compound guards, pair negative assertions with
positive controls, and for persisted-shape migrations assert both replacement
behavior and absence of consumed legacy fields.

## Test at the owning seam

One test diagnoses one behavior: group assertions jointly defining one contract
(such as rejection plus absence of a write) and split unrelated contracts with
different failure owners.

Large or growing setup across tests is often a design signal; before hiding it
in a helper, check whether a narrower interface or different owning layer makes
the behavior directly testable. Co-located test groups around independent
responsibilities can likewise signal a missing production seam—an investigation
prompt, not an automatic split rule.

Place doubles at slow, nondeterministic, or external seams while keeping
reviewed behavior real; a double above a depended-on side effect removes its
subject. Reject unexpected inputs in doubles and model relevant response shapes
and failure branches. When mock setup exceeds or is more volatile than isolated
behavior, use a real collaborator at the next stable seam and drop mocks
lacking a seam, cost, or nondeterminism reason. Apply
[Trustworthy test execution](trustworthy-test-execution.md) when fixture
ownership, ambient state, time, ordering, or cleanup affects the result.

### Stay within external dependencies' public contracts

When tests cross an external dependency (UI library, ORM, router, SDK) to
verify application behavior, interact and assert only through documented caller
or user contracts. Avoid private markup, styling hooks/CSS classes, internal
listener nodes, generated query aliases, or undocumented internal state that
can change across compatible updates; assert application outcomes, wired
inputs, and documented contract effects instead.

For example, drive a UI control via its documented interface or accessible
semantics and assert application state, wired inputs, and standard contract
state rather than internal wrapper or visual-state classes, and assert an
ORM-backed repository's documented outputs or persisted state rather than
internal query aliases.

## Maintain tests as first-class code

Automated test code is first-class maintained code governed by the same naming,
decomposition, anti-duplication, semantic-owner organization, and
iterative-refactoring standards as production code. Relax only non-critical
runtime or memory micro-optimization for readability when isolation, execution
trust, behavioral protection, and suite resource limits hold.

Keep each test's situation, action, and expected consequence clear: separate
setup, action, and checking visually without rigid labelled blocks, name
helpers after meaningful test operations, and prefer named expectations over
opaque composite strings.

Naive production DRY breaks tests when applied mechanically. Respect four
test-specific boundaries:

1. **Independent oracles vs. verification plumbing.** Never extract or call
   production logic to compute expected results
   ([Use an independent oracle](#use-an-independent-oracle)). Local assertion
   or verification plumbing helpers (checking repeated error envelopes,
   invariant shapes, or protocol mechanics) are safe only when each test passes
   independently derived expected values.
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
   ([Test at the owning seam](#test-at-the-owning-seam)) before wrapping it in
   a builder. A local wiring builder factors valid defaults around a sound seam
   (one unit's direct collaborators); it must not conceal an over-coupled
   interface forcing unrelated subsystems into tests.
4. **Semantic-owner suites, single-behavior cases, and uniform parameterized
   tables.** Organize and split test suites by independently changing semantic
   owners under active-project test layout conventions—never PR-, ticket-, or
   change-event-themed mega-files. Keep a single-file home for a genuinely
   shared cross-cutting mechanism (e.g., shared error mapping or telemetry) or
   a representative end-to-end composed seam whose contract changes together;
   split when subsystems, collaborators, and setup diverge. Split
   multi-behavior cases instead of appending unrelated assertions. Limit
   parameterized tables to uniform, non-redundant matrices where each row tests
   a distinct equivalence class, boundary, or fault branch—no redundant rows or
   conditional flags hiding divergent setup.

Trigger extraction, parameterization, and splitting from qualitative repetition
and clarity signals—duplicated baselines obscuring the fault delta, divergent
collaborator setup in one file, or one case diagnosing independent failures—not
universal line-count caps or mechanical occurrence-count thresholds. Refactor
helpers, fixtures, and suite layout iteratively as coverage grows while
preserving independent oracles, fault sensitivity, and per-case isolation.

## Remove spent migration scaffolding

Migration comparison tests, fixtures, and test-only adapters verify a cutover
without earning permanent residence. Retire fixtures and adapters reconstructing
obsolete entry paths solely for old-vs-new comparison once no supported contract
needs them, preserving protection for current contracts, supported older
clients, persisted formats, and unresolved obligations.

Temporary tests proving old behavior is gone catch incomplete migrations without
belonging permanently. Remove them when retained new-contract tests strictly
imply old behavior is absent and no live input, compatibility path, shared
default, or security boundary can restore it; keep them while reintroduction
remains a standing risk.

## Prove the test has teeth

Mutation analysis asks whether coverage fails when a plausible defect—wrong
argument or constant, wrong branch, omitted state change or side effect, empty
return, or missing boundary check—is introduced.

A safe, reversible temporary mutation beats mental analysis when unsure, though
copied logic, identical branches and observables, declaration restatement, or
absent contracts establish redundancy directly. When retained coverage is
claimed to catch the same fault, a realistic mutation proves it; a surviving
mutation exposes unprotected behavior or a toothless assertion.

## Source for early feedback and test readability

Robert C. Martin, “Unit Tests,” chapter 9 in _Clean Code: A Handbook of Agile Software Craftsmanship_, ISBN 978-0-13-235088-4. Chinese edition: _代码整洁之道_, translated by 韩磊, 人民邮电出版社, 2010, ISBN 978-7-115-21687-8.

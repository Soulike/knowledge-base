# Test effectiveness

## Scope

This document defines how owed automated tests detect realistic faults:
scenarios and scale, independent oracles, owning seams and doubles, external
contracts, and mutation-based verification. Coverage decisions belong to
[Test coverage obligations](test-coverage-obligations.md).

## When to update

Update this document when evidence from real defects, module decomposition,
test-double failures, or mutation analysis changes criteria for fault-revealing
scenarios, scale dimensions, independent oracles, owning seams,
external-dependency test boundaries, or proving assertion strength.

## Select fault-revealing scenarios

Name the live contract and realistic defect, then vary only independently
meaningful state: authority, derived store, persistence record, immutable
artifact, cache, dependency, or async step. Uniformly healthy fixtures can miss
the fault.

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

For orchestration forwarding collaborator results, a call assertion does not
prove the value reached the downstream decision. Pick fixtures where omission,
substitution, or swapped results change that decision and assert the semantic
outcome; split scenarios only when one fixture cannot distinguish the values.
Call assertions are supplemental unless interaction is the contract. For
example, an alert suppressed only by archived rules but not current rules
distinguishes correct forwarding from omission or substitution; identical
decisions cannot.

Input-shape validation or rejection on one entry path does not prove that
freshness, identity, or precondition checks run elsewhere. Exercise each
independently implemented admission or execution path that can omit a required
check, asserting that stale or mismatched input changes the semantic outcome at
the owner rather than merely being accepted or forwarded.

Cover combinations at the narrowest owning seam; add a representative composed
check when wiring can drop or substitute values. Avoid generic "unavailable"
fixtures that hide a forbidden fallback or cache: exercise reachable partial
failure and assert both the required outcome and that fallback did not run;
include a reachable contradiction when derived data must not act as another
authority.

### Treat scale and input shape as fault dimensions

When a contract admits varying size or shape, model dimensions that expose a
named fault missed by small fixtures: depth, fan-out, ordering, contention,
early/late failure, cancellation position, or mixed work states. Accepting a
collection alone creates no stress-test obligation.

Use the smallest bounded deterministic fixture and assert contract invariants,
not a copied trace or algorithm. Do not multiply fixtures for one fault and
dimension. Elapsed time, throughput, memory, and operation growth need their
own contract and metric under [Test execution cost](test-execution-cost.md),
not diagnostic timeouts.

## Use an independent oracle

Derive expected results independently: calling production logic on both sides,
importing the tested constant, reimplementing the algorithm, or comparing
unverified artifacts mirrors defects. Do not mirror a volatile upstream
snapshot in both production and tests; anchor it to the authoritative schema,
manifest, or external contract. Reusable verification plumbing stays
independent when each test passes independently derived expected values.

For snapshots, equality, and text matching, establish why a supported consumer
or commitment requires fixed representation. A promised generated artifact
needs equality protection against missed regeneration plus separate
generator-correctness evidence; synchronization does not prove correctness.

For justified output parity, validate documented exclusions, mask only those
paths, and assert equality across all remaining governed fields and context.
A fixed allowlist misses new fields; subset checks belong only to contracts
coupling named fields.

Use hand-derived outcomes, external contracts, invariants, or a simpler model
on the smallest fault-revealing fixture, observing contract-required effects
(retry attempts and outcome, not only configured count). Check a relevant
permitted variation and realistic violation when judging assertion strength—a
reasoning check, not a mandate to mutate every test. Exercise each reachable
short-circuit outcome in compound guards, pair negative assertions with
positive controls, and for persisted-shape migrations assert both replacement
behavior and absence of consumed legacy fields.

## Test at the owning seam

Single-behavior cases are a readability guideline, not a rigid law. Group
closely related assertions of one contract (such as rejection plus absence of a
write), and split unrelated contracts with different failure owners when it
helps diagnosis. Compact cases or direct tests at a narrower leaf boundary are
preferable to dozens of boilerplate-heavy outer orchestration cases. Assert
observable outcomes and contract invariants, not private layouts, exact call
sequences, or fixed host paths and ports.

Growing setup can signal a missing production seam or mixed responsibilities.
Check whether a narrower interface or owning layer makes behavior directly
testable before extracting a helper. Heavy custom mocking or HTTP-routing
frameworks built to force leaf edge cases through an outer orchestrator are a
design/seam bloat defect, not desirable deduplication. Prefer testing leaf
logic directly or minimal local fakes; keep a representative composed test for
real wiring risk.

Place doubles at slow, nondeterministic, or external seams while keeping
reviewed behavior real; a double above a depended-on side effect removes its
subject. Reject unexpected inputs and model relevant responses and failures.
When mock setup exceeds isolated behavior, use a real collaborator at the next
stable seam or the narrower leaf. Apply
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

## Prove the test has teeth

Mutation analysis asks whether coverage fails when a plausible defect—wrong
argument or constant, wrong branch, omitted state change or side effect, empty
return, or missing boundary check—is introduced.

A safe, reversible temporary mutation beats mental analysis when unsure, though
copied logic, identical branches and observables, declaration restatement, or
absent contracts establish redundancy directly. When retained coverage is
claimed to catch the same fault, a realistic mutation proves it; a surviving
mutation exposes unprotected behavior or a toothless assertion.

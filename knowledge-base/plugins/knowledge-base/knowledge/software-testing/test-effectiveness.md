# Test effectiveness

## Scope

This document defines framework-independent principles for designing automated
tests that reliably detect realistic faults once automated protection is
owed—covering fault-revealing scenarios and scale dimensions, independent
oracles, owning seams and test doubles, external-dependency public contracts,
and mutation-based verification of assertion strength. It governs how an owed
test exposes defects without rejecting permitted changes rather than deciding
whether coverage is owed, locally owned, or ready to retire.

## When to update

Update this document when evidence from real defects, module decomposition,
test-double failures, or mutation analysis changes criteria for fault-revealing
scenarios, scale dimensions, independent oracles, owning seams,
external-dependency test boundaries, or proving assertion strength.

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

For example, suppose an alert router forwards both a current-rules lookup and
an archived-rules lookup to a classifier that suppresses an alert when an
archived rule matches, applies a matching current rule, and rejects unmatched
alerts as unclassified. In a fixture where current rules do not match the alert
while archived rules mark it suppressed, forwarding the archived lookup
suppresses the alert, whereas omitting that argument or substituting the
current lookup rejects it as unclassified; fixtures where both lookups yield
the same decision cannot prove forwarding.

Input-shape validation or rejection on one entry path does not prove that
freshness, identity, or precondition checks run elsewhere. Exercise each
independently implemented admission or execution path that can omit a required
check, asserting that stale or mismatched input changes the semantic outcome at
the owner rather than merely being accepted or forwarded.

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
artifacts. Avoid mirrored hardcoding where both production code and tests
independently copy the same volatile upstream snapshot—such as a path table,
step sequence, or external field list—because local production edits still fail
the test while an upstream rename or addition leaves both green and out of sync;
anchor those tests to the authoritative schema, manifest, or external contract
instead. Reusable test-side verification plumbing stays independent when each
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
different failure owners. Assert observable outcomes and contract invariants
rather than private filesystem layouts, exact internal call or step sequences,
or fixed host paths and ports so permitted refactors do not shatter the suite.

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

## Prove the test has teeth

Mutation analysis asks whether coverage fails when a plausible defect—wrong
argument or constant, wrong branch, omitted state change or side effect, empty
return, or missing boundary check—is introduced.

A safe, reversible temporary mutation beats mental analysis when unsure, though
copied logic, identical branches and observables, declaration restatement, or
absent contracts establish redundancy directly. When retained coverage is
claimed to catch the same fault, a realistic mutation proves it; a surviving
mutation exposes unprotected behavior or a toothless assertion.

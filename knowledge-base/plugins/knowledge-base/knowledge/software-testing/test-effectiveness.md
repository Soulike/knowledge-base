# Test effectiveness

## Scope

This document defines how owed automated tests detect realistic faults:
scenarios and scale, independent oracles, owning seams and doubles, external
contracts, and mutation verification.

## When to update

Update when defects, decomposition, test-double failures, or mutation analysis
change criteria for fault scenarios, scale dimensions, independent oracles,
owning seams, external-dependency boundaries, or assertion strength.

## Select fault-revealing scenarios

Vary only independently meaningful state (authority, derived store, persistence,
artifact, cache, dependency, async step) that alters an owned decision,
capability, failure, or side effect. Target reachable degraded, partial, stale,
absent, or contradictory states over uniformly healthy fixtures, Cartesian
products, or impossible states.

- **Fallbacks, contradictions, and positive controls:** Explicitly specify
  whether fallbacks, caches, or derived values are permitted or forbidden. Avoid
  generic "unavailable" fixtures that mask forbidden fallbacks: exercise
  reachable partial failure (assert required outcome + fallback did not run) and
  reachable contradictions when derived data is not authority. Pair negative
  assertions (absence of secondary authority, fallback, mutation, or side
  effect) with a positive control proving the fixture can exercise the
  capability.
- **Orchestration forwarding:** Call assertions do not prove collaborator values
  reached downstream decisions. Pick fixtures where omission, substitution, or
  swapped results alter the semantic outcome (e.g., an alert suppressed only by
  archived rules, not current rules), splitting only when one fixture cannot
  distinguish them; call assertions are supplemental unless interaction is the
  contract.
- **Multiple admission paths:** Validation on one entry path does not prove
  freshness, identity, or precondition checks run elsewhere—exercise each
  independently implemented admission/execution path and assert stale or
  mismatched input alters the semantic outcome at the owner.
- **Seam placement:** Cover combinations at the narrowest owning seam; add a
  representative composed check when wiring can drop or substitute values.

### Treat scale and input shape as fault dimensions

Accepting a collection creates no stress-test obligation. Model size/shape only
for named faults missed by small fixtures (depth, fan-out, ordering, contention,
early/late failure, cancellation position, mixed states), using the smallest
bounded deterministic fixture asserting contract invariants (no copied traces or
algorithms, no duplicate fixtures per fault/dimension). Elapsed time,
throughput, memory, and operation growth need their own contract and metric
under [Test execution cost](test-execution-cost.md), not diagnostic timeouts.

## Use an independent oracle

Derive expectations independently (hand-derived outcomes, external contracts,
invariants, or a simpler model on the smallest fault-revealing fixture). Calling
production logic on both sides, importing tested constants, reimplementing the
algorithm, or comparing unverified artifacts mirrors defects; shared
verification helpers stay independent when each test supplies independent
expectations.

- **Snapshots and output parity:** Require a supported consumer commitment for
  fixed representation. Promised generated artifacts need equality checks
  against missed regeneration **plus** separate generator-correctness proof
  (synchronization does not prove correctness). For justified output parity, validate documented
  exclusions, mask only those paths, and assert equality across all remaining
  governed fields and context—a fixed allowlist misses new fields (reserve
  subset checks for named-field contracts).
- **Observable effects and guard strength:** Assert contract-required effects
  (actual retry attempts and outcome, not configured count), every reachable
  short-circuit in compound guards, and persisted-shape migrations (replacement
  behavior + absence of consumed legacy fields). Mentally test assertion
  strength against one permitted variation and one realistic violation.

## Test at the owning seam

Single-behavior cases are a readability heuristic, not law: group closely
related assertions of one contract (e.g., rejection + no write) and split
distinct failure owners when helpful. Prefer compact contract cases or direct
leaf tests asserting observable outcomes and invariants over boilerplate-heavy
outer orchestration suites, private layouts, exact call sequences, or fixed host
paths/ports.

- **Seam health vs. harness bloat:** Growing setup signals a missing production
  seam or mixed responsibilities—check for a narrower interface before
  extracting helpers. Heavy custom mocking or HTTP-routing harnesses driving
  leaf edge cases through an outer orchestrator are seam bloat; test leaf logic
  directly or use minimal local fakes, keeping a representative composed test
  for real wiring risk.
- **Test doubles:** Place doubles at slow, nondeterministic, or external seams
  while keeping reviewed behavior real (doubling above a depended-on side effect
  removes the subject). Reject unexpected inputs and model realistic responses
  and failures; when mock setup outweighs isolated behavior, use a real
  collaborator at the next stable seam or narrower leaf.

### Stay within external dependencies' public contracts

Across external dependencies (UI libraries, ORMs, routers, SDKs), drive and
assert only documented caller or user contracts (e.g., accessible semantics,
wired inputs, persisted/contract state)—never private markup, wrapper/visual CSS
classes, internal listener nodes, generated ORM query aliases, or undocumented
internals that break across compatible updates.

## Prove the test has teeth

Mutation analysis tests whether plausible defects (wrong argument, constant, or
branch; omitted state change or side effect; empty return; missing boundary)
turn the suite red. Use a safe, reversible temporary mutation when mental
analysis is uncertain or claiming retained coverage catches the same fault—a
surviving mutation exposes unprotected behavior or a toothless assertion. Copied
logic, identical branches/observables, declaration restatement, or absent
contracts establish redundancy directly.

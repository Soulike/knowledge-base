# Test coverage obligations

## Scope

This document defines when automated protection is owed, locally owned,
redundant, or ready to retire across local execution, static/external checks,
and ownership shifts.

## When to update

Update when real defects, suite audits, or ownership shifts change coverage
justification, supported inputs, marginal protection, or retirement boundaries.

## Protect behavior, not inventory

Coverage is owed only when a realistic production change violates a live
contract, no existing test or static gate rejects it, and the test catches the
defect while tolerating permitted changes (including compatible dependency
updates). Test count, line coverage, and proximity are discovery aids, not
proof.

- **Missing requirement evidence:** Unclear ownership is a question to resolve,
  never license to drop an existing commitment.
- **Refactors vs. behavior changes:** Observable behavior changes owe
  protection; behavior-preserving refactors need no ceremonial tests—existing
  tests verify equivalence during the change, then trigger reassessment on
  ownership shifts
  ([Reassess tests after ownership shifts](#reassess-tests-after-ownership-shifts)).
- **Static-gate boundary:** Compilers prove checked code only; type annotations
  on network, DB, file, or deserialized data are not runtime validation, so
  parsing, normalization, compatibility, and rejection at unchecked seams still
  owe tests.
- **Design signal and transition checks:** Uncontrollable inputs or unobservable
  effects at the owning seam signal a design issue. Transition checks stay
  temporary unless they acquire a live obligation
  ([Keep change-verification tests temporary](#keep-change-verification-tests-temporary)).

## Establish the owned behavior

Test locally owned, runnable, observable behavior through its owning interface.
Locally interpreted config is local; declarations consumed only by unavailable
external systems lack a local seam—test local interpretation, transformation,
validation, assembly, or transport, and use platform schema/syntax validation or
proportionate real integration for external semantics. Execute local scripts,
CLI tools, and hooks and assert outputs, exit status, or side effects; assert
source form only when form is the contract (e.g., an unavailable external
parser), via a structural parser when structure matters.

### Separate local emission logic from static external-consumer text

Emitters own assembly and transport (placement, delimiters, encoding, escaping,
conditional selection, filtering, merging, overrides)—cover that contract once
without importing a static constant as its own oracle or asserting every
sentence. Editing an unconditionally emitted static payload adds no local
behavior (substring checks echo the constant); use transport coverage plus
schema/syntax validation and proportionate external-runtime checks.
Conditionally selected, computed, or enforced content still earns semantic
tests across inputs.

### Bound coverage to supported contracts and inputs

Apply the
[two-tier module-boundary doctrine](../code-foundation/module-responsibility-and-interfaces.md#make-each-module-self-contained-across-its-interface):
public/reusable interfaces and cross-trust or privileged effect owners owe
exhaustive coverage across all admitted inputs and states (current callers
cannot narrow the contract; consumer tests prove integration, not the reusable
contract). Closed-application internals use proportionate fault-driven
coverage—no revalidating entry-validated or controlled inputs at every seam, and
`export` alone does not promote an internal unit.

Input admission gate:

1. **Blocked values:** Inputs prevented on every supported path by an enforced
   static gate, opaque constructor, schema, or non-bypassable runtime boundary
   do not become supported via casts, private mutation, or impossible fixtures.
2. **Representable invariant violations:** Owe rejection coverage (failure plus
   absence of prevented callbacks, persistence, or side effects) only when a
   real supported producer/path can deliver them and the module owns
   interpretation or side-effect admission.
3. **Admitted-but-unused reusable inputs:** Remain governed by the reusable
   contract; judge by distinct faults and competing protection, not callers.

When producer, supported path, invariant, or effect owner is unestablished,
apply
[Defensive scope and boundary ownership](../software-design/defensive-scope-and-boundary-ownership.md).

## Find marginal protection

Low-value coverage traps:

- **Declaration or static-gate restatement:** Repeating accept/reject shapes
  readable from declarations, or runtime checks duplicating compiler, linter, or
  schema gates (prefer adding a static gate for broadly expressible properties;
  keep tests for non-obvious refinements, transforms, security boundaries, and
  unchecked seams).
- **Static-payload echoes:** Substring/regex checks on unconditionally emitted
  static payloads with covered transport
  ([Separate local emission logic from static external-consumer text](#separate-local-emission-logic-from-static-external-consumer-text)).
- **Upstream retesting:** Exercising framework/library mechanics without local
  transforms, arguments, side effects, failure propagation, or wiring.
- **Branch/layer mirroring:** Extra inputs on an already-covered branch with no
  new boundary, failure mode, or state dimension; reasserting one layer's result
  across layers; or translating a retired higher-layer assertion 1:1 into a
  narrower test hitting an already-covered handler or tested downstream owner
  with no new local branch, transform/error mapping, state/scale dimension, or
  unverified wiring.

Redundancy tracks independent faults and ownership, not wording. Downshifting
keeps only local behavior, distinct states, or unverified wiring.

## Reassess tests after ownership shifts

Keep tests during behavior-preserving changes for equivalence; afterward reassess
when implementation or validation shifts to a runtime, framework, library,
static/schema gate, or tested owner, or paths collapse. Verify the new owner
enforces the contract across supported paths, coercion rules, options, and
versions; retire duplicate upstream/schema/other-layer retests while keeping
focused checks for wiring, registration, forwarding, local transforms/error
mapping, undelegated guards, and configured upstream behavior.

## Retire tests bound solely to deleted code

Isolated tests for deleted or retired internal code never justify keeping dead
production paths alive; retire them with the removed code once reachability
confirms no live consumer or compatibility obligation remains, keeping direct
seam protection for every surviving contract (including standalone unit tests on
extracted reusable modules).

## Keep change-verification tests temporary

Permanent suites protect current live contracts, not prior-state departure.
Remove transition-only assertions, old-vs-new checks, fixtures, and adapters
once no live obligation or reintroduction path remains; retain a prior-state
check only for supported older clients, live persisted/wire formats, unresolved
compatibility or staged cutover, an upstream default, or a security boundary
that can reintroduce it, expressing exclusivity or completeness through the
current contract.

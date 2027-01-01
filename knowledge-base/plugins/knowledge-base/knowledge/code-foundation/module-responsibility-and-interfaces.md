# Module responsibility and interfaces

## Scope

This document defines semantic module ownership, interface and seam design,
cohesion, two-tier boundary self-containment, caller-leverage depth, and safe
symbol retirement without imposing deployment-unreachable threats or arbitrary
size rules.

## When to update

Update this document when module decompositions, interface failures, boundary
changes, cohesion reviews, or component replacements change how ownership,
interface exposure, trust tiers, change locality, or caller leverage guide
design.

## Organize a module around owned meaning

Apply Parnas **information hiding**: group behavior governed by one semantic
decision and one authority to change, placing new logic in the module whose
contract owns the decision and whose consumers depend on it—never by shared
feature label, domain noun, file, data type, or whichever module is open for
editing. Split or relocate behavior when an independent product rule, trust
decision, migration policy, presentation choice, compatibility commitment, or
external contract can evolve separately; correctness fixes, performance work,
and platform adaptations do not themselves change responsibility.

Treat a module's **interface** as everything callers rely on—operations,
values, invariants, ordering, failures, side effects, and material performance
constraints—not signatures alone. A module may expose multiple purpose-specific
interfaces; an **adapter** isolating a real source of change at a seam is
justified even with a single production implementation, with no required
physical shape or minimum adapter depth.

## Diagnose cohesion before splitting

Cohesion measures how tightly operations and state support one contract:
methods need not touch every field (disjoint fields can reflect valid lifecycle
phases), while a small class can still mix calculation, presentation, and
destination policy. Shared fields require an object-lifetime reason—keep
per-call values local or pass a cohesive value group unless the module owns
that state across its lifetime. Judge splits by caller concepts and
coordination removed versus introduced, not class or method counts.

## Choose what an interface exposes

Distinguish behavior-owning objects (operations preserving invariants without
leaking representation) from data records (agreed shapes for inspection,
transfer, or transformation) by contract, not syntax. Private fields with raw
getters and sequenced setters still leak representation: expose an operation
when multiple values share an invariant, expose an accessor (including computed
values) when that fact is promised, and preserve promised synchronization on
state transitions.

For extensibility, weigh the **Expression Problem** tradeoff (adding value
variants vs. adding operations over existing variants) against actual change
axes and affected callers; pattern names prove neither cheap extension nor
defect.

### Keep internal navigation out of callers' responsibilities

Apply the **Law of Demeter** by counting dependencies on hidden collaborator
topology, not literal dots: splitting a chain into variables preserves the
coupling, whereas intentionally exposed data records and documented fluent APIs
do not inherently leak internals. Inspect hybrid data-plus-behavior types
whenever direct data access can bypass invariants the behavior claims to own.

### Make each module self-contained across its interface

Choose the boundary tier by publication, reuse, and actual trust boundaries—
never by whether a symbol is `export`ed:

- **Strict self-contained boundaries:** published or cross-package reusable
  interfaces, direct trust entries handling external, untrusted, or
  lower-privilege inputs (network, users, third-party APIs, shared/multi-user
  filesystems), and privileged effect-owning sinks. Must be sound for every
  admitted input and state—never rely on current callers, outer controls,
  caller pre-validation (sinks own their checks even when an earlier caller
  validates for user feedback), downstream fallbacks, hidden ordering rules, or
  unwritten input taboos.
- **Application-internal modules (closed deployment and trust boundary):**
  internal units of a single closed application (including `export`ed
  composition or test seams) may rely on validation at the real entry boundary
  or controlled operator configuration only when deployment excludes untrusted
  local competing actors (e.g., a single-user private container). Validate once
  at the real entry or sink boundary; omit duplicate internal checks and
  deployment-unreachable local-attacker hardening. **Hard gate:** promoting an
  internal unit to a public, reusable, or external-facing boundary immediately
  requires full strict self-contained checks.

At both tiers, make material prerequisites and invariants explicit, and exclude
an invalid state only via a non-bypassable guarantee: (1) the interface/type
system cannot admit it (e.g., an opaque type constructed only by an owning
parser), (2) module-internal encapsulation gates every path through its own
validating entrypoint, (3) an invoked runtime/dependency enforces it before
unsafe interpretation or effect and surfaces a failure translated cleanly, or
(4) for application-internal modules only, the real entry boundary enforces it
while retaining local checks for owned effects and any bypassing path.

## Design for local change, testability, and replacement

Assign clear owners to state, derived values, and side effects; co-location in
one file does not create locality when callers rely on hidden state or update
order. A test forced to coordinate unrelated global state or reach through
callers into private internals signals a seam defect; testability does not
require exporting private helpers.

Use **dependency inversion** to isolate an established source of change or
unpredictable input (verifying real adapters separately), not to wrap every
method in an interface. Check replaceability by tracing a plausible rewrite
against callers, persisted data, observable failures, and material performance
constraints. Clean seams never excuse known correctness, data, performance, or
platform-contract defects; accept rough edges only as verified, bounded
tradeoffs.

## Measure depth by caller leverage

Design **deep modules** where depth measures caller capability gained relative
to interface burden (concepts, coordination, policy, and failure handling
hidden from callers), not implementation-to-interface line ratio. Extra states,
configuration, exports, or policy callers must learn without new capability
create **fake depth**.

Audit splits across modules, types, exports, wiring, and call sites together
using the deletion test: if deleting the module scatters required knowledge and
coordination across callers, it holds useful complexity; if no caller loses a
capability, it is pass-through or speculative—except thin adapters isolating an
external contract, translating representations/failures, or shielding deeper
domain modules from technology volatility.

## Retire obsolete symbols and paths safely

Migrate all in-scope callers and delete superseded symbols, modules, and
branches cleanly, leaving zero unrequested shims, pass-through re-exports, or
live fallback wrappers. Verify reachability across both (1) static graphs
(compiler/typechecker, LSP references, unused-symbol tools) and (2) repository
text (dynamic lookups, reflection, string keys, config, scripts, templates,
docs).

Confirm contract equivalence across reachable paths and test-coverage blind
spots—a green test suite alone never proves deletion safe. **Hard gate:** when
a public contract, exported package surface, dynamic reference, or documented
compatibility indicates a plausible external or runtime consumer outside local
verification, preserve the uncertain path and report the obligation.

# Module responsibility and interfaces

## Scope

This document defines semantic module ownership, interface and seam design,
cohesion, caller leverage, and safe symbol retirement. It distinguishes
strictly self-contained boundaries from application-internal composition so
modules stay understandable, testable, and replaceable without imposing
unreachable threats or prescribing a module size.

## When to update

Update this document when real module decompositions, interface failures,
boundary changes, cohesion reviews, or component replacements change how
ownership, interface exposure, trust, change locality, or caller leverage
should guide design.

## Organize a module around owned meaning

A module owns a semantic decision its callers can rely on. Group behavior
whose correctness is governed by the same meaning and whose changes belong to
the same authority. A feature name, domain noun, file, or data type can
suggest related code but does not establish one responsibility. Split or move
behavior when an independent product rule, trust decision, migration policy,
presentation choice, compatibility commitment, or external contract can change
without changing the module's meaning.

Put behavior with the module whose contract states the decision and whose
consumers depend on it, not whichever module already handles a related noun or
is being edited. A module can receive correctness fixes, performance work, or
platform adaptations without changing responsibility.

## Distinguish the module, interface, seam, and adapter

- A **module** presents an interface and hides an implementation; it can be a
  function, class, package, process, or subsystem.
- An **interface** is what callers must know: operations, values, invariants,
  ordering, failures, side effects, and material performance constraints.
- An **implementation** is the behavior hidden behind an interface.
- A **seam** is an interaction point where one side can vary, be substituted,
  or be isolated without understanding the other side's implementation.
- An **adapter** translates between an interface and an external technology or
  contract at a seam. A single production implementation can still justify it
  when it isolates a real source of change.

A module can expose several purpose-specific interfaces; no physical shape or
minimum adapter depth follows from these definitions.

## Diagnose cohesion before splitting

Cohesion is the extent to which operations and state support one meaning.
Inspect which methods need which fields and why. Operations can maintain one
valid state without each method touching every field; disjoint fields can also
represent legitimate phases of one operation. Trace rules and reasons to change
before splitting. A small class can mix calculation, presentation, and
destination policy; a larger class can remain coherent when its operations serve
one contract.

Shared fields need a lifetime reason: keep per-call values local or pass a
coherent value group unless the object owns the state across that lifetime.
Moving values to fields merely to shorten parameter lists introduces hidden
initialization order and interference. Assess a split by the caller concepts
and coordination it removes and introduces, not class or method counts.

## Choose what an interface exposes

A behavior-owning object offers operations that let callers use its meaning
without coordinating its representation. A data record exposes an agreed shape
for inspection, transfer, or transformation; choose by contract, not syntax.
Private fields and getters do not hide representation if callers must know
which values to read and which setters to sequence. Offer an operation when
several values must satisfy one invariant; an accessor is appropriate when its
fact is promised, including a computed value. State transitions still need an
implementation that preserves synchronization where promised.

An inventory object can own reservations and report availability; a transfer
record can expose snapshot quantities without owning live inventory policy.
When evaluating extension, compare adding value kinds with adding operations
over existing kinds. Each arrangement can move coordination to a different
axis; choose from actual extension needs and inspect affected callers rather
than treating a pattern name as proof of either cheap extension or a defect.

### Keep internal navigation out of callers' responsibilities

If a caller traverses an object's collaborators to assemble a result, it can
become coupled to hidden topology. Ask which capability the caller needs and
which module owns the traversal. Count dependencies on hidden relationships,
not dots in an expression; splitting a call chain into variables does not
remove them. An intentionally exposed data record or documented fluent API
does not inherently expose hidden internals: judge the relationships the
contract promises. Inspect combined data and behavior when callers can bypass
the invariants the behavior claims to own.

### Make each module self-contained across its interface

Use publication/reuse and actual trust boundaries, not whether a symbol is
`export`ed, to choose the applicable standard:

- **Strict self-contained boundaries:** Published or cross-package reusable
  interfaces, direct trust entries handling external, untrusted, or
  lower-privilege inputs (network, users, third-party APIs, or shared/multi-user
  filesystems), and privileged effect-owning sinks. The boundary must stand
  soundly for every input and state it admits; never rely on current callers,
  outer controls, downstream fallbacks, or current callers happening to
  pre-validate inputs. New callers and downstream handling can change
  independently. A sink owns its checks even when an earlier caller validates
  for user feedback.
- **Application-internal modules inside one closed deployment and trust
  boundary:** Internal units of a single closed application, including
  `export`ed composition or test seams, may rely on inputs validated at the
  application's real entry boundary or supplied by controlled operator
  configuration. The deployment must exclude untrusted local competing actors;
  a single-user private container is one example. Validate once at the real
  entry or sink boundary; do not repeat checks internally or add hypothetical
  local-attacker hardening. An internal unit promoted to a public, reusable,
  or external-facing boundary must immediately acquire full self-contained
  checks for that new contract.

At either tier, state material prerequisites and invariants. At strict
boundaries, callers must be able to invoke supported operations without hidden
ordering rules, unwritten input taboos, or downstream safeguards needed to
avoid a local defect. An invalid state can be excluded only when a
non-bypassable boundary genuinely prevents it: the module's own interface or
type system cannot admit it (for example an opaque type constructed only by an
owning parser); module-internal encapsulation gates every path through its own
validating entrypoint; or an invoked runtime/dependency enforces the invariant
before unsafe interpretation or effect and surfaces a failure the module
translates cleanly. For application-internal modules, the real application
entry boundary can also establish that exclusion; retain local checks for
owned effects or a real path that bypasses it.

## Design for local change, testability, and replacement

Give state, derived values, and side effects clear owners; trace what crosses
each interface. Putting code in one file does not create locality if callers
depend on hidden state or update order. Exercise required behavior at the
owning seam with controllable inputs and dependencies. If tests coordinate
unrelated global state or reach through callers into private implementation,
inspect ownership and dependency direction. Testability does not require
making every helper public.

Dependency inversion can express a capability that a policy module needs while
concrete dependencies supply it. A rate calculation can depend on a provider
contract and exercise controlled rates; the real adapter needs separate
relevant verification. The seam earns its place by isolating an established
source of change or unpredictable input, not by putting an interface on every
method.

An implementation is replaceable when actual consumers can rely on the same
contract while it changes. Walk through a plausible rewrite and check callers,
persisted data, observable failures, and material performance constraints. Good
boundaries do not excuse incomprehensible code or known correctness, data,
performance, or platform-contract defects. Treat rough edges as bounded
tradeoffs only after checking their effects.

## Measure depth by caller leverage

A useful module gives callers meaningful capability while reducing concepts,
coordination, policy, and failure handling they carry. It hides complexity that
would otherwise repeat across callers. Depth is the relationship between caller
value and interface burden, not implementation lines divided by interface lines.
Extra states, configuration, exports, or policy that callers must also learn
without receiving a current capability create fake depth.

Assess extractions and splits across affected modules, types, exports, wiring,
and call sites together: shrinking one file does not reduce system complexity
if it moves equal or greater burden onto callers. Imagine deleting the module:
if required knowledge and coordination would spread across callers, it
concentrates useful complexity. If no caller loses a current capability, it may
be pass-through or speculative. A thin adapter can still earn its place by
isolating an external contract, translating failures or representations, or
keeping technology volatility out of a deeper domain module.

## Retire obsolete symbols and paths safely

Migrate all in-scope callers and delete superseded symbols, modules, or
branches cleanly rather than leaving unrequested shims, pass-through re-exports,
or live fallback wrappers. Establish reachability in two layers:

1. Use compiler/typechecker diagnostics, LSP references, or deterministic
   unused-symbol tools when available.
2. Search repository text for dynamic lookups, reflection, string keys,
   configuration, scripts, templates, and documentation outside static graphs.

Verify contract equivalence across reachable paths and test-coverage blind
spots; a green suite alone does not prove deletion is safe. If a public
contract, exported package surface, discovered dynamic reference, or documented
compatibility suggests a plausible external or runtime consumer outside local
verification, preserve the uncertain path and report the obligation rather than
deleting by guesswork.

## References

- Robert C. Martin, “Objects and Data Structures” and “Classes,” chapters 6
  and 10 in _Clean Code: A Handbook of Agile Software Craftsmanship_, ISBN
  978-0-13-235088-4.
- [Philip Wadler, “The Expression Problem”](https://homepages.inf.ed.ac.uk/wadler/papers/expression/expression.txt)
- [David L. Parnas, “On the Criteria To Be Used in Decomposing Systems into Modules”](https://doi.org/10.1145/361598.361623)
- [John Ousterhout, _A Philosophy of Software Design_](https://web.stanford.edu/~ouster/cgi-bin/book.php)
- [underreacted, “slop lasagna”](https://underreacted.leaflet.pub/3mdjygm2p5s2c)

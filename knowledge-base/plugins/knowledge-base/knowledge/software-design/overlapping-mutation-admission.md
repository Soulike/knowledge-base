# Overlapping mutation admission

## Scope

This document defines the admission, ownership, and stale-execution fencing
contract for a state-changing operation that can be invoked again before an
active invocation and its operation-owned finalization settle.

## When to update

Update this document when evidence from real overlapping-operation failures,
coordination mechanisms, cancellation behavior, or distributed state changes
the durable relationship among operation identity, admission, ownership,
finalization, stale execution, and externally visible effects.

## Model overlap at the operation boundary

Overlap occurs whenever a new invocation can start while an earlier one still
owns work affecting the same state—across threads, processes, transports, or
entry points (retries, reloads, reconnects, polling, startup, schedulers,
background/batch jobs, and other clients all bypass caller-local pending state).
A disabled UI control, one guarded route, or a status indicator improves UX for
one caller without establishing production safety. Either prove overlap is
unreachable or enforce admission at the production boundary.

## Establish identity, conflict, and ingress

Define three boundaries before choosing a coordination primitive:

- **Operation identity:** target, intent, and options making two invocations
  equivalent enough to share one completion (raw request equality is neither
  necessary nor sufficient when defaults, authorization context, or mutable
  preconditions change meaning).
- **Conflict domain:** resource set over which concurrent effects break the
  contract (may be narrower or wider than operation identity).
- **Ingress set:** every API, worker, scheduler, startup path, retry, batch
  path, and direct caller that can invoke the operation.

All ingresses for one conflict domain must converge on coordination or
conditional mutation at the same effect-owning boundary—placed per
[Module responsibility and interfaces](../code-foundation/module-responsibility-and-interfaces.md)—and
observe the same active ownership whenever admission depends on active work.

## Define an explicit admission matrix

Choose a typed caller-visible outcome for each meaningful incoming-vs.-active
pair rather than collapsing non-start outcomes into untyped errors. Outcomes
are independent design choices (not a preference order or closed set) and may
differ across equivalent requests, conflicting requests, and optional work:

- **Start:** no conflicting active ownership—claim ownership and run once.
- **Join (in-flight singleflight):** same operation identity—share the complete
  result without repeating the effect. Joiner detachment on its own
  timeout/cancellation is separate from cancelling the shared execution.
  **Trap:** join deduplicates only while active; post-completion retry safety
  still requires inherent idempotency, conditional mutation on expected state,
  or a durable idempotency key enforced across every covered effect boundary
  (persisting enough state when retries must reproduce the prior result).
- **Reject:** conflicting explicit work—return a typed busy/conflict outcome
  before starting conflicting effects.
- **Skip:** optional work hitting an occupied conflict domain—start no effect
  and keep skip distinct from operational failure and failure cooldown.
- **Queue:** ordered later execution—define ordering, capacity, deduplication,
  cancellation, and which mutable preconditions are reread at execution start.
- **Supersede:** newer work replaces active work—define cancellation or
  detachment, generation ownership, and stale-completion fencing.

## Make admission and ownership effective

Admission and ownership registration must form one **atomic coordination
boundary** _before_ any preflight check, async gap, or side effect relying on
exclusivity; otherwise two callers pass preflight before either is visible.
Match primitive scope to the ingress set: process-local locks suffice only when
one process owns every conflicting effect; cross-process or multi-host domains
require shared coordination or atomic conditional mutation (transaction, CAS,
unique constraint, generation precondition—never check-then-write).

Keep ownership active through the **last operation-owned effect** (publication,
persistence, reconciliation, cleanup), with explicit release on success, typed
failure, thrown error, cancellation, and timeout. **Trap:** caller timeout or
disconnect does not prove server-side work stopped; never release shared
ownership while an owned writer can still commit.

## Prevent stale executions from affecting newer work

**Coordination ownership and mutation authority are separate:** an owner token
prevents delayed cleanup from releasing someone else's lock, but does not stop
a delayed worker from mutating the resource after lease/ownership expiry. When
work can outlive ownership, carry a monotonic **fencing token**, generation,
resource version, or precondition to the mutation boundary (and covered
finalization effects) and reject stale owners there; time-based lease expiry
aids recovery without stopping in-flight work.

Bind each local generation to **one semantic precondition** and advance it only
when an event invalidates that assumption:

- Cache eviction, refresh requests, recomputation, or changes to independently
  owned cached data must not advance an authority generation unless they
  invalidate that same assumption; split invalidation or use separate
  generations when one reset spans independent domains.
- Advance the generation at the **confirmed authority-changing mutation
  boundary** _before_ operation-owned verification or reconciliation can
  overlap pre-mutation work.
- When an effect may have occurred without confirmation, a later local
  generation bump cannot close that uncertainty; enforce an atomic precondition
  or fence at the effect owner, or define explicit reconciliation.

## Keep observation separate from admission

Status endpoints, persisted operation records, pending flags, and polling aid
discovery and recovery, not admission, unless the effect owner uses them inside
an atomic admission primitive. Reading a status flag as a lock recreates
check-then-act.

## Review and test the selected contract

An admission review remains incomplete while any supported ingress or
operation-owned phase is unaccounted for, unless evidence proves a second
invocation cannot overlap it.

Test matrix cells with deterministic interleavings at the narrowest owning
seam (adding a composed test where separate ingresses must converge; use
[JavaScript Promise coordination](../javascript/promises.md) for JS/TS
barriers):

- **Active ownership:** hold the first call after ownership registration, invoke
  competing ingresses, assert admission outcomes and effect count, release, and
  cover error-release and finalization ownership.
- **Conditional mutation:** race competing writes against the same expected
  precondition and assert which commit.
- **Generation scope (both sides):** hold valid work across an unrelated cache
  reset to prove it stays valid; complete a real authority change before
  releasing pre-mutation work to prove stale publication is rejected; confirm
  the generation advances before post-mutation verification starts.

A forced interleaving proves the represented overlap, not arbitrary process
crashes or distributed partitions.

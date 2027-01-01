# Shared-state concurrency

## Scope

This document defines how overlapping executions preserve shared-state
invariants and make required progress through a coherent coordination protocol.

## When to update

Update this document when evidence from concurrent state transitions, resource
contention, or worker shutdown changes the relationship among state ownership,
atomicity, visibility, waiting, and progress guarantees.

## Define correctness before selecting a primitive

Establish what overlap the runtime and entry points actually permit—both OS
threads and async tasks interleaving at suspension (`await`) points—without
assuming arbitrary statement-level interleaving or that a framework container
makes shared state safe. State both the **safety invariant** (for example,
unique IDs or non-double-consumed stock) and a separate **progress argument**
(a permanently blocked system preserves safety). Measure throughput gains on
the target workload before trading simplicity for concurrency.

When independent calls can conflict, their
[admission contract](overlapping-mutation-admission.md#define-an-explicit-admission-matrix)
decides whether overlapping requests start new work, join active work, reject,
skip, queue, or supersede; enforce that chosen outcome at the scope where
conflicting effects occur. A process-local lock cannot protect state mutated by
other processes unless the backing resource supplies shared coordination or
conditional mutation.

## Coordinate contention structurally before reaching for retries

Treat contention over shared or persisted state as a coordination problem first;
never use retry, backoff, or sleep loops as a substitute for locking or
serialization. Retrying around an uncoordinated race provides no mutual
exclusion, atomicity, or ordering—it amplifies contention, risks livelock and
out-of-order writes, and hides only error-surfacing conflicts while leaving
silent lost updates behind.

Reserve bounded retries (with backoff and jitter where applicable) for
transient external faults or explicit protocol restarts whose invariant and
progress rules are proven: optimistic CAS restarts re-read and re-validate
current state before each conditional write, and
[resource-acquisition restarts](#make-resource-acquisition-support-progress)
release every partially held resource before waiting or retrying. When sound
coordination depends on an unresolved boundary (competing actors, conflict
policy, or storage fit), surface that tradeoff to the decision owner rather
than masking the race with retries.

## Reduce shared mutable state where the contract permits

Assign each mutable value one clear owner and enumerate every reader and writer;
`private` visibility restricts API surface, not concurrent calls racing through
that API. Task-local data avoids coordination only when no mutable aliases leak
to other tasks. Working copies and immutable snapshots isolate computation only
when deep enough to exclude shared mutable children, captured consistently, and
within the operation's staleness tolerance. Keep pure calculation independently
testable while concentrating invariant coordination at one owner—moving lock
calls to another class fails if callers still have to coordinate the invariant.

## Protect the complete state transition

Verify both **atomicity** and **memory visibility / happens-before ordering**
from the chosen primitive's contract. Single source expressions, atomic fields,
and thread-safe collections do not make compound sequences atomic (for example,
`if (!isEmpty()) remove()` or read-then-write counter increments still race;
use an atomic conditional operation or one lock covering the whole decision).

Every access that can violate the invariant must participate in a compatible
protocol on the same coordination unit: locking writers while readers observe
torn intermediate combinations breaks read invariants, and distinct locks on
separate synchronized methods do not exclude one another. Keep critical
sections small enough to avoid unrelated contention yet wide enough for the
entire invariant—never hoist a required check outside. Scrutinize slow I/O,
callbacks, or nested acquisitions inside a critical section (blockage or lock
cycles); if work moves outside, revalidate mutable assumptions before commit
under the owner's protocol.

## Bound demand on shared resources

Bound **executing work** and **accepted waiting work** separately: a fixed
worker pool does not bound an unbounded queue whose pending tasks still retain
memory, request payloads, or connections. Verify where each bound is enforced
and its saturation contract (backpressure/wait vs. non-admission rejection)
rather than inferring limits from a scheduler's name or one passing load test.

## Make resource acquisition support progress

Mutual exclusion prevents neither **deadlock**, **starvation**, nor
**livelock**. Trace what each participant waits on, what it holds while
waiting, and who can satisfy that wait:

- **Distinct wait conditions:** On a bounded producer–consumer queue, full and
  empty waits depend on different states; the protocol must make transitions
  visible and wake or complete the matching waiters. Never infer fairness or
  cancellation support from a lock or queue's name.
- **Worker-pool self-deadlock:** Include worker capacity in the wait graph.
  Tasks occupying all workers in a fixed pool while blocking on subtasks queued
  to that same pool cannot progress; adding a timeout only caps waiting without
  making work finish or proving timed-out work stopped.
- **Breaking Coffman deadlock conditions** (mutual exclusion, hold-and-wait, no
  forced reclamation, circular wait) while preserving correctness:
  - _Strict global acquisition order_ followed across every path including
    indirect calls and covering actual resources (adding pool capacity or
    checking availability before a separate acquire does not eliminate cycles).
  - _All-at-once acquisition_ that grants the required set without holding a
    partial set while waiting.
  - _Restart protocol_ that releases every resource acquired in the attempt
    before waiting or retrying, with bounded waits/retries and verified progress
    (breaking hold-and-wait still permits starvation, livelock, and contention
    amplification).
- **Restart and reclamation hazards:** Releasing resources does not undo prior
  external writes—confirm repetition safety or reconcile before restarting.
  Forced cancellation or reclamation requires resource-owner support; taking a
  resource back while its prior holder can still act converts a progress defect
  into a safety violation.

## Complete blocked participants during shutdown

Account for every blocked participant on both normal stop and failure paths:
decide whether accepted work drains or aborts, stop admission accordingly, and
provide a completion or wakeup path for every remaining wait (a consumer cannot
exit while blocked on a stopped producer; a coordinator cannot exit awaiting an
unnotified worker). Release shared resources only after using work reaches its
completion boundary—a stop request or expired timeout does not prove a worker
stopped.

## Exercise the relevant interleavings

Verify the sequential rule first, then force a deterministic,
production-permitted competing schedule that would break the invariant if
uncoordinated, asserting the preserved state invariant (exact final state,
consistent snapshot, no lost updates) at its owner; checking only that calls
returned without throwing lets silent corruption and symptom-masking retries
pass.

Place test barriers only where the competing actor can actually reach them—never
hold an exclusive lock across a barrier waiting for another actor to acquire
that lock (manufactured test deadlock). Use diagnostic timeouts on waits to
surface hangs. Bounded real-concurrency runs asserting state invariants can
complement deterministic schedules against runtime or storage races, whereas
sleeps or stress passes never replace them.

# Reliability and operations checklist

Evaluate how the proposed change behaves under partial failure, concurrency,
load, long-running execution, restarts, and staged rollouts so operational
faults stay bounded, diagnosable, and recoverable.

## What to inspect

- **Concurrency, ordering, and state-transition boundaries:** Trace shared or
  persisted state mutations, lock/lease/transaction scopes, duplicate or
  reordered delivery paths, and multi-step updates spanning processes, queues,
  or storage.
- **Failure recovery, retries, and cancellation paths:** Inspect timeout
  budgets, cancellation propagation, retry policies and error retryability
  classification, circuit-breaking or fallback paths, and consumer recovery
  paths for failure-prone, multi-state, or background operations.
- **Resource bounds, scaling drivers, and lifecycle cleanup:** Inspect queues,
  caches, buffers, worker concurrency, query or RPC fan-out, algorithmic and
  regular-expression complexity against realistic input cardinality, work on
  shared event loops, and resource release across error and abort paths.
- **Observability and degraded-state reporting:** Inspect error propagation,
  causal chains, correlation identifiers, phase/state attribution, telemetry
  label cardinality, and caller-visible status when work degrades or partially
  fails.
- **Rollout, mixed-version, and rollback transitions:** Inspect feature flags,
  runtime configuration changes, cache or queue payload formats, and background
  workers operating across staggered deployments and rollbacks.

## Defect signals

- Check-then-act (TOCTOU) windows, stale reads/writes, non-atomic multi-step
  updates, lost updates, deadlock/livelock lock ordering, or missing
  idempotency keys under retried, duplicate, or reordered delivery.
- Outbound calls, waits, or locks missing timeout budgets or cancellation
  propagation; unbounded retries lacking backoff/jitter; retryable vs.
  non-retryable branching driven by matching human-readable error message
  strings; or retry loops that amplify failures into retry storms.
- Failure-prone, multi-state, or background operations lacking a working
  consumer recovery path after partial failure or restart, or fallbacks that
  silently serve corrupted, stale, or misleading success outcomes.
- Superlinear loops, catastrophic regular-expression backtracking (ReDoS),
  N+1 queries or unbounded RPC fan-out, unbounded queues/caches/buffers or
  unbounded concurrency, blocking calls on shared event loops, or memory,
  timer, and file-descriptor leaks on error or abort paths.
- Silent failure swallowing, dropped causal errors, missing correlation or
  phase/state context, misleading success status after degraded execution, or
  parsed/raw error messages used as high-cardinality telemetry keys.
- Feature flags, config schemas, cache formats, or background workers that fail
  during mixed-version execution or leave non-reversible state on rollback.

## Severity calibration

- **`High` (blocking):** Verified concurrency, ordering, failure-recovery, or
  resource-bound defects causing data or state corruption, permanent stuck or
  deadlocked workflows, unrecoverable consumer outcomes, memory/handle/queue
  exhaustion crashes under realistic load, or irreversible rollout or rollback
  failures.
- **`Medium` (blocking):** Verified missing timeout budgets, cancellation
  propagation, or retry bounds; structured-retryability violations (matching
  human-readable error message strings); broken or incomplete recovery and
  fallback paths; reachable race conditions, lost updates, or idempotency gaps;
  confirmed resource leaks, shared-event-loop blocking, or realistic N+1,
  superlinear, or ReDoS scalability regressions; reversible mixed-version
  rollout faults; or diagnostic blind spots (swallowed errors, misleading
  degraded-state success, missing causal/correlation/state context, or
  unbounded-cardinality telemetry keys).
- **`Low` (optional):** Speculative micro-optimizations lacking a concrete
  operational growth driver, or optional observability enrichments where
  operational bounds, failure recovery, and diagnostic attribution are already
  sound.

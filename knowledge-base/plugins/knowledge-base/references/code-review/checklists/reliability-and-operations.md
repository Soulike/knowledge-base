# Reliability and operations checklist

Evaluate partial failure, concurrency, load, long-running execution, restarts,
and staged rollouts so operational faults stay bounded, diagnosable, and
recoverable.

## What to inspect

- Trace shared/persisted state mutations, lock/lease/transaction scopes,
  timeouts/cancellation/retries, consumer recovery for failure-prone,
  multi-state, or background operations, resource bounds against realistic
  input cardinality, error/abort cleanup, degraded-state telemetry, and
  staggered rollout/rollback transitions.

## Defect signals

- **Concurrency and ordering:** TOCTOU windows, stale reads/writes, non-atomic
  multi-step updates, lost updates, deadlock/livelock, or missing idempotency
  keys under retried, duplicate, or reordered delivery.
- **Recovery and retry hazards:** Missing timeout budgets or cancellation
  propagation; unbounded retries lacking backoff/jitter or causing retry
  storms; retryability decided by matching human-readable error strings;
  missing consumer recovery after partial failure or restart; or fallbacks
  silently returning stale, corrupted, or misleading success outcomes.
- **Scaling and resource leaks:** Superlinear loops, ReDoS, N+1 queries or
  unbounded RPC fan-out, unbounded queues/caches/buffers/concurrency, shared
  event-loop blocking, or memory/timer/FD leaks on error or abort paths.
- **Diagnostic and rollout faults:** Swallowed failures, dropped causal/
  correlation/phase context, misleading degraded success, raw/parsed error
  messages as high-cardinality telemetry keys, or feature flags, configs,
  cache/queue formats, and background workers failing during mixed-version
  rollouts or rollback.

## Severity calibration

- **`High` (blocking):** Verified concurrency, ordering, recovery, or
  resource-bound defects causing data/state corruption, permanent stuck or
  deadlocked workflows, unrecoverable consumer outcomes, realistic-load
  exhaustion crashes, or irreversible rollout/rollback failures.
- **`Medium` (blocking):** Verified missing timeout/cancellation/retry bounds,
  string-matched retryability, broken recovery/fallback paths, reachable races
  or idempotency gaps, resource leaks, event-loop blocking, realistic
  scalability/ReDoS regressions, reversible mixed-version faults, or diagnostic
  blind spots.
- **`Low` (optional):** Optional observability enrichments when operational
  bounds, recovery, and diagnostic attribution are already sound. Reject
  speculative micro-optimizations lacking a concrete operational growth driver
  as non-findings rather than grading them `Low`.

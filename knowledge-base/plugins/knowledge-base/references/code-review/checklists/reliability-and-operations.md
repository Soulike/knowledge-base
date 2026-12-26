# Reliability and operations checklist

Evaluate partial failure, concurrency, load, long-running execution, restarts,
and staged rollouts so operational faults stay bounded, diagnosable, and
recoverable.

## What to inspect

- For in-scope concurrent or asynchronous work using shared or persisted state, first
  check whether overlapping executions can contend and whether that contention
  is handled; whenever contention handling is present, scrutinize whether the
  chosen mechanism is actually sound and proportionate rather than assuming any
  guard or retry suffices.
- Trace shared/persisted state mutations, lock/lease/transaction scopes,
  timeouts/cancellation/retries, consumer recovery for failure-prone,
  multi-state, or background operations, resource bounds against realistic
  input cardinality, error/abort cleanup, degraded-state telemetry, and
  staggered rollout/rollback transitions.

## Defect signals

- **Concurrency and ordering:** Uncoordinated concurrent access to shared or
  persisted state, TOCTOU windows, stale reads/writes, non-atomic multi-step
  updates, lost updates, deadlock/livelock, coordination scope mismatch across
  competing actors, or missing idempotency keys under retried, duplicate, or
  reordered delivery.
- **Recovery and retry hazards:** Retry, backoff, or sleep loops—even with
  bounds and jitter—that mask uncoordinated races, replay stale state, or hide
  unresolved coordination decisions rather than serving an external transient
  fault or verified coordination protocol (checking resource ownership and
  progress on protocol restarts); unsafe repetition; missing timeout/retry
  budgets or cancellation propagation; retry storms; message-string
  retryability classification; missing consumer recovery after partial failure
  or restart; or fallbacks silently returning stale, corrupted, or misleading
  success outcomes.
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
  resource-bound defects—including symptom-masking retries over uncoordinated
  races—causing silent data/state loss or corruption, permanent stuck,
  deadlocked, or livelocked workflows, unrecoverable consumer outcomes,
  realistic-load exhaustion crashes, or irreversible rollout/rollback failures.
- **`Medium` (blocking):** Verified missing timeout/cancellation/retry bounds,
  retries substituting for coordination or replaying stale state without
  re-validation, string-matched retryability, broken recovery/fallback paths,
  reachable races or idempotency gaps, resource leaks, event-loop blocking,
  realistic scalability/ReDoS regressions, reversible mixed-version faults, or
  diagnostic blind spots.
- **`Low` (optional):** Optional observability enrichments when operational
  bounds, recovery, and diagnostic attribution are already sound. Reject
  speculative micro-optimizations lacking a concrete operational growth driver
  as non-findings rather than grading them `Low`.

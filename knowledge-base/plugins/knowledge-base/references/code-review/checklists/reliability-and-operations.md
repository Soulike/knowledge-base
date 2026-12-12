# Reliability and operations checklist

Evaluate how the proposed change behaves under partial failure, concurrency,
load, long-running execution, restarts, and staged rollouts so operational
faults stay bounded, diagnosable, and recoverable.

## Focus areas

- **Concurrency, ordering, and state integrity:** Identify race conditions,
  check-then-act (TOCTOU) windows, stale reads/writes, missing idempotency
  keys, non-atomic multi-step updates, lost updates, deadlock/livelock risks,
  and broken invariants under duplicate or reordered delivery.
- **Failure recovery, retries, and degradation:** Verify timeout budgets,
  cancellation propagation, bounded retries with backoff/jitter, structured
  non-retryable vs. retryable error classification (never matching
  human-readable error message strings), retry storms, circuit-breaking,
  fallback integrity, and consumer recovery paths for failure-prone,
  multi-state, or background operations.
- **Performance, scalability, and resource bounds:** Catch superlinear loops,
  catastrophic regular-expression backtracking (ReDoS), N+1 queries or RPC
  fan-out, unbounded queues/caches/buffers/concurrency, blocking operations on
  shared event loops, memory or file-descriptor leaks, and missing cleanup on
  error or abort paths.
- **Observability and diagnostic evidence:** Check that failures preserve
  actionable diagnostic context (causal errors, correlation identifiers,
  structured low-cardinality failure attribution rather than parsed or raw
  error-message keys, phase/state attribution, bounded cardinality) and avoid
  silent swallowing or misleading success reporting when work degraded or
  failed.
- **Rollout and rollback safety:** Verify that feature flags, config changes,
  cache formats, background workers, and staged deployments degrade safely
  during mixed-version operation and remain cleanly reversible on rollback.

## Evidence and verification bar

- For concurrency or recovery findings, specify the concrete interleaving,
  failure point, timeout, or retry sequence and the resulting corrupted state,
  stuck workflow, or unrecoverable consumer outcome.
- For performance or resource-bound findings, identify the concrete growth
  driver (such as input cardinality, fan-out factor, or leaked handle per call)
  and realistic operational trigger rather than flagging micro-optimizations.

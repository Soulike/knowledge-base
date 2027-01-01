# Resource-aware concurrency for type-aware ESLint

## Scope

This document guides selecting and diagnosing ESLint worker-thread concurrency for type-aware linting within runtime and memory budgets, linking worker count to typed-analysis state, V8 isolate heap limits, process RSS, and target-runner measurement.

## When to update

Update this document when ESLint changes its concurrency options or worker behavior, typescript-eslint changes type-analysis cost or scope, Node.js changes worker or memory semantics, or observed CI workloads expose a missing resource distinction or validation condition.

## Treat worker count as a resource decision

In ESLint releases supporting [multithread linting](https://eslint.org/docs/latest/use/command-line-interface) (introduced in [v9.34.0](https://eslint.org/blog/2025/08/multithread-linting/)), `--concurrency=off` (default) runs single-threaded, a positive integer bounds worker count, and `auto` is a CPU/file-count throughput heuristic—not a memory budget. Always benchmark `off` as the baseline even when currently running `auto`.

Each worker initializes and retains config, parsers, plugins, and type-aware TypeScript analysis state. Depending on how files and project scopes partition across workers, extra workers can raise aggregate memory faster than they cut wall time—or spend more time initializing than linting.

Distinguish V8 old-space limits from process resident set size (RSS): [`--max-old-space-size`](https://nodejs.org/api/cli.html) caps old-space per V8 isolate, not total process memory. Each [worker thread](https://nodejs.org/api/worker_threads.html) holds a separate V8 heap, while process RSS sums all resident worker heaps plus native allocations and process state. In Node.js, [`process.memoryUsage()`](https://nodejs.org/api/process.html) reports process-wide `rss` alongside calling-thread-only heap fields, so RSS can validly exceed `--max-old-space-size`. Diagnose V8 isolate heap exhaustion separately from OS/container/runner memory kills.

## Compare candidates where lint actually runs

Benchmark `off` against a small set of explicit integers on the **target runner**, holding revision, file set, dependencies, Node.js/tool versions, ESLint config, heap limit, cache state, and runner resources constant. Set warm-up and sample count upfront and record repeated outcomes rather than picking the fastest pass.

Record elapsed time, CPU time (or note unavailability), peak RSS, heap pressure/exhaustion, and failure/total run counts to verify memory margin alongside speed. Because `auto` shifts with CPU/file counts and even fixed counts vary across OS, memory limits, and schedulers, local results cannot prove CI safety. Verify the complete required CI lint path, and repeat full runs for intermittent failures (one green run does not prove stability).

## Respond to memory pressure without hiding it

Select `off` (often optimal when lint is off the critical path) or the lowest fixed concurrency meeting runtime needs with measured memory margin; no single worker count or speedup ratio fits every project.

Before enlarging the heap, rule out duplicate lint work, overly broad TypeScript project inclusion, linted build artifacts, and costly type-checking ([typescript-eslint performance](https://typescript-eslint.io/troubleshooting/typed-linting/performance/)). Reproduce under the target heap limit to distinguish main-thread or worker V8 heap exhaustion from aggregate process/runner RSS pressure. Raise `--max-old-space-size` only when an isolate's working set genuinely requires it after scope/cost fixes, runner memory has headroom, and full-path runs confirm the tradeoff; when RSS or runner memory is the binding constraint, raising the V8 limit alone can worsen OOM failures.

# Asynchronous Node.js filesystem APIs

## Scope

This document defines when Node.js code defaults to asynchronous
`node:fs/promises` APIs, the narrow boundaries where synchronous `*Sync` calls
from `node:fs` are required or permissible, threadpool saturation limits, and
in-process interleaving risks introduced by `await`. Handle ownership, open
flags, pathname-identity invariants, and general multi-actor admission
contracts remain outside its scope.

## When to update

Update this document when a supported Node.js release changes `node:fs` or
`node:fs/promises` execution behavior, event-loop or threadpool scheduling,
`AbortSignal` support, or `process` lifecycle rules for `'exit'` and signal
listeners, or when observed failures expose a missing execution-model boundary
or interleaving hazard.

## Default to `node:fs/promises` in long-lived processes

Because Node.js executes JavaScript on one event-loop thread, synchronous
`*Sync` calls block readiness, concurrent requests, health checks, heartbeats,
and timers until the OS call returns. Default to
[`node:fs/promises`](https://nodejs.org/api/fs.html) for both single-step and
multi-step filesystem operations in servers, background workers, schedulers,
and daemons—it offloads standard filesystem work to the libuv threadpool,
supports explicit `FileHandle` cleanup (`await using` or `close()`) and
`AbortSignal` cancellation, and avoids propagating legacy `*Sync` helpers into
runtime paths.

**Threadpool saturation trap:** `node:fs/promises` shares Node.js's finite
libuv threadpool with DNS lookups and some cryptographic or compression work.
Bound concurrency on high-fanout directory traversals and batch file operations
so bursts do not starve unrelated background I/O.

## Restrict synchronous calls to justified boundaries

Synchronous `*Sync` calls fit only two narrow categories:

- **Required synchronous boundaries (event loop cannot be awaited):**
  - _Pre-async bootstrap:_ Minimal initialization required before async
    listeners, error hooks, or server endpoints attach, or inside a synchronous
    init contract that cannot `await` (for example, creating an initial log
    directory or reading a tiny bootstrap flag—not scanning accumulated files
    or parsing large payloads). Move subsequent scans, reads, and cleanup to
    `node:fs/promises` (or ESM top-level `await` once hooks are attached).
  - _[`'exit'` listeners](https://nodejs.org/api/process.html#event-exit) and
    immediate fatal teardown:_ Node.js exits immediately when `'exit'`
    listeners return, abandoning queued event-loop work and unresolved
    Promises; teardown invoking `process.exit()` immediately carries the same
    constraint.
- **Permissible sequential scripts:** Standalone short-lived CLI, build, or
  install scripts that run strictly sequentially with no concurrent operations,
  interactive UI or timers, or `AbortSignal` cancellation needs.

**Two common `*Sync` misconceptions:**

- **POSIX signals (`SIGINT`, `SIGTERM`) are not `'exit'`:** Node.js dispatches
  signal events asynchronously while the event loop remains active, so
  graceful-shutdown handlers can `await` `node:fs/promises` cleanup unless they
  terminate immediately.
- **`*Sync` is not required for filesystem atomicity:** Atomic OS primitives
  (`O_CREAT | O_EXCL`, atomic `rename`) work identically through
  `node:fs/promises`. Synchronous calls prevent only _in-process JavaScript_
  interleaving across `await` points; in long-lived processes, use explicit
  coordination rather than blocking the event loop.

## Coordinate overlapping asynchronous work

Using `node:fs/promises` for directory scans and mutations introduces `await`
suspension points between listing, reading, and unlinking. While one run is
suspended, another timer, retry, request handler, or startup task in the same
process can enter the same directory, causing duplicate work, spurious `ENOENT`
races, or partial state.

Serialize or coordinate overlapping directory work under an explicit
[overlapping-mutation admission contract](../software-design/overlapping-mutation-admission.md)
(such as per-directory serialization, queueing, or skipping redundant work).
Both `*Sync` calls and in-process JavaScript locks coordinate only one Node.js
process; neither excludes concurrent mutations by external processes.

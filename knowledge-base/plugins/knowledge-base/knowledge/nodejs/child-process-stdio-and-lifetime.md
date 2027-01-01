# Node.js child-process stdio settlement and descendant lifetimes

## Scope

This document defines `node:child_process` API selection across `exec`,
`execFile`, `spawn`, and `*Sync` variants by output-capture and
descendant-lifetime requirements, the interaction of inherited stdio pipe
handles with `'close'`-vs.-`'exit'` settlement, `timeout`, and `AbortSignal`,
and the invariants for bounded post-exit stdio draining and process-tree
containment. General runtime-API-vs.-CLI selection, argument quoting, `PATH`
lookup, and `file:` URL path conversion remain outside its scope.

## When to update

Update this document when a supported Node.js release changes
`node:child_process` `exec`, `execFile`, `spawn`, `spawnSync`, `timeout`, or
`AbortSignal` settlement semantics, or when bundled `libuv` changes Windows
`uv_spawn` handle-inheritance behavior.

## Account for `close`-versus-`exit` stdio settlement

In [`node:child_process`](https://nodejs.org/api/child_process.html), `'exit'`
fires when the direct child terminates, while `'close'` fires only after the
direct child exits **and** all stdio streams (`stdout`, `stderr`) reach EOF or
are destroyed. `exec` (delegating to `execFile`) and `execFile` settle
callbacks and `promisify(...)` Promises on `'close'`. Any surviving descendant
retaining an inherited `stdout`/`stderr` write end blocks `'close'` and causes
four distinct failure modes:

- **Default `timeout: 0`:** `exec` and `execFile` hang until every
  pipe-inheriting descendant exits or closes those handles.
- **Silent timeout-disguised success (`options.timeout > 0`):** When the direct
  child exited `0` before `options.timeout` expires, `execFile` blocks for the
  full timeout; `delayedKill` then destroys `stdout`/`stderr` (emitting
  `'close'` with recorded `code = 0, signal = null`) while `child.kill()` is a
  no-op returning `false` (`child.timedOut` stays `false`), so `exithandler`
  settles with `err = null`—silently masking a full-timeout hang as slow
  success.
- **Post-exit hang with `options.signal` (`AbortSignal`):** Aborting an
  `AbortSignal` (e.g., `AbortSignal.timeout(ms)`) **after** the direct child
  exited `0` never unblocks `exec`/`execFile`: `abortChildProcess` emits
  `AbortError` only when `child.kill()` succeeds and never destroys
  `stdout`/`stderr`, turning a bounded post-exit hang into an indefinite one.
- **Synchronous blocking (`spawnSync` / `execFileSync`):** Both drain piped
  stdio to EOF; with `timeout` set and a pipe-holding descendant, `spawnSync`
  blocks the full timeout and returns `status: 0` with
  `error.code === 'ETIMEDOUT'` (`execFileSync` throws `ETIMEDOUT` despite child
  exit `0`).

**Cross-platform and Windows handle-inheritance traps:** On both POSIX and
Windows, any surviving descendant inheriting `stdout`/`stderr` (`stdio:
'inherit'` or default shell inheritance) keeps parent pipes open past child
exit. On Windows, handle inheritance leaks even when a detached grandchild
redirects its own standard streams to dedicated files: `libuv < v1.53.0` (e.g.,
`v1.52.1` in Node.js 24) calls `CreateProcessW` with `bInheritHandles = 1` and
no `PROC_THREAD_ATTRIBUTE_HANDLE_LIST`, leaking every inheritable handle. Even
with `libuv >= v1.53.0` (adding `PROC_THREAD_ATTRIBUTE_HANDLE_LIST` to
`uv_spawn`), non-`libuv` intermediate launchers (PowerShell/.NET, `cmd.exe`,
native utilities) still call `CreateProcess` with `bInheritHandles = true`
without a handle list, and explicit `stdout`/`stderr` inheritance still holds
pipes open.

## Match API and lifecycle handling to descendant intent

Choose the execution pattern by output-capture need and whether descendants may
legitimately outlive the direct child:

- **No output capture required:** Use `spawn` with `stdio: 'ignore'` (or
  redirect directly to file descriptors) so no parent capture pipes exist.
- **No descendant may outlive the command:** `execFile`/piped `spawn` is safe
  only when no descendant can retain pipes. Because `child.kill()` signals only
  the direct child PID, contain the process tree when descendants must die on
  timeout or abort:
  - _POSIX:_ Spawn as a process-group leader (`detached: true`, without
    `unref()` while awaited) and signal `-child.pid`
    (`process.kill(-child.pid, signal)`); grandchildren starting new process
    groups or sessions still escape process-group signals.
  - _Windows:_ Use an OS Job Object (`JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE`) or
    tree termination (`taskkill /T /F`).
- **Detached descendants may outlive the direct child and output must be
  captured** (service launchers, daemon-spawning CLIs, platform scripts): apply
  the **broken-pipe hard gate** first. Destroying `child.stdout`/`child.stderr`
  closes the read end, making later descendant writes fail with `SIGPIPE`
  (terminating POSIX processes by default) or `EPIPE` on POSIX, and
  `ERROR_BROKEN_PIPE` (`EPIPE`) on Windows.
  - _Active surviving writers (may write inherited `stdout`/`stderr`
    post-exit):_ Route to a durable destination (log fd or caller-read temp
    file) or keep a persistent reader for the descendant's lifetime; never
    capture through a temporary pipe that will be destroyed.
  - _Safe pipe abandonment (descendants write elsewhere, never write inherited
    handles post-exit, or explicitly tolerate broken pipes):_ Use `spawn` with
    `stdio: ['ignore', 'pipe', 'pipe']` (using `'pipe'` at index 0 only when
    writing `stdin`) and **bounded post-exit stdio draining**:
    - Cap buffered `stdout`/`stderr` bytes explicitly (replacing `execFile`'s
      `maxBuffer`) and handle `'error'` (spawn failures emit `'error'` without
      `'exit'`).
    - Handle both `'close'` and `'exit'`: settle immediately on `'close'`
      (clearing any drain timer); if `'exit'` arrives first, run a short
      bounded grace timer for OS pipe flush, then call
      `child.stdout?.destroy()` / `child.stderr?.destroy()` and settle with the
      direct child's recorded code/signal (recording pipe-leak diagnostics if
      callers need visibility).
    - Separate pre-exit vs. post-exit deadline/`AbortSignal` handling: before
      `'exit'`, kill the child or process tree, destroy pipes, and reject;
      after `'exit'`, destroy remaining pipes and settle only when the
      safe-abandonment precondition holds (otherwise preserve the durable
      destination or reader).
    - **`child.unref()` and timer traps:** After `'exit'`, Node.js has already
      closed `child._handle` and destroyed `child.stdin`, so post-exit
      `child.unref()` is a no-op—open `stdout`/`stderr`/IPC pipes keep the
      event loop alive. Pre-`'exit'` `child.unref()` can let the parent exit
      while the child still runs. Clear (or `.unref()`) the drain timer on
      `'close'` and `'error'`.

## Verify post-exit pipe-retention and deadline paths

A silent sleeping grandchild does not prove safe pipe abandonment. Test the
real helper with a child that writes output, spawns a `detached: true`
grandchild inheriting `stdout`/`stderr` (living past the grace window), and
exits `0` immediately:

- Assert prompt settlement within the grace window with emitted output and exit
  `0`, clean parent event-loop exit, and grandchild cleanup.
- Test descendant writes **after** the grace window expires: confirm an
  independent-destination writer survives pipe destruction, and—whenever
  inherited `stdout`/`stderr` writes remain possible—test a post-drain write on
  inherited handles to catch `SIGPIPE`/`EPIPE`/`ERROR_BROKEN_PIPE` termination.
- Separately test pre-exit timeout/`AbortSignal` (live child past deadline
  rejects and terminates cleanly) and spawn failures (`ENOENT`).
- Verify Windows pipe inheritance on the target Windows host and Node.js
  version (bundled `libuv` and intermediate launchers govern it; POSIX runs do
  not prove Windows behavior).

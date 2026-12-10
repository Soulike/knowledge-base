# Node.js child-process stdio settlement and descendant lifetimes

## Scope

This document defines how Node.js code chooses among `node:child_process` APIs
(`exec`, `execFile`, `spawn`, and synchronous `*Sync` variants) based on
output-capture and descendant-lifetime requirements, explains how inherited
stdio pipe handles interact with `close`-versus-`exit` settlement, `timeout`,
and `AbortSignal` handling, and specifies how to bound post-exit stdio draining
or contain process trees. General runtime-API-versus-CLI selection, argument
quoting, `PATH` lookup, and `file:` URL path conversion remain outside its
scope.

## When to update

Update this document when a supported Node.js release changes
`node:child_process` `exec`, `execFile`, `spawn`, `spawnSync`, `timeout`, or
`AbortSignal` settlement semantics, or when bundled `libuv` changes Windows
`uv_spawn` handle-inheritance behavior.

## Account for `close`-versus-`exit` stdio settlement

In `node:child_process`, a `ChildProcess` emits `'exit'` as soon as the direct
child process terminates, whereas it emits `'close'` only after the direct child
has exited **and** all stdio streams (`stdout`, `stderr`) have closed (reached
EOF or been destroyed).

`child_process.exec` (which delegates to `execFile`) and
`child_process.execFile` settle their callback and `promisify(...)` Promise on
`'close'`, not `'exit'`. If any surviving descendant—such as a detached daemon
or background worker—retains an inherited write end of the `stdout` or `stderr`
pipe, `'close'` never fires when the direct child exits, creating four recurring
failure modes:

- **Indefinite hang with default timeout (`timeout: 0`):** `exec` and `execFile`
  remain pending until every pipe-inheriting descendant exits or closes the
  inherited handles.
- **Silent timeout-disguised success (`options.timeout > 0`):** If the direct
  child already exited `0` before `options.timeout` expires, `execFile` blocks
  for the full timeout duration. When the timer fires, Node.js's `delayedKill`
  destroys `stdout` and `stderr` (causing `'close'` to emit with the child's
  recorded `code = 0, signal = null`) while `child.kill()` is a no-op returning
  `false` (`child.timedOut` remains `false`). The `exithandler` sees
  `code === 0` and `signal === null` with no error object and settles with
  `err = null`, silently disguising a full-timeout pipe-retention hang as a slow
  successful call.
- **Unbounded hang after exit with `options.signal` (`AbortSignal`):** Aborting
  an `AbortSignal` (such as `AbortSignal.timeout(ms)`) **after** the direct
  child has already exited `0` does not unblock `exec` or `execFile` at all.
  Node.js's `abortChildProcess` emits `AbortError` only when `child.kill()`
  succeeds and does not destroy `stdout` or `stderr`; switching from `timeout`
  to `AbortSignal.timeout()` therefore turns a bounded post-exit hang into an
  indefinite one.
- **Synchronous blocking (`spawnSync` / `execFileSync`):** Synchronous child
  execution also drains piped stdio until EOF. When a surviving descendant
  retains a pipe and `timeout` is set, `spawnSync` blocks for the full timeout
  and returns `status: 0` with `error.code === 'ETIMEDOUT'`, causing
  `execFileSync` to throw `ETIMEDOUT` even though the direct child exited `0`.

This settlement hazard is **cross-platform**: on both POSIX and Windows, any
surviving descendant that inherits `stdout` or `stderr` (for example via
`stdio: 'inherit'` or default shell descriptor inheritance) keeps the parent's
pipes open past child exit. On Windows, handle inheritance amplifies the hazard
even when a detached grandchild redirects its own standard streams to dedicated
files: `libuv` versions prior to `v1.53.0` (such as `v1.52.1` bundled in Node.js 24) call `CreateProcessW` with `bInheritHandles = 1` and no
`PROC_THREAD_ATTRIBUTE_HANDLE_LIST`, leaking all inheritable handles into
detached children. Even on Node.js builds shipping `libuv >= v1.53.0` (which
adds `PROC_THREAD_ATTRIBUTE_HANDLE_LIST` to `uv_spawn`), non-`libuv`
intermediate launchers (such as PowerShell/.NET, `cmd.exe`, or native utilities)
still call `CreateProcess` with `bInheritHandles = true` without a handle list,
and any descendant explicitly inheriting `stdout` or `stderr` still holds pipes
open.

## Choose the execution pattern by descendant-lifetime intent

Choose the `node:child_process` API from output-capture needs and whether
descendants may legitimately outlive the direct child, rather than defaulting to
`exec` or `execFile`:

- **No output capture required:** Use `spawn` with `stdio: 'ignore'` (or
  redirect child output directly to file descriptors) so no parent capture pipes
  exist to hold open.
- **No descendant should outlive the command:** `execFile` (or piped `spawn`) is
  safe only when the command cannot leave descendants holding pipes. Whenever
  descendants must terminate with the command—especially on timeout or
  cancellation—use explicit process-tree containment instead of bare `exec` or
  `execFile`, whose `kill()` signals only the direct child PID:
  - On POSIX, spawn the child as its own process-group leader (`detached: true`,
    without calling `unref()` while awaited) and signal the negative PID
    (`process.kill(-child.pid, signal)`) on timeout or cancellation, recognizing
    that grandchildren starting new process groups or sessions still escape
    process-group signals.
  - On Windows, `child.kill()` terminates only the direct child; use an OS Job
    Object (`JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE`) or explicit process-tree
    termination (such as `taskkill /T /F`) when descendants must not survive.
- **Detached descendants may legitimately outlive the direct child and output
  must be captured** (for example, service launchers, platform scripts, or
  daemon-spawning CLIs): first verify whether surviving descendants can write to
  the inherited `stdout` or `stderr` handles after the direct child exits.
  Destroying `child.stdout` or `child.stderr` closes the pipe's read end, which
  causes later writes to fail with `SIGPIPE` (terminating POSIX processes by
  default) or `EPIPE` on POSIX, and `ERROR_BROKEN_PIPE` (`EPIPE`) on Windows.
  - _Surviving descendants may keep writing to inherited `stdout`/`stderr`:_ do
    **not** capture through a temporary parent pipe that you will destroy;
    instead route output to a durable destination (such as a log file descriptor
    or temporary file read by the caller) or retain a persistent reader for the
    descendant's lifetime.
  - _Surviving descendants direct their own output elsewhere (having inherited
    parent pipes only incidentally), never write those inherited handles after
    direct-child exit, or explicitly tolerate broken pipes:_ use `spawn` with
    piped `stdout` and `stderr` (and `'ignore'` for `stdin` unless input is
    written) with **bounded post-exit stdio draining**:
    1. Collect `stdout` and `stderr` chunks with an explicit byte-size ceiling
       (replacing `execFile`'s `maxBuffer` protection) and handle `'error'`
       (spawn failures emit `'error'` without `'exit'`).
    2. Listen to **both** `'close'` and `'exit'`:
       - _Normal fast path (`'close'` arrives promptly):_ clear any post-exit
         drain timer and settle with the complete drained output and the direct
         child's exit code or signal.
       - _Pipe-retained path (`'exit'` arrives without `'close'`):_ start a short
         bounded post-exit grace timer so buffered OS pipe data can flush. If
         `'close'` still has not arrived when the grace window expires, destroy
         the remaining piped streams (`child.stdout?.destroy()`,
         `child.stderr?.destroy()`) and settle on the direct child's recorded
         exit code and signal (recording diagnostics when post-exit EOF did not
         arrive if callers need visibility into pipe leakage).
    3. Enforce overall execution deadlines and caller `AbortSignal` separately:
       if the deadline or abort fires **before** `'exit'`, terminate the direct
       child (or its contained process tree), destroy piped streams, and reject
       with the timeout or abort error; if it fires **after** `'exit'` under the
       same safe-abandonment precondition above, destroy remaining pipes and
       settle instead of hanging (otherwise preserve the durable output
       destination or reader rather than breaking an active writer's pipe).
    4. **Do not rely on `child.unref()` for post-exit settlement:** Once
       `'exit'` fires, Node.js has already closed `child._handle` and destroyed
       `child.stdin`, so calling `child.unref()` after `'exit'` is a no-op; open
       `stdout`/`stderr` pipes (and any IPC channel) are what keep the event
       loop alive. Calling `child.unref()` _before_ `'exit'` can let the parent
       Node.js process exit prematurely while the direct child is still running.
       Always clear (or `.unref()`) the post-exit drain timer on `'close'` and
       `'error'` so the timer itself does not keep the event loop alive.

For example, a controller invoking a platform script via `promisify(execFile)`
with a 15-minute timeout to start or query a local service can block for the
entire 15 minutes and then resolve without error if the script exits `0` in 3
seconds after a CLI inside it cold-spawns a detached daemon that writes to its
own dedicated log files while incidentally inheriting the parent's pipe handles.
Because the daemon never writes to those inherited pipes, switching to `spawn`
with bounded post-exit draining and explicit `stdout.destroy()` /
`stderr.destroy()` settles within milliseconds of the direct child's exit while
leaving the intentional background service untouched.

## Verify post-exit pipe-retention and deadline paths

Exercise the real subprocess helper with a child process that writes output,
spawns a `detached: true` grandchild inheriting `stdout` and `stderr` (living
longer than the grace window), and exits `0` immediately. Assert that the helper
returns the emitted output and exit code `0` promptly within the bounded
post-exit grace window rather than waiting for the outer timeout or grandchild
exit, that the parent event loop can exit cleanly afterward, and that the test
cleans up the spawned grandchild.

A silent sleeping grandchild does not prove that closing the parent's pipe
reader leaves a surviving service intact. Also exercise descendant writes
**after** the post-exit drain window expires: verify that a detached descendant
writing to its own independent destination stays alive after the capture pipes
are destroyed, and—whenever a command's detached descendant could still write to
inherited `stdout` or `stderr`—test a post-drain write on those inherited
handles to catch `SIGPIPE`, `EPIPE`, or `ERROR_BROKEN_PIPE` termination rather
than assuming abandoned pipes are harmless.

Separately verify the pre-exit timeout and `AbortSignal` paths (a child that
remains alive past the deadline must reject and terminate cleanly) and spawn
errors (such as `ENOENT`). Because Windows handle-inheritance behavior depends
on both the bundled `libuv` version and intermediate Windows launchers, verify
Windows-specific pipe-inheritance behavior on the target Windows host and
Node.js version rather than inferring it from POSIX test runs alone.

## References

- [Node.js `node:child_process` documentation](https://nodejs.org/api/child_process.html)
- [Node.js `lib/child_process.js`](https://github.com/nodejs/node/blob/main/lib/child_process.js)
- [Node.js `lib/internal/child_process.js`](https://github.com/nodejs/node/blob/main/lib/internal/child_process.js)
- [libuv Windows process spawning (`src/win/process.c`)](https://github.com/libuv/libuv/blob/v1.x/src/win/process.c)

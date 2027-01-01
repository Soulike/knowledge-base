# Native-command handle inheritance and redirection in PowerShell

## Scope

This document explains how PowerShell 7.x (`pwsh`) on Windows inherits process
handles and drains redirected pipes when launching native console executables,
and how both mechanisms stall `pwsh` or a piped parent process when detached
descendants survive. Native-command argument quoting, caller-runtime subprocess
APIs, and unverified Windows PowerShell 5.1 (`powershell.exe`) behavior are
outside its scope.

## When to update

Update this document when PowerShell's `NativeCommandProcessor` or
`ConsoleVisibility`, .NET's Windows `Process.Start` and `CreateProcess`
handle-inheritance behavior, or verified Windows PowerShell 5.1 evidence changes
how native executables inherit handles or when PowerShell forces and drains
redirected standard streams.

## Separate handle inheritance from PowerShell redirection

When `pwsh` on Windows runs a native console executable (`PATHEXT`, defaulting
to `.exe`, `.com`, `.bat`, and `.cmd`, launched via `UseShellExecute = false`)
that spawns a detached descendant (such as a local daemon), two independent
pipe-retention mechanisms can stall execution after the direct child exits:

1. **Parent-handle inheritance** stalls a **piped parent** capturing `pwsh`'s
   `stdout`/`stderr`, regardless of script-level capture or redirection.
2. **PowerShell's redirected-pipe EOF wait** stalls **`pwsh` itself** whenever
   PowerShell redirects the native command's `stdout`/`stderr`, explicitly in
   the script or implicitly through host conditions.

File-association documents (`UseShellExecute = true`) and Windows GUI (`winexe`)
executables at the end of a pipeline run in the background without blocking on
redirected output or waiting for exit.

## Account for unconditional handle inheritance on Windows

PowerShell's
[`NativeCommandProcessor`](https://github.com/PowerShell/PowerShell/blob/master/src/System.Management.Automation/engine/NativeCommandProcessor.cs)
omits `ProcessStartInfo.InheritedHandles`, so .NET `Process.Start` calls Win32
`CreateProcessW` with `bInheritHandles = true` and no
`PROC_THREAD_ATTRIBUTE_HANDLE_LIST`. Every inheritable handle open in
`pwsh`—including parent-created `stdout`/`stderr` pipes—propagates into native
children and detached grandchildren, so stripping capture or redirection inside
`.ps1` never stops parent-pipe leakage.

A piped parent capturing `pwsh` on Windows when scripts may spawn detached
descendants must match its strategy to surviving-descendant behavior:

- Omit capture pipes when `pwsh` output is not needed.
- Route output to a durable file or persistent reader when surviving descendants
  may keep writing to inherited handles.
- Bound post-exit stream draining only when surviving descendants do not rely on
  those inherited pipes (closing a pipe's read end triggers broken-pipe failures
  for later writers).

## Account for PowerShell's own redirected-pipe EOF wait

Whenever PowerShell redirects a native console command's `stdout` or `stderr`,
`NativeCommandProcessor.Complete()` drains until EOF
(`ConsumeAvailableNativeProcessOutput(blocking: true)`) before completing
`_nativeProcess.WaitForExit()`. If a detached grandchild inherits PowerShell's
redirected pipe write handle(s), `pwsh` hangs until that grandchild closes them
or exits.

Redirection triggers:

- **Explicit script capture/redirection:** `$(...)`, `$result = ...`, pipeline
  consumers (`| Out-Null`), or stream redirects (`> file`, `2>$null`, `2>&1`,
  `*>$null`).
- **Implicit PowerShell-forced redirection (with zero script redirection):**
  - _No attached console on Windows Desktop_ (for example, `CREATE_NO_WINDOW`,
    background service, or headless launcher):
    `ConsoleVisibility.AllocateHiddenConsole()` allocates a hidden console and
    sets process-wide `AlwaysCaptureApplicationIO = true`, forcing
    `RedirectStandardOutput = true` and `RedirectStandardError = true` for every
    subsequent native console command in that `pwsh` process.
  - _Remoting and transcription:_ server-side PowerShell remoting
    (`IsServerSide`) and active transcription when console screen scraping is
    unavailable.

**Guardrail boundary:** Avoiding unnecessary script capture or redirection
around daemon-spawning commands prevents stalling `pwsh` **only** when `pwsh`
has an attached console and neither implicit trigger applies. When missing a
console is the only implicit trigger (`AlwaysCaptureApplicationIO = true`),
providing an attached console removes forced capture; whenever PowerShell still
forces redirection (headless Windows Desktop, server-side remoting, or
non-screen-scraped transcription), preventing the EOF hang requires a native
tool that prevents inheriting standard handles into detached descendants or
launching the detached process outside PowerShell's redirected native-command
pipeline.

## Verify behavior on supported Windows hosts

Daemon-spawning CLIs can complete cleanly under POSIX shells (when the daemon
opens dedicated log descriptors and does not retain shell `stdout`/`stderr`)
while hanging on Windows, and interactive Windows runs with attached consoles do
not verify headless or hidden CI runners (`CREATE_NO_WINDOW`). Verify on the
real supported Windows host with matching console-attachment and stdio-piping
conditions using the real native command when a cold daemon start is possible,
and test Windows PowerShell 5.1 (`powershell.exe`) directly before relying on
parity with PowerShell 7.x.

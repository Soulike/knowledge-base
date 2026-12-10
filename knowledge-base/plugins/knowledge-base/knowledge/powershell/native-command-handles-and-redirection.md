# Native-command handle inheritance and redirection in PowerShell

## Scope

This document explains how PowerShell 7.x (`pwsh`) on Windows inherits process
handles and drains redirected pipes when launching native console executables,
and how those two mechanisms affect both PowerShell scripts and parent processes
capturing `pwsh` output when a native command leaves detached descendants
running. It does not cover native-command argument quoting or parameter passing,
caller-runtime subprocess APIs, or Windows PowerShell 5.1 (`powershell.exe`),
whose native-command handle and redirection behavior has not been verified here.

## When to update

Update this document when PowerShell's native-command execution engine
(`NativeCommandProcessor` or `ConsoleVisibility`), .NET's Windows
`Process.Start` and `CreateProcess` handle-inheritance behavior, or verified
Windows PowerShell 5.1 evidence changes how native executables inherit handles
or when PowerShell forces and drains redirected standard streams.

## Separate handle inheritance from PowerShell redirection

When a PowerShell 7.x script on Windows runs a native console executable
(`PATHEXT` commands, defaulting to `.exe`, `.com`, `.bat`, and `.cmd`) and that
command spawns a detached background process (such as a local daemon), two
distinct pipe-retention mechanisms can cause hangs after the direct native
command exits:

1. **Unconditional parent-handle inheritance** affects a **parent process** that
   captures `pwsh`'s `stdout` or `stderr` through pipes. Inheritable handles
   open in `pwsh` propagate into native children and detached grandchildren even
   when the script uses no capture or redirection.
2. **PowerShell's own redirected-pipe EOF wait** affects **`pwsh` itself**.
   Whenever PowerShell redirects a native console command's `stdout` or
   `stderr`—whether because of script-level capture/redirection or because
   PowerShell forces redirection automatically—`pwsh` blocks draining its own
   redirected pipe(s) until EOF before completing the command.

Non-executable documents opened through file associations use
`UseShellExecute = true`, and Windows GUI (`winexe`) executables at the end of a
pipeline run in the background without blocking on redirected output or waiting
for exit. The hazards below apply to native console executables launched with
`UseShellExecute = false`.

## Account for unconditional handle inheritance on Windows

In PowerShell 7.x on Windows, `NativeCommandProcessor` launches executable
`PATHEXT` commands with `UseShellExecute = false`. Under that path, .NET's
Windows `Process.Start` calls Win32 `CreateProcess` with
`bInheritHandles = true` by default and omits
`PROC_THREAD_ATTRIBUTE_HANDLE_LIST` unless `ProcessStartInfo.InheritedHandles`
is explicitly supplied—which PowerShell does not supply.

As a result, every inheritable handle open in `pwsh`—including `pwsh`'s own
inherited `stdout` and `stderr` pipes created by a parent runner or test
harness—can propagate into the native executable and into any detached
grandchild it spawns, regardless of whether the PowerShell script captures or
redirects output.

Removing capture or redirection inside the `.ps1` script therefore does **not**
prevent parent-pipe leakage. Any parent process capturing `pwsh` output via
pipes on Windows when scripts may invoke commands that spawn detached
descendants must either avoid attaching capture pipes when output is not needed,
route output to a durable file destination or persistent reader when surviving
descendants may keep writing to those inherited handles, or bound post-exit
stream draining when surviving descendants do not rely on writing to those
inherited pipes (since closing a pipe's read end causes broken-pipe failures for
later writers).

## Account for PowerShell's own redirected-pipe EOF wait

Whenever PowerShell redirects a native console command's `stdout` or `stderr`
into its own pipes, `NativeCommandProcessor.Complete()` blocks draining
redirected output until EOF (`ConsumeAvailableNativeProcessOutput(blocking:
true)`) before completing `_nativeProcess.WaitForExit()`. If a detached
grandchild inherits PowerShell's redirected pipe write handle(s), EOF never
arrives until that detached descendant closes those handles or exits, stalling
`pwsh` itself even after the direct native command has exited.

PowerShell redirects a native console command's streams in two classes of
situations:

- **Explicit script-level capture or redirection:** wrapping the native command
  in a subexpression, assignment, pipeline consumer, or stream redirection—such
  as `$(...)`, `$result = ...`, `| Out-Null`, `> file`, `2>$null`, `2>&1`, or
  `*>$null`.
- **Implicit PowerShell-forced redirection (even with no script capture or
  redirection):**
  - _No attached console on Windows Desktop:_ when `pwsh` runs without an
    attached console (for example, started hidden with `CREATE_NO_WINDOW`, from
    a background service, or from a headless launcher without a console),
    `ConsoleVisibility.AllocateHiddenConsole()` allocates and hides a console
    and sets the process-wide `AlwaysCaptureApplicationIO = true` flag. Once
    set, PowerShell forces `RedirectStandardOutput = true` and
    `RedirectStandardError = true` for every subsequent native console command
    in that `pwsh` process.
  - _PowerShell remoting and non-screen-scraped transcription:_ server-side
    remoting (`IsServerSide`) and active transcription when console screen
    scraping is unavailable also force native-command stream redirection.

Apply two guardrails when scripting native commands that may spawn detached
background processes:

- Avoid unnecessary capture or redirection (`$(...)`, `2>$null`, `| Out-Null`)
  around daemon-spawning native commands.
- Recognize the boundary of that guardrail: removing script-level capture or
  redirection prevents stalling `pwsh` itself **only when `pwsh` has an attached
  console** and neither remoting nor transcription forces redirection. When
  `pwsh` runs without an attached console on Windows Desktop
  (`AlwaysCaptureApplicationIO = true`), removing script-level redirection does
  **not** stop `pwsh` from redirecting and hanging on EOF. In that environment,
  either provide an attached console, ensure the launched tool does not inherit
  standard handles into detached descendants, or start the detached process
  outside PowerShell's redirected native-command pipeline so its standard handles
  are not bound to PowerShell's capture pipes.

## Verify behavior on supported Windows hosts

A cross-platform launcher script that invokes a daemon-spawning CLI can complete
cleanly under POSIX shells (when the daemon opens dedicated log descriptors and
does not retain the shell's stdout/stderr) while hanging on Windows—both inside
`pwsh` (when redirected explicitly or via `AlwaysCaptureApplicationIO`) and in
`pwsh`'s piped parent (via inherited parent pipe handles).

Verify script and caller behavior on the real supported Windows host environment
with matching console-attachment and stdio-piping conditions, using the real
native command when a cold daemon start is possible. Passing runs on POSIX hosts
or interactive Windows terminals with attached consoles do not verify headless
or hidden Windows CI runners. Because Windows PowerShell 5.1 (`powershell.exe`)
has not been verified here, test it directly on Windows before relying on parity
with PowerShell 7.x.

## References

- [PowerShell `NativeCommandProcessor.cs`](https://github.com/PowerShell/PowerShell/blob/master/src/System.Management.Automation/engine/NativeCommandProcessor.cs)
- [Microsoft Learn: Win32 `CreateProcessW` (`bInheritHandles`)](https://learn.microsoft.com/en-us/windows/win32/api/processthreadsapi/nf-processthreadsapi-createprocessw)
- [Microsoft Learn: `UpdateProcThreadAttribute` (`PROC_THREAD_ATTRIBUTE_HANDLE_LIST`)](https://learn.microsoft.com/en-us/windows/win32/api/processthreadsapi/nf-processthreadsapi-updateprocthreadattribute)
- [Microsoft Learn: .NET `ProcessStartInfo.UseShellExecute`](https://learn.microsoft.com/en-us/dotnet/api/system.diagnostics.processstartinfo.useshellexecute)

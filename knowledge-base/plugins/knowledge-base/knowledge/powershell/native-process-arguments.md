# Native-process arguments from PowerShell

## Scope

This document explains how PowerShell process-launch interfaces carry arguments
to native programs, covering the distinction between `Start-Process`
command-line text and .NET's separate argument values, compatibility conditions
for choosing between them, and child-observed argument verification.

## When to update

Update this document when PowerShell or .NET changes supported launch
interfaces, argument handling, runtime availability, or platform behavior that
affects the child's received arguments.

## Check what the launch interface accepts

A PowerShell array holds native-program argument values separately (such as a
report name containing spaces), but the launch interface determines whether
their boundaries survive process creation.

PowerShell's
[`Start-Process -ArgumentList`](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/start-process#-argumentlist)
joins array elements into one space-separated command-line string without
forwarding PowerShell source quotes. Supplying `-ArgumentList @('a b', '中文')`
does not by itself ensure that the child receives two unchanged arguments;
retaining `Start-Process` requires constructing its command-line text using the
documented quoting contract for both the launch path and the target program.

When available in the supported runtime and compatible with required launch
behavior, .NET's
[`ProcessStartInfo.ArgumentList`](https://learn.microsoft.com/en-us/dotnet/api/system.diagnostics.processstartinfo.argumentlist)
accepts separate values and performs their escaping. Add each intended value
without extra quote characters. `ArgumentList` and the command-line string
property `Arguments` are mutually exclusive—use only one. Check runtime
availability and other process requirements before replacing an existing launch
interface.

Despite their similar names, these are distinct interfaces. Using
`ProcessStartInfo.ArgumentList` does not bypass the grammar of a downstream
shell, interpreter, or target utility: any argument later interpreted as code,
script text, options, or another command line remains a separate boundary to
handle.

## Verify the child's received arguments

Exercise the application's actual launch path with a real child that reports its
received arguments, comparing both count and exact values against the intended
inputs (for example, confirming that `a b` and `中文` arrive as two unchanged
values). Cover spaces and Unicode, plus empty values, embedded quotes, and
backslashes when admitted by the supported input contract. A test checking only
a wrapper's array cannot reveal a downstream interface splitting or altering its
elements.

Run verification on the PowerShell versions, runtimes, and operating systems the
application supports. An unavailable platform remains unverified; documentation
and a passing check on another host do not establish its runtime behavior.

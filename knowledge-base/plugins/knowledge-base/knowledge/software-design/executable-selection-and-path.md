# Executable selection and PATH

## Scope

This document defines how application and automation code ensures an external
command resolves to the required executable while keeping temporary lookup
changes scoped to the operation.

## When to update

Update this document when evidence about command lookup, environment
inheritance, or tool activation changes how an operation establishes and
verifies the executed program without mutating the caller's environment.

## Establish which program must run

When correctness depends on a specific installation or version, make selection
part of the invocation contract. A tool being installed or an activation step
succeeding does not guarantee a later bare command name resolves to it:

- **`PATH` order trap:** An inherited `PATH` may contain an earlier directory
  providing the same command name; directory membership alone never proves
  priority.
- **Non-`PATH` lookup precedence:** Shells can resolve aliases, functions, or
  builtins before external executables (see
  [Bash command search](https://www.gnu.org/software/bash/manual/html_node/Command-Search-and-Execution.html)
  and
  [PowerShell command precedence](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_command_precedence)).

## Control lookup for the operation

Invoke the executable by explicit path, or prepend the required directory to
the operation's `PATH`—even when it already appears later in `PATH`—preserving
unrelated entries unless the contract calls for a replacement environment.

**Downstream lookup trap:** An explicit path controls only that direct launch;
wrappers, script interpreters, and child commands still look up further tools
by name, so propagate the required lookup environment to descendants. Process
APIs also differ from shells in how they search executables and apply supplied
environments (for example,
[Python `subprocess.Popen`](https://docs.python.org/3/library/subprocess.html#subprocess.Popen));
verify the launch API's actual contract.

## Keep temporary changes local

Scope activation and lookup overrides to a child-process environment or an
isolated subprocess/subshell so the caller's environment stays untouched. When
mutating the caller's environment is unavoidable, restore exact prior
state—including whether each variable was unset—on success, failure, and early
returns; resetting to a default or deactivating a tool does not reliably restore
entry state.

## Observe execution

Verify that the program actually executed matches the contract (checking
version or installation identity only when the contract requires it) and halt
dependent work on mismatch; neither activation output nor a constructed `PATH`
proves which executable ran.

Test with an earlier conflicting executable while the selected directory also
appears later in `PATH`, asserting observable output or effect from the child
(plus downstream lookup when relied upon) and confirming caller environment
restoration after both success and failure.

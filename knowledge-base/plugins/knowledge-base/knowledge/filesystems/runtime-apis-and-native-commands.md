# Runtime filesystem APIs and native commands

## Scope

This document defines filesystem-specific API choices, native-utility pathname
grammar boundaries, cross-consumer pathname transport traps, and remaining
identity and permission limits after selecting the invocation interface.

## When to update

Update this document when runtime filesystem capabilities, native utility
invocation contracts, or observed cross-platform command behavior changes the
choice, pathname transfer, or its limits.

## Select the filesystem operation and verify retained utilities

Select by semantic fit under
[Runtime APIs and external commands](../software-design/runtime-apis-and-external-commands.md#start-from-the-capability).
Structured pathname APIs (e.g., Node.js
[`fsPromises.chmod` / `filehandle.chmod`](https://nodejs.org/api/fs.html),
Python [`os.chmod`](https://docs.python.org/3/library/os.html#os.chmod)) avoid
option interpretation on option-like names without removing host-specific
permission semantics; pick path vs. handle by identity need and verify host
availability/behavior.

For any retained native utility, verify pathname grammar, metadata effect, and
errors per supported host under the
[command-verification boundary](../software-design/runtime-apis-and-external-commands.md#verify-the-selected-semantics).
Flag and option-terminator conventions vary across implementations; confirm
option-like pathnames reach the target as operands.

## Preserve pathname data between consumers

Parsers and receiving APIs can alter pathnames before any filesystem lookup:

- **Record format and embedded newlines:** Follow the producer's documented
  machine-readable format (encoding, escaping, record boundaries) and prefer
  NUL-delimited fields where supported (e.g.,
  [`git worktree list --porcelain -z`](https://git-scm.com/docs/git-worktree))
  so embedded newlines cannot split records; parse documented attributes rather
  than treating each line as one path. A NUL delimiter separates records
  without defining field encoding or structure.
- **Trailing spaces and separators:** Strip only format-declared terminators;
  generic whitespace trimming corrupts valid names (`project ` and `project`
  can be distinct directories), and ad-hoc separator replacement mutates
  literal characters.
- **Receiving API grammar and literal backslashes:** Disabling wildcards does
  not preserve native separator semantics. PowerShell
  [`Test-Path -LiteralPath`](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/test-path#-literalpath)
  suppresses wildcards, yet [PowerShell Unix cmdlets treat both `/` and `\` as
  directory separators](https://learn.microsoft.com/en-us/powershell/scripting/whats-new/unix-support),
  splitting a literal backslash in a Unix filename. Verify the receiving API's
  grammar directly; another API finding the entry does not prove equivalence.
- **Host-specific round-trip evidence:** Test real round-trip parsing and
  subsequent operations at the owning boundary on each supported host whose
  semantics matter, covering admitted names with newlines, literal backslashes,
  and trailing spaces. Include a distinct existing sibling (`project` alongside
  `project `) when testing trimming so existence-only checks cannot hide
  wrong-target access.

## Preserve identity and permission requirements

A runtime API does not pin pathname identity; apply
[Pathnames and filesystem resource identity](pathnames-and-resource-identity.md)
when multiple observations/mutations must target one object. Changing
permissions after writing sensitive bytes leaves an earlier exposure window,
and a later permission failure does not undo the write; enforce creation,
rewrite, and failure rules from the storage contract.

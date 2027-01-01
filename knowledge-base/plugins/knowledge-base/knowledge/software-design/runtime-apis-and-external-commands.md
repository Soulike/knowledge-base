# Runtime APIs and external commands

## Scope

This document defines how to choose between a runtime or platform API and an
external command, evaluate command-boundary and lifecycle costs, isolate
retained command execution at its owning seam, and verify selected semantics.

## When to update

Update this document when evidence from interface selection, command failures,
or automation migrations changes the criteria for semantic fit, command-boundary
cost, justified retention, or verification of the selected interface.

## Start from the capability

Define the required capability—inputs, outputs, failures, lifecycle,
performance, and supported environments—and use inherited commands only to
discover requirements, not as justification to preserve the executable. Prefer
a built-in runtime or platform API when it delivers the required semantics
across supported environments without an extra command boundary.

Verify actual semantics beyond operation names (error behavior, redirects,
streaming, cancellation, resource ownership, compatibility) and confirm API
availability across all target runtime versions and platforms—dropping a CLI
does not automatically establish portability. Preserve live requirements rather
than every incidental quirk of an inherited utility.

## Account for the command boundary

External commands carry executable discovery, version/platform expectations,
utility-specific option and operand grammar, environment and locale inputs,
process lifetime, exit statuses, and stdout/stderr parsing—even behind a terse
subprocess wrapper. Constructed shell strings additionally introduce shell
parsing and quoting hazards.

- **Argument-vector trap:** Pass an argument vector without a shell whenever
  the launch interface permits, but do not assume an array parameter guarantees
  preserved argument boundaries (naive space-joining turns `a b` and `中文`
  into `a b 中文`). Follow the launch API's documented encoding/escaping
  contract, and remember downstream shells, interpreters, or utilities still
  apply their own grammar.
- **Cold-spawn daemon trap:** Never assume nominally read-only, status, or
  metadata subcommands (`--version`, `list`, `info`, `status`) of a
  daemon-backed CLI are side-effect-free. Client-daemon CLIs frequently
  cold-spawn a detached background daemon inheriting cwd and environment and
  creating state directories or sockets when none is listening (for example,
  `pm2 --version` or `pm2 jlist`, `adb devices`, `bazel info`, or `git status`
  with `core.fsmonitor`). Verify actual invocation lifecycle rather than
  inferring purity from the subcommand name.

Retaining an external command is justified when the runtime lacks the required
capability or semantics, the executable's own behavior is under test/contract,
or operational and maintenance constraints favor it. Requiring a real external
system does not itself justify its CLI when an API also reaches that system.

## Keep retained execution with its owner

Place command translation at the external-contract seam per
[Defensive scope and boundary ownership](defensive-scope-and-boundary-ownership.md#keep-translation-and-policy-with-their-owners).
Make executable availability, supported versions/hosts, argument and output
parsing, exit statuses, diagnostics, output draining, and cleanup explicit
(spawning a process is not completion).

Align lifetime with the contract: propagate deadlines through bounded work,
give deliberately long-running processes an explicit owner and shutdown
condition, and apply
[Asynchronous operation cancellation](asynchronous-operation-cancellation.md)
to carry cancellation to owned work and await its completion boundary before
dependent cleanup or reuse—a cancellation request or termination signal does
not prove execution and effects have ended.

When starting a persistent background daemon is unintended, treat the CLI call
as side-effecting: prefer a non-spawning mode or interface (`--batch`/no-daemon
flag, package metadata, direct socket or PID inspection). If the CLI must run,
isolate daemon state (dedicated state directory or socket namespace) or contain
detached descendants in an OS job or container, and shut down _only_ the
caller-owned daemon on completion without disrupting pre-existing host or user
daemons. Waiting for or terminating the direct CLI child does not stop a
detached daemon—leaked daemons hold open handles locking disposable working
directories (causing cleanup failures such as `EBUSY` on Windows), preserve
stripped/test environments that break later runs, or leave a warm daemon that
silently masks cold-start defects.

## Verify the selected semantics

- **Argument transport:** Exercise the actual launch path with a real child
  reporting received argument count and exact values—including spaces, Unicode,
  and empty, quoted, or backslash inputs when admitted by the contract.
  Asserting only the array passed to a wrapper misses downstream splitting or
  re-encoding.
- **Deadlines and timeouts:** Verify end-to-end budgets across every phase (for
  example, HTTP readiness covering connect, headers, body consumption, and
  retries), stopping new attempts once budget is spent, and check how the API
  interprets zero, rounding, units, and defaults.
- **Failures, cancellation, and daemon leaks:** Test required failure,
  cancellation, and cleanup outcomes alongside success. For preflight, version,
  or read-only calls to daemon-backed CLIs, assert no unowned background daemon
  remains, no temp directory is locked, and ambient daemon state is untouched.
  Exercise real host integrations for platform-dependent claims, and report
  unavailable platforms as unverified.

---
name: handbook-software-engineering
description: Use when designing, implementing, reviewing, testing, or analyzing software behavior, architecture, interfaces, or semantic changes between revisions.
---

# Software engineering Handbook

This Handbook supplies required understanding for software-engineering work. It
selects reading rather than owning the user's task. Treat the guidance as
supplemental to instructions, requirements, Skills, and project-specific
decisions in the active working directory.

## Select the required reading

1. Resolve every link relative to this `SKILL.md`.
2. For primary production code, automated test code, or developer-facing API
   work, read the complete foundation before making dependent design,
   implementation, refactoring, diagnosis, or review decisions. A direct
   learning or explanation request about one foundation subject may read its
   matching unit without loading the rest of the foundation when no software
   artifact work is present.
3. Evaluate every conditional package from the observable work and current
   materials. Read every matching package cumulatively; do not choose only the
   closest match. A direct learning or explanation request about a package's
   subject also matches that package without automatically loading the general
   code-work foundation.

This Handbook has no dependency on another Handbook. Continue the user's task
under the applicable Workflow or active-project process after loading and
applying the required understanding.

## Foundation for code work

For developing, maintaining, restructuring, reviewing, or diagnosing production
code, automated test code, or developer-facing APIs, read these complete
documents:

- [Meaningful names in code](../../knowledge/code-foundation/meaningful-naming.md)
- [Understandable function interfaces and decomposition](../../knowledge/code-foundation/function-design.md)
- [Source-code layout for reading](../../knowledge/code-foundation/source-code-layout.md)
- [Exhaustive branching over finite variants](../../knowledge/code-foundation/exhaustive-branching.md)
- [Failure signals and handling in code](../../knowledge/code-foundation/failure-signals-and-handling.md)
- [Module responsibility and interfaces](../../knowledge/code-foundation/module-responsibility-and-interfaces.md)

## Conditional required-reading packages

### Components and composition

When planning, evaluating, or restructuring software components and their
composition, or directly learning or explaining that subject, read these
complete documents:

- [Module responsibility and interfaces](../../knowledge/code-foundation/module-responsibility-and-interfaces.md)
- [Defensive scope and boundary ownership](../../knowledge/software-design/defensive-scope-and-boundary-ownership.md)
- [Application composition](../../knowledge/software-design/application-composition.md)

### Features and externally observable operations

When developing or maintaining a user feature, API, externally observable
operation, or background task, or directly learning or explaining their failure
and recovery behavior, read these complete documents:

- [Failure and recovery in externally observable operations](../../knowledge/software-design/operation-failure-and-recovery.md)
- [Communicating failures to users and API consumers](../../knowledge/software-design/user-facing-failure-communication.md)
- [Diagnostic evidence for failed operations](../../knowledge/software-design/failure-diagnostic-evidence.md)

### Asynchronous and concurrent behavior

When working with asynchronous or concurrent behavior, or directly learning or
explaining its lifecycle and coordination, read these complete documents:

- [Cancellation of asynchronous operations](../../knowledge/software-design/asynchronous-operation-cancellation.md)
- [Shared-state concurrency](../../knowledge/software-design/shared-state-concurrency.md)
- [Admitting overlapping mutations](../../knowledge/software-design/overlapping-mutation-admission.md)

### Human authorization

When designing, implementing, testing, or reviewing an approval, consent,
confirmation, or preview-before-effect flow, or directly learning or explaining
software authorization by a human decision, read
[Human decisions that authorize software effects](../../knowledge/software-design/human-decision-authorization.md)
in full.

### Source-change comparisons

When designing, implementing, reviewing, or diagnosing a pull-request or
Git-revision comparison used by a script, workflow, review, or analysis, or
directly learning or explaining which revisions answer that comparison, read
[Git change-comparison
semantics](../../knowledge/git/change-comparison-semantics.md) in full.

### External commands

When calling command-line tools from code, migrating shell behavior into a
language runtime, or directly learning or explaining those choices and lookup
environments, read these complete documents:

- [Runtime APIs and external commands](../../knowledge/software-design/runtime-apis-and-external-commands.md)
- [Executable selection and PATH](../../knowledge/software-design/executable-selection-and-path.md)

### Local HTTP port allocation

When designing, implementing, reviewing, or diagnosing software or test
harnesses that choose, allocate, or migrate listening ports or port ranges for
local HTTP, HTTPS, or WebSocket services, or when directly learning or
explaining browser or WHATWG Fetch port blocking and local HTTP port-range
selection, read
[Local HTTP port allocation](../../knowledge/networking/local-http-port-allocation.md)
in full.

### Native programs from PowerShell

When developing, maintaining, reviewing, or diagnosing PowerShell code that
launches native programs, or directly learning or explaining how PowerShell
process-launch interfaces pass arguments, read
[Native-process arguments from PowerShell](../../knowledge/powershell/native-process-arguments.md)
in full.

### GitHub API permissions

When integrating with the GitHub API and choosing or diagnosing operation
permissions, or directly learning or explaining those permissions, read
[GitHub Actions permissions](../../knowledge/github-actions/permissions.md) in
full.

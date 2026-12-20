---
name: workflow-evaluate-library-adoption
description: Use when designing, implementing, or reviewing general-purpose technical capabilities or external integrations—or repeatedly patching edge cases in custom code—to evaluate built-in or mature package solutions first.
---

# Evaluate library adoption

## Recognize the adoption decision

1. Discover and follow instructions, Skills, requirements, dependency policy,
   supported environments, architectural decisions, and project-specific
   information from the active working directory. Treat this plugin's packaged
   Knowledge as supplemental guidance and follow the active-working-directory
   source when they conflict.
2. Identify general-purpose technical capabilities, host-framework mechanisms,
   and external integrations during design or proposal discussions, before
   implementing them, and during review. Include non-trivial test harnesses
   that mount, drive, or observe framework-managed components or lifecycles;
   pure logic, narrow self-contained trivial helpers, and isolated mocked unit
   tests needing no custom harness plumbing stay ceremony-free. Pause and
   reopen the choice when a helper grows to absorb external-specification
   details, platform/runtime quirks, or repeated edge-case patches (such as
   missed syntax, grammar, schema, or format cases).
3. Separate domain-owned logic and test expectations from the capability an
   established solution could supply. A client or SDK can qualify even when it
   targets one external platform. Surface the build-vs.-adopt choice to the
   decision owner before freezing packaging, zero-dependency, or no-install CI
   boundaries; those boundaries are part of the comparison, not its premise.
4. Record required behavior and distinguishing constraints, including
   host-runtime compatibility, performance, security, and operational limits.
   When the capability uses an external command or one is a candidate, read
   [Runtime APIs and external commands](../../knowledge/software-design/runtime-apis-and-external-commands.md)
   to assess the required semantics and command-boundary costs before selecting
   a solution.
5. In read-only code review, apply the comparison and verification criteria
   without mutating the repository or mandating an unapproved dependency.
   Follow [Review-mode application](references/investigation-and-comparison.md#review-mode-application)
   for online verification and offline no-fabrication boundaries.

Finish this step when the technical capability and its project-specific
constraints are explicit.

## Investigate established solutions and decide

Read [Investigation and candidate comparison](references/investigation-and-comparison.md)
before searching or recommending options, and apply its ordered investigation,
installed-version verification, security, and total-ownership-cost criteria:

1. **Check already-available candidates first:** Evaluate built-in host
   framework/plugin-runtime APIs and declarative capabilities, language standard
   library and platform APIs, and directly declared installed mature packages
   (never promoting transitive-only packages into this fast path) against
   current versioned evidence and installed-host compatibility before
   searching external packages or writing custom machinery.
2. **Broaden and compare when no already-available option fits:** Inspect
   official SDKs and mature ecosystem packages, verifying version support,
   host compatibility (probing the installed host directly when documentation
   leaves support or parity uncertain rather than relying on memory), supply-chain
   admission criteria, and total ownership cost against custom code.
3. **Gate dependency additions and local substitutes:**
   - When an already-available host runtime API, standard-library/platform API,
     or qualifying directly declared package fits without altering an
     external contract or crossing outside the task's authorized scope, select
     its supported interface without adding a dependency.
   - Otherwise, present the broader comparison (material options, evidence,
     tradeoffs, and a recommendation) to the user before adding a dependency or
     implementing or continuing a local substitute. When neither the user nor
     the active project's governing policy has already selected the approach,
     ask the user to choose and stop at that boundary. A request for the
     capability itself does not implicitly choose custom implementation. Choose
     custom implementation only when investigated options do not fit, or the
     user explicitly selects it after seeing the comparison.
   - Reopen this decision using current evidence—independent of work or patch
     rounds already spent—whenever a stronger established option appears or
     repeated edge-case patching prompts re-checking built-in or library
     alternatives.

## Continue with the selected approach

After selecting a suitable already-available or external solution, or reaching
an explicit custom-implementation choice, read
[Defensive scope and boundary ownership](../../knowledge/software-design/defensive-scope-and-boundary-ownership.md)
(and
[Module responsibility and interfaces](../../knowledge/code-foundation/module-responsibility-and-interfaces.md)
when evaluating seam placement, interface exposure, or caller leverage) when the
selected approach uses or proposes an adapter, requires deciding whether one is
justified, or must place validation, compatibility, migration, trust,
presentation, or other policy between a host or external solution and project
code. Then return the approach and its evidence to the original task:

- When an established solution is selected, use its supported interface and
  apply the loaded module-responsibility guidance to the adapter decision and
  any resulting adapter or surrounding project policy.
- When custom implementation is selected, record why the investigated options
  did not meet the constraints or record the user's explicit choice, then keep
  the owned surface limited to the required capability.

Finish when the selected approach, supporting evidence, selection basis, and
any maintenance responsibility accepted by the choice are explicit.

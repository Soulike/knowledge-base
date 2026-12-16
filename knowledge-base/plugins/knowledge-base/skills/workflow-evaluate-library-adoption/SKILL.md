---
name: workflow-evaluate-library-adoption
description: Use before implementing or extending reusable technical mechanisms, custom host-plugin or harness helpers, or external integrations—or when repeatedly patching edge cases in custom helpers—to check host-runtime, stdlib, or package solutions first.
---

# Evaluate library adoption

## Recognize the adoption decision

1. Discover and follow instructions, Skills, requirements, dependency policy,
   supported environments, architectural decisions, and project-specific
   information from the active working directory. Treat this plugin's packaged
   Knowledge as supplemental guidance and follow the active-working-directory
   source when they conflict.
2. Identify any reusable technical mechanism, host-framework capability, or
   external-system integration in the requested work before implementing it
   (including parsing or validating structured or standard formats where an
   established parser may already fit). Reusable mechanisms include non-trivial
   test infrastructure or test harnesses (such as libraries that mount, drive,
   or observe framework-managed components, lifecycles, or protocol
   interactions) alongside runtime and host-extension capabilities, scoped to the
   active project's appropriate dependency group and policy. Pure logic or
   isolated mocked unit tests that require no custom harness plumbing do not
   trigger test-library adoption.
   Pause custom work at the adoption boundary whenever implementation reveals a
   qualifying mechanism or integration—or when review or bugfix iterations
   repeatedly patch additional edge cases (such as missed syntax, grammar,
   schema, or format cases) into the same custom helper.
3. Separate product-specific behavior or test expectations from the technical
   capability that an established solution could supply. A client or SDK can
   qualify even when it targets one external platform. Keep business rules and
   owned test contracts under project ownership while evaluating established
   solutions for the integration or reusable mechanism.
4. Record the required behavior and the constraints that can distinguish a
   suitable solution, including host-runtime compatibility, performance,
   security, and operational limits that matter to the task. When the
   capability uses an external command or an external command is a candidate,
   read
   [Runtime APIs and external commands](../../knowledge/software-design/runtime-apis-and-external-commands.md)
   to assess the required semantics and command-boundary costs before selecting
   a solution.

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

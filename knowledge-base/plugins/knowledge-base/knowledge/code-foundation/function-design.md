# Understandable function interfaces and decomposition

## Scope

This document defines language-independent heuristics and failure traps for
function interfaces, parameter roles, observable effects, extraction
boundaries, and structural decomposition.

## When to update

Update this document when API, refactoring, or maintenance evidence changes how
function abstraction levels, parameter design, observable effects, extraction
boundaries, or decomposition affect comprehension and safe modification.

## Keep one task visible

Express one coherent task per function at a consistent **Single Level of
Abstraction** matching caller needs—steps explaining one operation, not one
statement; separate independent decisions callers need to reuse or change
independently. Extract a helper only when naming a coherent detail lets readers
understand the caller without reading the helper body (skip extractions that
merely move lines or replace an obvious expression with an equally long name),
ordering helpers so the main task reads first.

Treat line count, nesting depth, and section-label comments as inspection
prompts, not split mandates; a longer linear calculation can beat fragmented
tiny wrappers scattering data flow. Use guard clauses and early returns only
when they clarify the valid path while preserving cleanup and required effects.

## Make inputs and outputs explain the call

Evaluate parameters by caller roles and relationships, not a fixed count cap:

- Group parameters into a named value only for a cohesive concept; reject
  unrelated option bags that merely hide complexity.
- Disambiguate similar positional parameters via labels, named options, or API
  structure.
- Return transformation results; use in-place argument mutation only when the
  contract and call site make mutation explicit.
- Keep dependencies and per-call inputs explicit;
  [module state lifetime](module-responsibility-and-interfaces.md#diagnose-cohesion-before-splitting)
  determines when shared fields are justified.
- Judge variadic parameters by role clarity: a homogeneous collection,
  explicitly typed rest tuple, or forwarded argument list keeps caller roles
  clear, whereas packing unrelated positional roles behind one variadic list
  hides interface complexity.

Distinguish a genuine boolean value (enabling a setting) from a mode-selecting
**Flag Argument**. When a boolean chooses between distinct caller-selected
operations, expose explicitly named operations (sharing internal
implementation) or a named mode; keep one operation when the caller supplies a
real boolean value or lacks policy authority.

## Make observable effects deliberate

Follow **Command-Query Separation** by default: queries answer without
observable state changes (safe to repeat, reorder, or place in conditions), and
commands mutate explicitly. Concealed mutation on an owning object breaks
caller expectations just like mutating an argument.

Two deliberate exceptions apply:

- **Combined command-and-return contracts** (e.g., popping the next queue item)
  when the contract explicitly promises both mutation and returned value.
- **Atomic check-and-act operations** when concurrent execution can alter state
  between check and mutation (TOCTOU race); keep both indivisible under a real
  synchronization guarantee—a combined function name alone is not atomic.

## Consolidate repeated meaning at its owner

Extract a shared helper only when repeated code expresses one domain rule with
a shared reason to change;
[Module responsibility](module-responsibility-and-interfaces.md#organize-a-module-around-owned-meaning)
owns that distinction. Keep syntactically matching calculations with
independent policies separate.

Weigh net abstraction burden (helper, signature/option types, call sites, and
indirection) against removed duplication. When unifying divergent callers
requires mode flags, sparse option bags, or caller-specific branching, keep
callers separate or extract only the unconditional shared core. When an
existing helper has accumulated caller-specific flags and branches, unwind that
**Wrong Abstraction** by inlining it into callers, trimming unused branches per
caller, and deleting the obsolete helper before deciding whether a simpler
shared core remains—never layer another flag or branch onto it.

Repeated dispatch over one discriminator can warrant co-locating variant
behavior without mandating subclasses. A variant set is statically closed only
when language and versioning contracts rule out unnamed variants and tooling
enumerates every case (having seen a fixed list so far does not make it
closed). Validate unchecked inputs before treating them as the closed type, and
use [exhaustive branching](exhaustive-branching.md) when closed; choose the
abstraction from the contract and axis of change, not syntax dogma.

## Separate normal work from failure handling when it helps

Keep the normal sequence recognizable and extract substantial recovery or
translation helpers when clearer. Failure contracts—not formatting dogma
(whole-function `try` blocks, or exceptions vs. result types)—govern
propagation and handling. Preserve promised outcomes and recovery across
extractions:
[handle a failure where a meaningful response is owned](failure-signals-and-handling.md#handle-a-failure-where-a-meaningful-response-is-owned),
since logging alone does not satisfy a failure contract and earlier effects may
survive a later failure.

## Refine structure without changing the promised behavior

Refine function structure both after initial drafting and during iterative
fixes or multi-round revisions: when added branches, parameters, guards, or
workarounds leave a modified function repetitive, deeply nested, or convoluted,
reorganize, consolidate, inline, or split within authorized scope and verify
representative call sites (a tidy body can still hide a confusing interface).
Preserve results, effects, ordering, failures, and resource lifetimes across
authorized functions and callers, and reassess test protection when a refactor
shifts implementation or enforcement to another owner, following
[Reassess tests after ownership shifts](../software-testing/test-coverage-obligations.md#reassess-tests-after-ownership-shifts).

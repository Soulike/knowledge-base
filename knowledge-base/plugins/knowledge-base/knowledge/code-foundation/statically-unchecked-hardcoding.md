# Statically unchecked hardcoding

## Scope

This document defines how to recognize, evaluate, and prevent statically
unchecked hardcoding in code, scripts, automation, configuration, and tests—
where volatile external or cross-boundary facts are embedded as plain literals,
implicit orderings, or copied inventories whose breakage passes compilers, type
checkers, and ordinary linters silently. It covers distinguishing authoritative
definitions from secondary copies, judging whether upstream changes remain
detectable, and shifting unchecked literal coupling leftward into static
bindings, generated or mechanically verified artifacts, runtime discovery or
injection, or fail-fast boundary parsing.

## When to update

Update this document when evidence from production regressions, build or
automation drift, test-oracle failures, or language and tooling capabilities
changes the classification of statically unchecked literal coupling, the
boundary between legitimate literals and silent-drift copies, or the
shift-left mechanisms that prevent silent breakage.

## Recognize statically unchecked literal coupling

A compiler or type checker verifies symbols and types inside one language's
checked graph. It cannot verify whether a raw string, ordered array, or copied
key still matches a filesystem path, another module's directory layout, a
workflow's stage sequence, an external schema's field names, or an automation
pipeline's target inventory. When a consumer hardcodes such a volatile
out-of-band fact as an ordinary literal, renaming, moving, reordering, adding,
or removing the owning source leaves static checks green and turns an ordinary
refactor into a silent runtime, operational, or coverage defect.

Evaluate literal coupling across six recurring blind spots whenever writing or
changing code, scripts, build pipelines, or tests:

- **Filesystem and repository layout literals:** Hardcoded relative traversals
  (`../..`), absolute paths, working-directory-relative asset or fixture paths,
  cross-package source paths, and unverified directory globs embedded in
  consumers instead of resolved through module/package boundaries, injected
  roots, or authoritative manifests.
- **Procedural steps, ordering, and command orchestration:** Hardcoded arrays
  of stage names, pipeline steps, positional indices (`parts[2]`), subcommand
  chains, or job/step identifiers duplicated in callers, build scripts, or CI
  workflows rather than derived from a shared registry, typed contract, or
  declared entrypoint.
- **Stringly-typed cross-boundary contracts:** Raw route templates, scattered
  environment-variable or config keys accessed deep inside business logic,
  unvalidated JSON/YAML/database field strings, or raw event, tool, plugin, and
  selector names decoupled from an owning schema or typed contract.
- **Secondary snapshot copies and repeated inventories:** Lists of supported
  commands, flags, fields, file targets, roles, plugins, or options hand-copied
  from another authoritative file into local arrays, maps, or allowlists, so
  adding or renaming an entry upstream leaves the consumer silently stale or
  incomplete.
- **Mirrored test snapshots and internal-layout assertions:** Tests that copy
  the same upstream path table, step list, or key inventory as production code
  (keeping both green when the upstream authority drifts), or that assert
  private file layouts, exact internal step sequences, fixed ports, or host
  paths instead of observable contracts.
- **Implicit host and environment assumptions:** Hardcoded OS paths (`/tmp`,
  drive letters), fixed binary locations, literal default branch names,
  hardcoded runner directories, or fixed locale and timezone assumptions
  embedded inside portable code or automation.

## Separate silent-drift hardcoding from legitimate literals

Not every literal is a defect. Treating all strings, paths, or arrays as
forbidden "magic values" creates pointless indirection while missing real
cross-boundary drift. Evaluate any literal or implicit sequence with three
questions:

1. **Authoritative ownership:** Is this location the single authoritative
   definition of the value (such as a schema declaration, a package manifest, a
   route table, or an isolated external-protocol adapter), or is it a secondary
   reference or copy of a volatile fact owned elsewhere? Authoritative
   definitions belong where their owning contract lives.
2. **Break-on-drift visibility:** If the referenced path, layout, step order,
   key, or upstream inventory legitimately changes tomorrow (renamed, moved,
   reordered, added, or removed), will an existing compiler, type checker,
   deterministic build or lint check, or contract test fail deterministically?
   When everything stays green—or falls into a silent fallback such as an empty
   glob exiting `0` or a default value masking a missing key—the literal creates
   a silent-drift hazard.
3. **Necessity and containment:** When an external boundary cannot share static
   types or discovery metadata (for example, an external wire header, CLI
   entrypoint name, or fixed bootstrap manifest filename), keep the literal
   explicit once at the narrowest owning adapter or bootstrap boundary rather
   than repeating it across callers.

A literal that is the sole authoritative definition, a bounded external
protocol entrypoint at its owning adapter, a reference protected by an active
deterministic check, or a self-contained illustrative test input is legitimate.
A secondary copy or unchecked consumer literal that stays green on upstream
drift is a defect whenever a clearer binding or guard is available within
scope.

## Shift unchecked coupling leftward

Choose the highest practical mechanism on this ladder so drift fails at compile
time, build time, or startup rather than silently during execution:

| Priority | Mechanism                                               | When to use                                                                                                                             | Typical shift-left techniques                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| -------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **L1**   | **Static symbol and module-resolution binding**         | The producer and consumer live in the same language, workspace, or build graph.                                                         | Shared imports and typed exports; package entrypoints, static module or JSON imports, bundler-checked asset imports, or compile-time file inclusion; typed unions or constants exported by the owner.                                                                                                                                                                                                                                                                   |
| **L2**   | **Authoritative schema, generation, and sync gates**    | Two artifacts cross language, format, or tool boundaries (code ↔ schema, code ↔ CI, docs ↔ code, manifest ↔ runtime).                   | Schema-first type and validator generation (JSON Schema, OpenAPI, IDL); deriving secondary files from one manifest with a zero-drift CI check; custom AST lint rules forbidding raw paths, bare env lookups, or regex scraping of structured files.                                                                                                                                                                                                                     |
| **L3**   | **Explicit runtime discovery and dependency injection** | The set of targets, plugins, steps, or paths is open or varies by environment, checkout, or deployment.                                 | Convention- or manifest-based discovery instead of hand-maintained target lists; passing resolved roots, registries, or step definitions through constructors or parameters rather than hardcoding globals inside operations.                                                                                                                                                                                                                                           |
| **L4**   | **Fail-fast boundary parsing and contract checks**      | An external boundary cannot be verified statically or generated at build time (env vars, external configs, remote APIs, external CLIs). | Parse all required environment, config, and path inputs once at startup or the owning boundary into validated domain types, failing loudly on missing required inputs, values invalid under the governing contract (rejecting empty values when that contract forbids them), and unmatched targets (no silent empty-glob `0` exits or defaulting away missing contract keys); protect cross-service assumptions with consumer-driven contract or drift-sensitive tests. |

Apply the lightest level that actually closes the silent-drift window. Do not
add code generation or a custom lint rule when a plain shared import (L1) or a
parameter (L3) eliminates the literal directly. Conversely, when a project
relies on cross-artifact conventions that compilers cannot inspect—such as
documentation links, directory inventories, or multi-step automation gates—pair
the convention with an automated build-time synchronization check (L2) or an
unconditional fail-fast startup check (L4) so drift cannot pass unnoticed.
Similarly, module-relative runtime URL resolution (such as `import.meta.url`)
eliminates working-directory (`cwd`) coupling without verifying target file
existence statically; pair it with an L2 build-time check or an L4 startup
fail-fast load when drift must not pass silently.

## Keep tests and automation resilient to drift

Automation scripts and tests frequently suffer from the same unchecked literals
as production code, with two amplified failure modes:

- **Empty or partial silent passes in automation:** A build script, linter
  wrapper, or CI step that hardcodes a target list or glob can silently stop
  checking renamed or newly added files while exiting `0`. Derive targets from
  the authoritative manifest or convention-based discovery, and fail closed
  when an expected target set resolves to empty or omits registered entries.
- **Mirrored hardcoding between production and tests:** When both production
  code and a test independently copy the same upstream path list, step order,
  or field inventory, a local edit to production fails the test—creating the
  illusion of protection—yet an upstream rename or addition leaves both green
  while production breaks. Anchor tests to observable contracts, shared
  authoritative schemas, or independent contract fixtures, and keep internal
  file layouts and private step sequences out of test assertions so permitted
  refactors do not shatter the suite.

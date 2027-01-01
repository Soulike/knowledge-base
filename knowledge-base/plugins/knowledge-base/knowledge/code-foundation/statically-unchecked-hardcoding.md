# Statically unchecked hardcoding

## Scope

This document defines how to distinguish authoritative literals from statically
unchecked silent-drift coupling in code, scripts, automation, configuration,
and tests, and how to pick the lightest shift-left binding or fail-fast check
that makes upstream changes detectable.

## When to update

Update this document when regressions, automation drift, mirrored-snapshot
failures, or tooling capabilities change how silent-drift hardcoding is
classified, separated from legitimate literals, or prevented.

## Recognize statically unchecked literal coupling

Compilers and type checkers verify one language's symbol graph, not raw
strings, ordered arrays, or copied keys referring to filesystem paths,
directory layouts, stage sequences, external schemas, or automation target
inventories. Upstream renames, moves, reorderings, additions, or removals
leave static checks green and turn routine refactors into silent runtime,
operational, or coverage defects.

Six recurring blind spots across code, scripts, pipelines, and tests:

- **Filesystem and layout literals:** relative traversals (`../..`), absolute
  or `cwd`-relative asset/fixture paths, cross-package source paths, unverified
  globs.
- **Orchestration and ordering:** duplicated stage/step arrays, positional
  indices (`parts[2]`), subcommand chains, CI job/step IDs.
- **Stringly-typed cross-boundary contracts:** raw route templates, scattered
  env/config keys in business logic, unvalidated JSON/YAML/DB field strings,
  raw event, tool, plugin, or selector names.
- **Secondary copied inventories:** hand-copied lists of commands, flags,
  fields, targets, roles, plugins, or options drifting from their owning file.
- **Mirrored test snapshots and internal-layout assertions:** tests duplicating
  production's copied inventory or asserting private file layouts, internal
  step order, fixed ports, or host paths.
- **Implicit host/environment assumptions:** `/tmp`, drive letters, fixed
  binary paths, literal default branch names, runner directories, fixed
  locale/timezone.

## Separate silent-drift hardcoding from legitimate literals

Banning every literal as a "magic value" adds indirection without catching real
drift. Judge each literal or sequence by three tests:

1. **Authoritative ownership:** Single authoritative definition (schema,
   package manifest, route table, isolated protocol adapter) vs. secondary copy
   of an elsewhere-owned volatile fact.
2. **Break-on-drift visibility:** On upstream rename, move, reorder, addition,
   or removal, does a compiler, type checker, deterministic build/lint check,
   or contract test fail loudly—or stay green (including silent fallbacks like
   an empty glob exiting `0` or a default masking a missing key)?
3. **Necessity and containment:** When an external boundary shares no static
   types or discovery metadata (wire header, CLI entrypoint, fixed bootstrap
   manifest filename), keep the literal once at the narrowest owning adapter or
   bootstrap boundary.

Sole authoritative definitions, bounded adapter entrypoints, deterministically
checked references, and self-contained illustrative test inputs are legitimate;
secondary copies and unchecked literals staying green on upstream drift are
defects whenever a clearer binding or guard is in scope.

## Shift unchecked coupling leftward

Choose the highest practical—and lightest effective—level closing the drift
window (omit codegen or custom lint when an L1 import or L3 parameter removes
the literal directly):

- **L1 — Static symbol and module binding** (same language/workspace/build
  graph): shared typed imports/exports, package entrypoints, static
  module/JSON/asset imports, compile-time inclusion, owner-exported typed
  unions/constants.
- **L2 — Authoritative schema, generation, and sync gates** (cross-language,
  format, or tool seams: code↔schema, code↔CI, docs↔code, manifest↔runtime):
  schema-first type/validator generation (JSON Schema, OpenAPI, IDL),
  manifest-derived artifacts with zero-drift CI checks, custom AST lint rules
  forbidding raw paths, bare env lookups, or regex scraping.
- **L3 — Explicit runtime discovery and dependency injection** (open or
  environment-varying target/plugin/step/path sets): convention- or
  manifest-based discovery; injecting resolved roots, registries, or step
  definitions via constructors or parameters.
- **L4 — Fail-fast boundary parsing and contract checks** (unverifiable
  external boundaries: env vars, external configs, remote APIs, CLIs): parse
  required inputs once at startup or the owning boundary into validated domain
  types, failing loudly on missing required inputs, contract-invalid values
  (including forbidden empty values), and unmatched targets; protect
  cross-service assumptions with contract or drift-sensitive tests.

**Traps:** pair cross-artifact conventions invisible to compilers (doc links,
directory inventories, automation gates) with L2 build-time sync checks or L4
unconditional startup fail-fast checks. Module-relative runtime URL resolution
(such as `import.meta.url`) removes `cwd` coupling without statically verifying
target existence—pair it with an L2 build check or L4 startup fail-fast load
when drift cannot pass silently.

## Keep tests and automation resilient to drift

- **Silent empty/partial automation passes:** Hardcoded target lists or globs
  stop checking renamed or added files while exiting `0`. Derive targets from
  authoritative manifests or convention discovery and fail closed when expected
  targets resolve empty or omit registered entries.
- **Mirrored production/test hardcoding:** Independent copies make local
  production edits fail tests while upstream renames or additions leave both
  green. Bind production and tests to an authoritative schema or independent
  contract fixture so upstream drift fails visibly.

# Contracts and compatibility checklist

Evaluate whether public, cross-process, persisted, and tool/protocol interfaces
remain clear, consistent, backward- and forward-compatible where expected, and
safe to evolve across versions.

## What to inspect

- **Comparison-base contracts, callers, and change authorization:** Compare
  each changed public, cross-process, persisted, or protocol interface against
  its comparison-base definition and known consumers, and inspect accepted
  ADRs, specifications, or major-version migration plans to verify whether any
  breaking change is explicitly authorized.
- **External API, CLI, configuration, and serialization surfaces:** Inspect
  HTTP/RPC routes, exported functions and types, status codes, pagination and
  filtering, CLI flags, environment variables, config schemas, precedence
  rules, exit codes, machine-readable stdout/stderr formats, defaults,
  JSON/YAML/binary wire payloads, persisted artifacts, and storage migrations
  (including expand-contract mixed-version reads and writes).
- **Error boundaries and LLM/MCP tool contracts:** Inspect exported error
  types, machine-readable error identifiers, authoritative validation
  boundaries, and MCP server or LLM tool definitions (JSON schemas, runtime
  argument validation, structured outputs, error payloads, capability
  boundaries, and host/client contract assumptions).

## Defect signals

- **Breaking API, CLI, or wire regressions:** Removed, renamed, or tightened
  exported symbols, routes, fields, CLI flags, environment variables, exit
  codes, or machine-readable stdout/stderr formats; subtle behavioral shifts
  masked behind identical signatures; and altered pagination, filtering, or
  versioned contract semantics without authorized versioning.
- **Unsafe schema, default, and migration transitions:** Optional fields turned
  required or required fields removed without expand-contract staging; narrowed
  enums or unions breaking older readers or writers; migrations risking
  irreversible data loss or mixed-version read/write failures; silent default
  or precedence shifts; and missing fail-closed validation silently coercing
  unknown, empty, or contradictory inputs.
- **Weak error contracts and tool-schema drift:** Caller errors conflated with
  internal failures; missing or unstable machine-readable error identifiers
  forcing consumers to parse mutable or localizable error messages; validation
  placed downstream of the authoritative boundary; tool JSON schemas missing
  types, constraints, or required fields; runtime argument validation diverging
  from declared schemas; unstructured or inconsistent tool outputs or error
  payloads; and undocumented host/client contract assumptions.

## Severity calibration

- **`High` (blocking):** Unauthorized breaking changes to public APIs, exported
  interfaces, CLI flags/exit codes/machine-readable outputs, config or wire
  schemas, or persisted data formats; breaking behavioral changes masked by
  identical signatures; and irreversible or mixed-version-incompatible
  migrations risking data loss or failed rollouts.
- **`Medium` (blocking):** Verified contract ambiguities, inconsistent defaults
  or precedence rules, or missing fail-closed validation coercing invalid
  inputs; inconsistent error semantics or missing stable machine-readable error
  identifiers; LLM tool or MCP schema/validation gaps or incomplete structured
  output and error contracts; and authorized breaking changes omitting
  migration steps or compatibility shims required by their governing ADR or
  migration plan.
- **`Low` (optional):** Non-breaking additive naming, schema-description, or
  ergonomics improvements on an already-compatible, unambiguous, properly
  validated contract.

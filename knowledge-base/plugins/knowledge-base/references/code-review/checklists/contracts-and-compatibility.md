# Contracts and compatibility checklist

Evaluate whether public, cross-process, persisted, and tool/protocol interfaces
remain clear, consistent, compatible where expected, and safe to evolve.

## What to inspect

- Check in-scope public API, CLI, config, wire, persisted, migration, error,
  and LLM/MCP tool interfaces against their contracts and live callers.
  For changed interfaces, compare against the comparison-base definition
  and check accepted ADRs, specs, or major-version migration plans for
  explicit authorization to break compatibility. For present-state
  interfaces, verify current behavior against published guarantees,
  supported consumers, and persisted-state obligations before proposing a fix.

## Defect signals

- **Breaking API, CLI, or wire shifts:** Removed, renamed, or tightened routes,
  exported symbols/types, return shapes, status codes, pagination/filtering,
  CLI flags, env vars, exit codes, or machine-readable stdout/stderr formats;
  subtle behavioral shifts behind identical signatures.
- **Unsafe schema, default, and migration transitions:** Optional fields made
  required or required fields removed without expand-contract staging; narrowed
  enums/unions; irreversible data-loss or mixed-version migration failures;
  silent default/precedence shifts; or missing fail-closed validation coercing
  unknown, empty, or contradictory inputs.
- **Error and tool-schema gaps:** Caller vs. internal error conflation; missing
  or unstable machine-readable error identifiers forcing message parsing;
  validation downstream of the authoritative boundary; LLM/MCP tool JSON
  schemas diverging from runtime validation or missing types/constraints/
  required fields; unstructured tool outputs/errors; or undocumented
  host/client assumptions.

## Severity calibration

- **`High` (blocking):** Unauthorized breaking public API, exported interface,
  CLI, config, wire, or persisted-format changes (including signature-preserving
  behavioral breaks), live violations of published external contracts, or
  irreversible/mixed-version-incompatible migrations.
- **`Medium` (blocking):** Verified contract ambiguities, inconsistent
  defaults/precedence, missing fail-closed validation, inconsistent error
  semantics or unstable error identifiers, LLM/MCP tool schema/validation/output
  gaps, or authorized breaks omitting ADR-required migration steps or shims.
- **`Low` (optional):** Non-breaking additive naming, schema-description, or
  ergonomics improvements on an already-compatible, validated contract.

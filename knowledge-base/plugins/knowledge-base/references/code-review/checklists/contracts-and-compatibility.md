# Contracts and compatibility checklist

Evaluate whether public, cross-process, persisted, and tool/protocol interfaces
remain clear, consistent, backward- and forward-compatible where expected, and
safe to evolve across versions.

## Focus areas

- **Public API and exported interface compatibility:** Detect breaking changes
  to HTTP/RPC routes, exported functions/types, return shapes, status codes,
  pagination/filtering semantics, and versioned contracts, including subtle
  behavioral changes masked by identical signatures.
- **CLI, configuration, and defaults:** Check flags, environment variables,
  config file schemas, precedence rules, exit codes, machine-readable
  stdout/stderr formats, default values, and fail-closed validation of unknown,
  empty, or contradictory inputs.
- **Serialization, schemas, and data migrations:** Inspect JSON/YAML/binary
  wire formats, persisted artifacts, database/storage migrations, enum and
  union evolution, optional-vs.-required field transitions, expand-contract
  compatibility during mixed-version reads/writes, and irreversible data loss.
- **Error semantics and boundary ownership:** Verify that error types, codes,
  and rejection boundaries match caller expectations, distinguish caller error
  from internal failure, expose stable machine-readable identifiers rather than
  requiring callers to parse mutable or localizable error messages, and place
  validation at the authoritative boundary rather than silently coercing
  invalid inputs.
- **LLM tool and MCP contracts:** Review MCP server interfaces, tool
  definitions, JSON schemas, argument validation, structured outputs, error
  payloads, capability boundaries, and host/client contract assumptions.

## Evidence and verification bar

- Identify the exact contract surface (exported symbol, endpoint, CLI option,
  config field, persisted record, or tool schema), the affected consumer or
  existing caller, and the concrete baseline-to-candidate mismatch or
  incompatibility.
- Verify whether an apparent breaking change is explicitly authorized by an
  accepted ADR, specification, or major-version migration plan in the
  repository before grading its severity.

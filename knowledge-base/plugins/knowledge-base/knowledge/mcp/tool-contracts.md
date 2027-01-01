# Model Context Protocol tool contracts

## Scope

This document defines wire-level invariants, pessimistic defaults, and
compatibility traps for exposing tools on a Model Context Protocol (MCP) server
(see the
[MCP Tools specification (`2026-07-28`)](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)
for full protocol schemas). General model-facing tool design and SDK-specific
APIs fall outside its scope.

## When to update

Update this document when the Model Context Protocol specification revises
`tools/list`, `tools/call`, `Tool` or `ToolAnnotations` definitions,
`outputSchema` or `structuredContent` compatibility rules, `InputRequiredResult`,
transport-parameter annotations such as `x-mcp-header`, or tool error handling.

## Keep tool discovery deterministic and collision-aware

- **Capabilities:** Declare `tools`; set `listChanged: true` only when emitting
  `notifications/tools/list_changed`.
- **Deterministic order & cache stability:** Return identical `tools/list`
  order when unchanged (preserves client caches and LLM prompt-cache hits). Do
  not vary `tools/list` per connection or prior-request state; per-request
  authorization filtering is permitted.
- **Names and single-server scope:** Valid names are 1–128 case-sensitive
  `[A-Za-z0-9_.-]` ASCII characters (no spaces/commas). Uniqueness holds only
  within one server, aggregating clients often prefix across servers, and
  `serverInfo.name` is not globally unique—keep names around domain resource
  and action without redundant server branding.

## Write strict JSON Schema input contracts

Tool arguments are root `type: "object"` JSON, defaulting to JSON Schema
2020-12 unless `$schema` specifies another dialect:

- **Parameterless tools:** Use
  `{ "type": "object", "additionalProperties": false }`—bare
  `{ "type": "object" }` admits unexpected properties.
- **Composed schemas (`oneOf`/`anyOf`/`allOf`/`if`/`then`/`else`):** Place
  shared property definitions at the root when branches vary only `required`;
  keep discriminating type/value constraints inside branches. `x-mcp-header`
  applies only to properties statically reachable from the schema root.
- **`x-mcp-header` security and drop trap:** Mirrors arguments into
  `Mcp-Param-{name}` HTTP headers visible to Streamable HTTP intermediaries—never
  tag secrets, API keys, tokens, or personal data. Values failing HTTP token
  syntax or primitive-type rules cause compliant clients to exclude the entire
  tool from `tools/list`.

## Separate client hints (`ToolAnnotations`) from model guidance

- **Model prompt surface:** `description`, `inputSchema` parameter
  descriptions, and `outputSchema` field descriptions steer the LLM; apply
  [model-facing descriptions](../agents/tool-interface-design.md#write-descriptions-to-route-and-onboard-the-model)
  for intent, boundaries, and missing capabilities.
- **Client UI and policy hints:** `title` (display precedence:
  `title` → `annotations.title` → `name`) and
  [`ToolAnnotations`](https://blog.modelcontextprotocol.io/posts/2026-03-16-tool-annotations/)
  (`annotations`) inform host UIs, confirmations, and policy engines, and are
  **not guaranteed to reach the model prompt**.

Set `ToolAnnotations` explicitly—MCP defaults are pessimistic:

| Annotation        | Omitted default | Meaning when set                                                                      |
| ----------------- | --------------- | ------------------------------------------------------------------------------------- |
| `readOnlyHint`    | `false`         | `true` when the tool does not modify its environment.                                 |
| `destructiveHint` | `true`          | Meaningful only when `readOnlyHint: false`; set `false` for additive-only writes.     |
| `idempotentHint`  | `false`         | Meaningful only when `readOnlyHint: false`; set `true` only if repeats add no effect. |
| `openWorldHint`   | `true`          | `false` when limited to a closed internal domain.                                     |

**Hard gate:** Annotations from untrusted servers are untrusted hints, never an
authorization or security boundary. Enforce access control, input validation,
rate limits, and output sanitization server-side.

## Return structured and backwards-compatible results

- **`outputSchema` + `structuredContent` + `TextContent`:** Declaring
  `outputSchema` requires returning conforming `structuredContent`
  (server-produced JSON, unrelated to LLM constrained-decoding structured
  outputs). For backwards compatibility with `content`-only clients, tools
  returning `structuredContent` should also include a `TextContent` block in
  `content` (serialized JSON or concise equivalent, without boilerplate
  wrappers).
- **Bound `content` and `structuredContent` together:** When declaring
  `outputSchema`, apply
  [model-facing payload bounds](../agents/tool-interface-design.md#return-high-signal-context-efficient-payloads)
  to both representations while keeping `structuredContent` schema-valid: slice
  arrays or truncate strings in place before serializing/rendering
  `TextContent`, preserve schema-compatible types with no undeclared truncation
  fields, and place truncation notices in `content` (concise text or a separate
  `TextContent` block so serialized-JSON `TextContent` stays valid JSON) unless
  `outputSchema` declares metadata fields for them.
- **Document scales on `outputSchema`:** State units, score ranges, and legacy
  sentinels directly on `outputSchema` properties.
- **Deferred fetch and mid-call elicitation:** Prefer `resource_link` over
  inlining oversized or subscribable payloads in `content` when clients can
  fetch or subscribe on demand. For interactive mid-call user input (login,
  confirmation), return `InputRequiredResult`
  (`resultType: "input_required"`) rather than failing prematurely.

## Manage stateful handles across stateless calls

MCP has no protocol session binding consecutive `tools/call` requests. For
multi-step workflows (carts, transactions, browser sessions), return an opaque
handle from a creation tool and require it on follow-up calls:

- Keep handles opaque so callers and models cannot parse or guess internals.
- Enforce caller authorization on every handle-accepting call, or issue
  high-entropy bounded-lifetime bearer handles when unauthenticated.
- Document retention and expiration in the creation tool's `description`, and
  return an actionable `isError: true` error when unknown or expired so the
  model creates a fresh handle.

## Separate protocol errors from tool execution errors

- **JSON-RPC protocol `error`:** Structural or transport faults the model
  cannot fix by editing arguments—unknown tool, malformed `CallToolRequest`
  failing protocol schema, unsupported capability, or unexpected server fault.
  Clients are **not required** to surface these to the model.
- **Tool execution error (`CallToolResult` with `isError: true`):** Execution
  failures the model should see—invalid argument semantics (past date, bad
  query filter), business-rule rejections, expired handles, and upstream API
  failures. Clients should pass `isError: true` results to the model; provide
  [actionable recovery guidance](../agents/tool-interface-design.md#return-actionable-honest-tool-execution-errors)
  for resolvable failures and clear stopping guidance for terminal ones.

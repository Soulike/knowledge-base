# Model Context Protocol server architecture

## Scope

This document defines runtime boundaries, transport lifecycles, SDK isolation,
and in-process protocol test seams for Node.js/TypeScript Model Context
Protocol (MCP) servers using `@modelcontextprotocol/server` (v2) or
`@modelcontextprotocol/sdk` (v1). General application-composition theory and
model-facing tool copy rules belong to their owning documents.

## When to update

Update this document when official MCP TypeScript SDKs
(`@modelcontextprotocol/server` or `@modelcontextprotocol/sdk`), MCP server
transport or session semantics, or Node.js process and cancellation APIs
change recommended server-factory lifecycles, entry-point guards, HTTP origin
or auth boundaries, or in-process testing seams.

## Architecture overview

Keep dependencies strictly one-way across four boundaries: guarded entry point
(`index.ts`/`http.ts`) → stateless `createServer(deps)` factory (`server.ts`) →
feature-sliced MCP tool/presenter adapters (`tools/`, `presenters/`) → pure
upstream domain clients (`services/`). Each boundary owns its specific
invariants below.

## Keep startup and transport in a guarded entry point

Following
[application composition](../software-design/application-composition.md#make-assembly-decisions-explicit),
keep `process.env`, CLI flags, version metadata, long-lived clients,
`SIGINT`/`SIGTERM` handlers, and transport binding in the startup boundary,
injecting config and clients rather than reading `process.env` inside handlers
or services:

- **Guard binary startup with `realpathSync`:** Compare
  `realpathSync(process.argv[1])` with
  `realpathSync(fileURLToPath(import.meta.url))` so imports from tests or HTTP
  wrappers stay side-effect-free while symlinked CLI bins (`npx`,
  `node_modules/.bin`) still launch.
- **Keep `stdout` pure under `stdio`:** `stdout` carries JSON-RPC frames
  exclusively; route all logs to `stderr` (`console.error`)—a single
  `console.log` corrupts the stream.
- **Enforce `Host`, `Origin`, and auth on Streamable HTTP:** Bind `127.0.0.1`
  by default and validate `Host`/`Origin` against DNS rebinding. On public
  interfaces, declare an explicit `allowedHosts` allowlist and attach
  bearer/OAuth verification middleware ahead of the MCP handler—`createMcpHandler`
  does not authenticate requests.

## Export a stateless `createServer(deps)` factory

Return a **fresh** `McpServer` on every `createServer(deps)` call, registering
tools, resources, and prompts inside and sourcing the advertised server version
from one authoritative module (`version.ts` or package metadata):

- **Lifecycle trap:** `serveStdio` calls `createServer` once per stdio
  connection, `2025`-era sessionful HTTP/SSE once per session, and `2026-07-28`
  sessionless Streamable HTTP (`createMcpHandler`) once per HTTP request (see
  [MCP SDK v2 protocol versions](https://ts.sdk.modelcontextprotocol.io/v2/protocol-versions.md)).
  Sharing a module-level singleton `McpServer` passes sequential manual checks
  but fails with `-32603` internal server errors under overlapping sessions or
  concurrent sessionless HTTP requests.
- **Shared state via `deps`:** Construct expensive HTTP clients, pools, caches,
  and intentionally process-shared state once at startup and inject via `deps`.
  When an instance owns timers or subscriptions, return a per-instance
  `cleanup()` hook from `createServer` for the transport boundary to run on
  teardown. Never hold per-session state in module-level session-ID maps.

## Slice tools by feature and register deterministically

Register feature modules (`tools/<tool>.ts`) in a fixed order from
`tools/index.ts` to preserve
[MCP tool discovery and caching](tool-contracts.md#keep-tool-discovery-deterministic-and-collision-aware).

Each `registerXxxTool(server, deps)` owns schemas, `title`, `description`,
`annotations`, and a thin handler (`args -> service -> presenter/error mapping`),
isolating `@modelcontextprotocol/*` imports and v2-versus-v1 SDK differences
(v2 `zod/v4` `z.object`/`z.strictObject` and `ctx.mcpReq.signal` vs v1 raw Zod
shapes and `extra.signal`) to this layer.

## Separate pure upstream `services/` from presentation

- **Propagate cancellation and bound waits:** Combine request `AbortSignal`
  with a timeout (`AbortSignal.any([signal, AbortSignal.timeout(...)])`) per
  [asynchronous operation cancellation](../software-design/asynchronous-operation-cancellation.md#carry-the-request-to-avoidable-work).
- **Keep `services/` protocol- and LLM-free:** Own external HTTP/SDK I/O, auth
  headers, response validation, and typed domain results/errors (`status`,
  `code`, `retryable`, `message`) with zero `@modelcontextprotocol/*` imports,
  `process.env` reads, Markdown, or LLM copy.
- **Keep presentation in MCP adapters:** Format text/Markdown, build
  `structuredContent`, and map domain errors to `isError: true` self-correction
  feedback per
  [agent tool interface design](../agents/tool-interface-design.md#return-actionable-honest-tool-execution-errors)
  inside tool modules, extracting `presenters/` only once multiple tools share
  formatting.

## Test at the protocol seam and thin transport boundaries

Match the in-process protocol seam to the SDK/protocol era (see
[MCP TypeScript SDK v2 testing](https://ts.sdk.modelcontextprotocol.io/v2/testing.md)),
injecting boundary doubles (stub `fetch`/service client) and explicit test
credentials without mutating `process.env`:

- **`2026-07-28` HTTP seam (`handler.fetch`):** Connect `Client` +
  `StreamableHTTPClientTransport` (`@modelcontextprotocol/client`) to
  `createMcpHandler(() => createServer(stubDeps))` via a custom `fetch` calling
  `handler.fetch(new Request(url, init))` in process (no socket):
  - **Handshake trap:** v2 `Client` defaults to the legacy `2025` `initialize`
    handshake (and `createMcpHandler` serves legacy requests statelessly by
    default). Pass `versionNegotiation: { mode: { pin: "2026-07-28" } }`—or
    `mode: "auto"` and assert `client.getProtocolEra() === "modern"` before
    tool assertions—to exercise `2026-07-28` wire semantics.
  - **Concurrency trap:** Fire overlapping/concurrent requests through the
    handler to prove `createServer` returns a fresh `McpServer` per request
    rather than failing with `-32603` on a shared singleton.
- **`InMemoryTransport.createLinkedPair()` (`2025`-era and v1 only):** Covers
  tools, schemas, `outputSchema`/`structuredContent`, and `isError: true` in
  process, but bypasses `createMcpHandler` and cannot catch per-request HTTP
  factory reuse.

Keep transport checks thin at their owning seams per
[test effectiveness](../software-testing/test-effectiveness.md#test-at-the-owning-seam):
test `isEntryPoint` symlink resolution and exit codes in process; test
Streamable HTTP loopback binding, `Host`/`Origin` `403`, non-MCP `404`, and
`SIGINT`/`SIGTERM` shutdown on `port: 0`; and keep one spawned-process smoke
test (`StdioClientTransport` or child process) for distributed `stdio` CLI
binaries verifying `bin` execution and clean `stdout` framing.

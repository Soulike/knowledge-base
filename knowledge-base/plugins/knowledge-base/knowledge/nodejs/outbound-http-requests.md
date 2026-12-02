# Node.js outbound HTTP requests

## Scope

This document defines how Node.js code chooses an HTTP client for outbound HTTP
and HTTPS requests when no established repository client convention governs the
call, the built-in `fetch` semantics and runtime limits that affect adoption or
migration from `node:http` and `node:https`, the transport capabilities that
justify falling back to `node:http` or `node:https`, and the lifecycle,
deadline, and decoding pitfalls to guard against when doing so. Inbound HTTP
server configuration, local port-range allocation, third-party client library
comparison, and general retry or cancellation architecture remain outside its
scope.

## When to update

Update this document when a supported Node.js release changes built-in `fetch`,
`AbortSignal.timeout()`, `AbortSignal.any()`, bundled Undici default timeouts,
redirect or `Content-Encoding` decompression behavior, public dispatcher
exposure, WHATWG bad-port blocking, or `node:http`/`node:https` request,
timeout, and response-completion semantics.

## Follow project conventions first, then default to built-in `fetch`

When a repository already standardizes on an HTTP client library or shared
request helper, follow that convention. Otherwise, default to Node.js's
built-in WHATWG `fetch` (unflagged since Node.js v18.0.0; stable since
v21.0.0) paired with `AbortSignal.timeout()` (added in v17.3.0 / v16.14.0) and
`AbortSignal.any()` (added in v20.3.0 / v18.17.0) for ordinary outbound HTTP
and HTTPS requests, rather than writing callback-based `node:http` or
`node:https` `request()` and `get()` wrappers. If a project must support an
older Node.js runtime that predates those APIs, use a manual `AbortController`
timer, the project's established HTTP client, or `node:http`/`node:https` with
the guardrails below.

Built-in `fetch` handles request/response stream wiring, total-deadline
cancellation via `AbortSignal`, UTF-8 decoding, and truncated-body detection in
one Promise-based interface. Handwritten `node:http` and `node:https` wrappers
spread those responsibilities across separate `ClientRequest` and
`IncomingMessage` event lifecycles, socket inactivity timers, and raw `Buffer`
chunks, making silent hangs, timeout bypasses, and corrupted text easy to
introduce.

## Account for built-in `fetch` semantics and runtime limits

Built-in `fetch` differs from `node:http` and `node:https` in ways that cause
subtle regressions if overlooked during new authoring or migration:

- **Explicit redirect policy:** `node:http` never follows `3xx` responses,
  whereas `fetch` defaults to `redirect: 'follow'`. Node.js's Undici-backed
  `fetch` strips `Authorization`, `Proxy-Authorization`, `Cookie`, and `Host`
  on cross-origin redirects, but it still forwards custom authentication
  headers (such as `X-API-Key` or `X-Auth-Token`) across origins, retains
  credential headers on same-origin redirects, can turn a cross-origin redirect
  into an unexpected `401` after stripping `Authorization`, downgrades methods
  on `301`/`302`/`303` (such as `POST` to `GET`) while dropping request bodies
  and body-related headers (such as `Content-Type` and `Content-Length`), and
  follows `Location` targets without re-running caller URL checks (a
  loopback-probe and SSRF hazard). Whenever the caller validates status codes, probes a fixed
  service, pins destinations, or sends sensitive credentials, pass
  `redirect: 'manual'` if the caller needs to inspect the actual `3xx` status
  and `Location` header (which Node.js exposes directly, unlike browser CORS
  opaque redirects), or `redirect: 'error'` if any redirect should fail closed
  as a rejected request.
- **Response body lifecycle:** Always consume (`text()`, `json()`,
  `arrayBuffer()`, `bytes()`, or drain `response.body`) or explicitly cancel
  (`await response.body?.cancel()`) every response body. In Node.js, garbage
  collection does not reliably reclaim unread bodies promptly, so unconsumed
  responses can pin pooled connections and stall later requests. Use
  `response.body?.cancel()` only when header-only acknowledgement is enough:
  cancelling discards unread data without detecting mid-body truncation (and
  may close an HTTP/1.1 connection instead of returning it to the pool),
  whereas consuming the body verifies full delivery and allows keep-alive
  reuse.
- **Error shapes across headers and body consumption:** `fetch()` fulfills as
  soon as response headers arrive, so response-body consumption (`.text()`,
  `.json()`, `.arrayBuffer()`, `.bytes()`, or reading `response.body`) is a
  separate rejection boundary with distinct error shapes:
  - _Deadlines and cancellation:_ Before headers arrive, `AbortSignal.timeout()`
    rejects `fetch()` with a `DOMException` whose `name` is `'TimeoutError'`
    (not `AbortError` or `ETIMEDOUT`). After headers arrive, abort handling is
    version-dependent: newer Node.js releases propagate `TimeoutError`, whereas
    Node.js v22's bundled Undici throws `DOMException` (`'AbortError'`) if the
    deadline expires before body reading begins even though the timeout
    signal's `.reason` is `TimeoutError`. Retain the deadline signal and check
    its `.aborted`/`.reason` alongside `err.name` when distinguishing a timeout
    from caller cancellation.
  - _Transport and Undici failures:_ Pre-header transport, TLS, bad-port,
    `connectTimeout`, and `headersTimeout` failures reject `fetch()` with
    `TypeError('fetch failed', { cause })`. Post-header mid-body disconnects
    and `bodyTimeout` failures instead reject body consumption with
    `TypeError('terminated', { cause })`. In both cases `cause` carries the
    underlying failure (such as `ECONNREFUSED`, `UND_ERR_HEADERS_TIMEOUT`,
    `UND_ERR_BODY_TIMEOUT`, `UND_ERR_SOCKET`, or `Error('bad port')`); error
    classifiers and formatters that stop at a non-empty `err.message` collapse
    distinct failures into `"fetch failed"` or `"terminated"`.
- **Fixed built-in Undici defaults:** Node.js's built-in Undici dispatcher
  enforces per-phase internal ceilings—`connectTimeout` (10s to establish TCP
  and TLS), `headersTimeout` (300s to receive complete response headers), and
  `bodyTimeout` (300s of idle time between consecutive body chunks, not total
  transfer time). `AbortSignal.timeout()` caps total wall-clock duration and
  can tighten deadlines below those defaults, but a larger
  `AbortSignal.timeout()` cannot extend them; whichever fires first aborts the
  request. When an Undici internal ceiling fires, it rejects with a `TypeError`
  (`'fetch failed'` for `connectTimeout`/`headersTimeout`, or `'terminated'`
  during body consumption for `bodyTimeout`) whose `cause.code` is an
  `UND_ERR_*_TIMEOUT` code rather than `TimeoutError`. Built-in `fetch` also
  transparently decompresses `Content-Encoding` responses (`gzip`, `deflate`,
  `br`, and `zstd` on supporting releases).
- **WHATWG bad-port blocking:** `fetch` rejects the 82 non-zero WHATWG Fetch
  bad ports (including 19 ports `>= 1024` up to `10080`, such as `3659`,
  `4045`, `4190`, `5060`, `5061`, `6000`, `6566`, `6665`–`6669`, `6679`,
  `6697`, and `10080`) with `TypeError('fetch failed', { cause: Error('bad port') })`
  before opening a socket, whereas `node:http` connects to them.

## Restrict `node:http` and `node:https` to capabilities `fetch` cannot express

Node.js's built-in `fetch` does not export a public `node:` module for custom
Undici dispatchers. Drop down to `node:http` or `node:https` (or evaluate an
established HTTP client library such as `undici` when recurring advanced
client features justify adding a dependency under project policy) only when
the request genuinely requires low-level transport control that built-in
`fetch` cannot provide:

- Unix domain sockets or Windows named pipes (`socketPath`);
- connect (>10s), response-header (>300s), or body-chunk inactivity (>300s)
  budgets exceeding built-in Undici defaults;
- DNS IP pinning with a custom `Host` header and TLS `servername` (SNI) for
  SSRF defense;
- per-request TLS options (custom `ca`, mTLS `cert`/`key`, or
  `tls.SecureContext`) or per-request explicit proxy routing beyond
  process-wide `NODE_USE_ENV_PROXY` / `--use-env-proxy`;
- raw socket lifecycle / `connect` event inspection or HTTP `Upgrade` /
  WebSocket proxying; or
- inspecting raw compressed `Content-Encoding` bytes before decompression.

## Guard against `node:http` and `node:https` pitfalls when retained

When a capability requirement justifies retaining `node:http` or `node:https`,
guard explicitly against three failure modes that callback wrappers commonly
miss:

- **Silent hangs on mid-body disconnects:** If a peer sends response headers
  and closes the TCP connection prematurely without triggering a socket error
  on the request, `req` emits neither `'error'` nor `'timeout'` (closing the
  socket clears its idle timer), `res` never emits `'end'`, and Node.js does
  not emit an unhandled `'error'` on `res` unless a listener is attached—leaving
  a Promise wrapper hanging indefinitely. Always keep a `req.on('error')`
  handler attached (socket, TLS, and abort errors can still emit on `req` even
  after response headers arrive, and reading `res` does not catch errors on
  `req`), and either consume `res` through `node:stream/consumers` (`text(res)`,
  `buffer(res)`, `json(res)`) or attach both `res.on('error')` and
  `res.on('close')` rejecting whenever `!res.complete`.
- **Socket inactivity timers versus total deadlines:** `http.request({ timeout })`
  and `req.setTimeout(ms)` track only per-chunk socket inactivity and do not
  abort the request unless a `'timeout'` listener explicitly calls
  `req.destroy()`. A peer trickling bytes faster than `ms` can stall the caller
  indefinitely. Pass `signal: AbortSignal.timeout(ms)` (or
  `AbortSignal.any([callerSignal, AbortSignal.timeout(ms)])`) in the request
  options to enforce a true total deadline across both request and response
  reading.
- **Multi-byte UTF-8 corruption across TCP chunks:** Never accumulate raw
  `Buffer` chunks with `body += chunk`. Implicit `chunk.toString()` decodes
  each chunk independently as UTF-8 and replaces split multi-byte characters
  with `\uFFFD`. Call `res.setEncoding('utf8')`, collect `Buffer` chunks and
  decode once with `Buffer.concat(chunks).toString('utf8')`, or consume via
  `node:stream/consumers`.

## References

- [Node.js global `fetch` and `AbortSignal`](https://nodejs.org/api/globals.html)
- [Node.js HTTP documentation](https://nodejs.org/api/http.html)
- [Undici `Client` default timeouts](https://undici.nodejs.org/api/Client)
- [Undici getting started: consuming or cancelling response bodies](https://undici.nodejs.org/getting-started)
- [WHATWG Fetch Standard: block bad port](https://fetch.spec.whatwg.org/#block-bad-port)

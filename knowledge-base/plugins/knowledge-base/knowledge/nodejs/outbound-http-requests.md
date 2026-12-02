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
built-in WHATWG `fetch` paired with `AbortSignal.timeout()` and
`AbortSignal.any()` for ordinary outbound HTTP and HTTPS requests, rather than
writing callback-based `node:http` or `node:https` `request()` and `get()`
wrappers. Verify support for `fetch` and those `AbortSignal` helpers against
the project's minimum supported Node.js version; on older runtimes that lack
them, use a manual `AbortController` timer, the project's established HTTP
client, or `node:http`/`node:https` with the guardrails below.

Built-in `fetch` handles request/response stream wiring, total-deadline
cancellation via `AbortSignal`, UTF-8 decoding, and framing-visible body
truncation in one Promise-based interface. Handwritten `node:http` and
`node:https` wrappers spread those responsibilities across separate
`ClientRequest` and `IncomingMessage` event lifecycles, socket inactivity
timers, and raw `Buffer` chunks, making silent hangs, timeout bypasses, and
corrupted text easy to introduce.

## Account for built-in `fetch` semantics and runtime limits

Built-in `fetch` differs from `node:http` and `node:https` in ways that cause
subtle regressions if overlooked during authoring or migration; consult the
Node.js, Undici, and WHATWG Fetch references below when exact edge-case rules
matter:

- **Explicit redirect policy:** `node:http` never follows `3xx` responses,
  whereas `fetch` defaults to `redirect: 'follow'`. Automatic redirects can
  follow unexpected `Location` targets without re-running caller URL validation
  (a loopback-probe and SSRF hazard), rewrite methods and drop request bodies
  or body headers, and either strip or forward authentication headers depending
  on origin and header name. Whenever the caller validates status codes, probes
  a fixed service, pins destinations, or sends sensitive credentials, pass
  `redirect: 'manual'` (to inspect the `3xx` status and `Location` header) or
  `redirect: 'error'` (to fail closed on any redirect).
- **Response body lifecycle:** Always consume (`text()`, `json()`,
  `arrayBuffer()`, `bytes()`, or drain `response.body`) or explicitly cancel
  (`await response.body?.cancel()`) every response body. In Node.js, garbage
  collection does not reliably reclaim unread bodies promptly, so unconsumed
  responses can pin pooled connections and stall later requests. Use
  `response.body?.cancel()` only when header-only acknowledgement is enough:
  cancelling discards unread data without detecting mid-body truncation (and
  may close an HTTP/1.1 connection instead of returning it to the pool),
  whereas consuming the body detects framing-visible truncation (such as a
  dropped `Content-Length` or chunked stream) and allows keep-alive reuse.
- **Error boundaries and `cause` inspection:** `fetch()` fulfills once response
  headers arrive, so reading the body is a separate rejection boundary:
  - _Timeouts and cancellation:_ `AbortSignal.timeout()` rejects `fetch()` with
    `DOMException` (`'TimeoutError'`), not `AbortError` or `ETIMEDOUT`, while
    post-header abort error names can vary across Node.js releases. Retain the
    effective signal passed to `fetch` (for example, the composed
    `AbortSignal.any(...)` signal) and inspect its `.reason` alongside
    `err.name` when distinguishing a timeout from caller cancellation.
  - _Transport and Undici failures:_ Transport, TLS, bad-port, and Undici
    internal errors reject with generic `TypeError` messages (`"fetch failed"`
    before headers, or `"terminated"` while reading the body) and attach the
    underlying failure to `err.cause`. Error classifiers and formatters that
    stop at `err.message` collapse distinct failures into `"fetch failed"` or
    `"terminated"`.
- **Fixed built-in Undici defaults:** Node.js's built-in Undici dispatcher
  enforces fixed per-phase ceilings—currently 10s to connect, 300s for response
  headers, and 300s of idle time between body chunks. `AbortSignal.timeout()`
  caps total wall-clock duration and can tighten deadlines below those
  defaults, but a larger `AbortSignal.timeout()` cannot extend them; when an
  internal ceiling fires, it rejects with `TypeError` (`cause`) rather than
  `TimeoutError`. Built-in `fetch` also transparently decompresses standard
  `Content-Encoding` responses.
- **WHATWG bad-port blocking:** Unlike `node:http`, `fetch` enforces the WHATWG
  Fetch bad-port blocklist before opening a socket, rejecting blocked ports
  (including several ports `>= 1024`) with a `TypeError` whose `cause` reports
  a bad port.

## Restrict `node:http` and `node:https` to capabilities `fetch` cannot express

Node.js's built-in `fetch` does not export a public `node:` module for custom
Undici dispatchers. Drop down to `node:http` or `node:https` (or evaluate an
established HTTP client library such as `undici` when recurring advanced
client features justify adding a dependency under project policy) only when
the request genuinely requires low-level transport control that built-in
`fetch` cannot provide:

- Unix domain sockets or Windows named pipes (`socketPath`);
- connect, response-header, or body-idle timeout budgets exceeding built-in
  Undici defaults;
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

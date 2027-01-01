# Node.js outbound HTTP requests

## Scope

This document defines Node.js outbound HTTP/HTTPS client selection when no
repository convention governs the call, built-in `fetch` semantics and Undici
limits, transport capabilities requiring `node:http` or `node:https`, and the
lifecycle, deadline, and decoding traps when using them. Inbound servers, local
port allocation, third-party client comparisons, and general retry or
cancellation architecture remain outside its scope.

## When to update

Update this document when a supported Node.js release changes built-in `fetch`,
`AbortSignal.timeout()`, `AbortSignal.any()`, bundled Undici default timeouts,
redirect or `Content-Encoding` decompression behavior, public dispatcher
exposure, WHATWG bad-port blocking, or `node:http`/`node:https` request,
timeout, and response-completion semantics.

## Follow project conventions first, then default to built-in `fetch`

Follow an established repository HTTP client/helper first. Otherwise default to
built-in WHATWG [`fetch`](https://nodejs.org/api/globals.html) with
`AbortSignal.timeout()` and `AbortSignal.any()` after verifying minimum
supported Node.js version support; on older runtimes lacking them, use a manual
`AbortController` timer, the project's client, or `node:http`/`node:https` with
the guardrails below.

## Account for built-in `fetch` semantics and runtime limits

- **Redirects (`redirect: 'follow'` default):** Unlike `node:http` (never
  follows `3xx`), `fetch` auto-follows redirects—hitting unvalidated `Location`
  targets (loopback-probe/SSRF hazard), rewriting methods and dropping request
  bodies/body headers, and stripping or forwarding auth headers by origin and
  header name. Pass `redirect: 'manual'` (inspect `3xx` + `Location`) or
  `redirect: 'error'` (fail closed) when validating status codes, probing fixed
  services, pinning destinations, or sending credentials.
- **Response body lifecycle:** Always consume (`text()`, `json()`,
  `arrayBuffer()`, `bytes()`, or drain `response.body`) or explicitly cancel
  (`await response.body?.cancel()`) every response
  ([Undici body lifecycle](https://undici.nodejs.org/getting-started)); GC does
  not reliably reclaim unread bodies promptly, pinning pooled connections and
  stalling later requests. Reserve `cancel()` for header-only acknowledgement:
  it discards unread bytes without detecting mid-body truncation (and may close
  HTTP/1.1 connections rather than pooling them), whereas consuming detects
  framing-visible truncation (`Content-Length`/chunked drops) and enables
  keep-alive reuse.
- **Error boundaries and `cause` inspection:** `fetch()` fulfills on headers,
  making body consumption a separate rejection boundary:
  - _Timeouts and cancellation:_ `AbortSignal.timeout()` rejects `fetch()` with
    `DOMException` (`'TimeoutError'`), not `AbortError` or `ETIMEDOUT`, and
    post-header abort error names vary across Node.js releases. Retain the
    effective signal passed to `fetch` (e.g., composed `AbortSignal.any(...)`)
    and check `.reason` alongside `err.name` to distinguish timeout from caller
    cancellation.
  - _Transport and Undici failures:_ Transport, TLS, bad-port, and internal
    Undici errors reject with generic `TypeError` (`"fetch failed"` pre-header,
    `"terminated"` mid-body) and attach the real failure to `err.cause`;
    classifiers stopping at `err.message` collapse distinct failures.
- **Fixed Undici ceilings:** Bundled
  [Undici `Client`](https://undici.nodejs.org/api/Client) caps phases at 10s
  connect, 300s headers, and 300s body-chunk idle. `AbortSignal.timeout()` caps
  total wall-clock time and can tighten below these defaults, never extend
  them; internal ceiling expiry rejects with `TypeError` (`cause`), not
  `TimeoutError`. Built-in `fetch` also transparently decompresses standard
  `Content-Encoding`.
- **WHATWG bad-port blocking:** Unlike `node:http`, `fetch` enforces the
  [WHATWG Fetch bad-port blocklist](https://fetch.spec.whatwg.org/#block-bad-port)
  before opening a socket (including several ports `>= 1024`), rejecting with
  `TypeError` carrying a bad-port `cause`.

## Restrict `node:http` and `node:https` to capabilities `fetch` cannot express

Built-in `fetch` exports no public `node:` module for custom Undici
dispatchers. Fall back to [`node:http`/`node:https`](https://nodejs.org/api/http.html)
(or evaluate `undici` under project policy when recurring advanced features
justify a dependency) only for transport controls `fetch` cannot express:

- Unix domain sockets or Windows named pipes (`socketPath`);
- connect, header, or body-idle timeouts exceeding built-in Undici defaults;
- DNS IP pinning with custom `Host` and TLS `servername` (SNI) for SSRF
  defense;
- per-request TLS (`ca`, mTLS `cert`/`key`, `tls.SecureContext`) or per-request
  explicit proxy routing beyond process-wide `NODE_USE_ENV_PROXY` /
  `--use-env-proxy`;
- raw socket/`connect` inspection or HTTP `Upgrade`/WebSocket proxying; or
- raw compressed `Content-Encoding` bytes before decompression.

## Guard against `node:http` and `node:https` pitfalls when retained

- **Mid-body silent hangs:** If a peer sends headers and closes TCP prematurely
  without a request-side socket error, `req` emits neither `'error'` nor
  `'timeout'` (socket close clears its idle timer), `res` never emits `'end'`,
  and Node.js omits unhandled `'error'` on `res` without a listener—hanging a
  Promise wrapper forever. Keep `req.on('error')` attached (socket, TLS, and
  abort errors still emit on `req` post-headers; reading `res` does not catch
  them), and either consume `res` via `node:stream/consumers` (`text`, `buffer`,
  `json`) or attach both `res.on('error')` and `res.on('close')` rejecting when
  `!res.complete`.
- **Inactivity timers vs. total deadlines:** `http.request({ timeout })` and
  `req.setTimeout(ms)` track only per-chunk socket inactivity and never abort
  unless a `'timeout'` listener calls `req.destroy()`, so slow trickles stall
  indefinitely. Pass `signal: AbortSignal.timeout(ms)` (or
  `AbortSignal.any([callerSignal, AbortSignal.timeout(ms)])`) for a true total
  deadline across request and response reading.
- **Multi-byte UTF-8 corruption across TCP chunks:** Never accumulate raw
  `Buffer` chunks with `body += chunk`—implicit per-chunk `toString()` replaces
  split multi-byte characters with `\uFFFD`. Use `res.setEncoding('utf8')`,
  `Buffer.concat(chunks).toString('utf8')`, or `node:stream/consumers`.

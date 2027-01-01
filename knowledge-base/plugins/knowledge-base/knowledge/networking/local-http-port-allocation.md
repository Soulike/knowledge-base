# Local HTTP port allocation

## Scope

This document defines TCP port-space restrictions affecting listening ports
allocated for local HTTP, HTTPS, and WebSocket services: the WHATWG Fetch and
browser bad-port blocklist, enforcement differences across browsers and
JavaScript `fetch()` runtimes, OS binding-privilege and ephemeral port defaults,
and how derived companion ports inherit those restrictions. Outbound HTTP client
API selection, application compatibility or migration policies, testing
procedures, and pure non-HTTP transport protocols are outside its scope.

## When to update

Update this document when the WHATWG Fetch Standard changes its bad-port table
or maximum blocked port, when major browser engines (Chromium, Firefox, WebKit)
or JavaScript `fetch()` runtimes (Node.js Undici, Deno, Bun) materially change
port-blocking enforcement, or when default ephemeral TCP port ranges on
supported operating systems (Linux, macOS, Windows, FreeBSD) shift usable fixed
or ephemeral port bounds.

## WHATWG Fetch and browser bad-port restrictions

The [WHATWG Fetch Standard](https://fetch.spec.whatwg.org/#port-blocking)
defines a **bad port** blocklist against non-HTTP protocol spoofing and NAT
slipstreaming. Enforcing clients reject requests to blocked ports before opening
a socket—on `localhost`, LAN addresses, and remote hosts—for `http:`, `https:`,
and browser `ws:`/`wss:` endpoints (navigation, subresources, `fetch()`, `XHR`,
and `WebSocket`). Pure non-HTTP binary sockets sit outside this blocklist,
though OS privilege and ephemeral-pool constraints still apply.

The standard table currently lists **83** bad ports (`0` plus 82 non-zero ports
`1–10080`): **64** fall in `0–1023` (including `0`, where binding `0` asks the
OS for an ephemeral port), and **19** fall in `>= 1024`, with **`10080`** as the
current maximum:

`1719`, `1720`, `1723`, `2049`, `3659`, `4045`, `4190`, `5060`, `5061`, `6000`,
`6566`, `6665`, `6666`, `6667`, `6668`, `6669`, `6679`, `6697`, `10080`.

Because the WHATWG Fetch Standard is a living specification, `10080` is a
current ceiling that can increase over time.

## Enforcement differences across browsers and runtimes

Clients enforce slightly different subsets, so the full WHATWG Fetch bad-port
table serves as the conservative cross-client baseline:

- **Browsers:** WebKit/Safari enforces all 83 WHATWG bad ports; Firefox enforces
  all 82 non-zero bad ports (handling `0` separately); Chromium enforces 81
  static restricted ports (including `0`, omitting `4190` and `6679`, plus
  optional dynamic feature-flag lists such as localhost-restricted abuse ports)
  and fails blocked requests with `ERR_UNSAFE_PORT`.
- **JavaScript `fetch()` runtimes:** Node.js's built-in Undici-backed `fetch()`
  rejects the 82 non-zero WHATWG bad ports before connecting
  (`TypeError: fetch failed`, `cause: Error('bad port')`) and exports no public
  bad-port constant. Deno added WHATWG bad-port blocking in June 2026 (after
  v2.8.1, via
  [Deno PR #34863](https://github.com/denoland/deno/pull/34863)). Bun does not
  currently enforce bad-port blocking
  ([Bun issue #20352](https://github.com/oven-sh/bun/issues/20352)).
- **Non-enforcing HTTP and TCP clients:** Low-level clients (`node:http`,
  `curl`, raw TCP libraries) and non-enforcing runtimes (Bun, older Deno)
  connect to blocked ports without error; succeeding through them does not show
  that a port is reachable from browsers or enforcing `fetch()` runtimes.

## Port-space bands and derived port offsets

Fixed local HTTP port choices sit between the bad-port ceiling and OS ephemeral
port pools (automatic-assignment pools whose overlap risks port collisions
without being hard bind limits):

- **Safe default fixed band (`10081–32767`):** Strictly above all current WHATWG
  bad ports (`1024–10080` overlaps the 19 listed ports unless filtered) and
  below default ephemeral pools on Linux (`32768–60999`) and macOS/modern
  Windows (`49152–65535`); individual ports may still collide with other local
  services.
- **OS privilege and ephemeral defaults are configurable policy:** On Linux,
  `net.ipv4.ip_unprivileged_port_start` defaults to `1024` per network
  namespace—raising it (for example to `20000`) requires privilege above `1023`,
  while lowering it permits unprivileged binds below `1024`—and other operating
  systems enforce their own binding policies. OS-assigned ephemeral ports (bound
  via port `0`) sit strictly above `10080` on default Linux, macOS, and Windows
  configurations, whereas Linux hosts or containers can lower
  `net.ipv4.ip_local_port_range`, and **FreeBSD defaults to `10000–65535`**,
  which overlaps `10080`.
- **Derived companion ports inherit every restriction:** Every offset companion
  port (such as `p + 1` or `p + 2000` for an API, inspector, or WebSocket
  sidecar) is subject to the same bad-port and ephemeral-range constraints as
  primary port `p`. For example, primary port `4000` is unblocked while a
  `+2000` companion lands on blocked `6000`; across a primary range like
  `3500–4999` (3 blocked ports), a `+2000` companion (`5500–6999`) intersects 9
  more blocked ports—12 affected primary slots against the conservative WHATWG
  baseline (with per-client differences such as Chromium's static list omitting
  `4190` and `6679`).

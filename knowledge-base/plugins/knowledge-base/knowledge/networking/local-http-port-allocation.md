# Local HTTP port allocation

## Scope

This document defines the TCP port-space restrictions that affect listening
ports allocated for local HTTP, HTTPS, and WebSocket services. It covers the
WHATWG Fetch and browser bad-port blocklist, enforcement differences across
browsers and JavaScript `fetch()` runtimes, IANA port bands and
operating-system binding-privilege and ephemeral port defaults, and how derived
companion ports inherit those restrictions. Outbound HTTP client API selection,
application compatibility or migration policies, testing procedures, and pure
non-HTTP transport protocols are outside its scope.

## When to update

Update this document when the WHATWG Fetch Standard changes its bad-port table
or maximum blocked port, when major browser engines (Chromium, Firefox, WebKit)
or major JavaScript `fetch()` runtimes (Node.js Undici, Deno, Bun) materially
change port-blocking enforcement, or when default ephemeral TCP port ranges on
supported operating systems (Linux, macOS, Windows, FreeBSD) shift in ways that
affect usable fixed or ephemeral port bounds.

## WHATWG Fetch and browser bad-port restrictions

The [WHATWG Fetch Standard](https://fetch.spec.whatwg.org/#port-blocking)
defines a **bad port** blocklist to prevent HTTP requests from spoofing
non-HTTP protocols (such as SMTP, IRC, NFS, SIP, or X11) or exploiting
NAT-slipstreaming vulnerabilities. Enforcing clients reject requests to blocked
ports before opening a socket, regardless of whether the target host is
`localhost`, a LAN address, or a remote server.

The standard table currently lists **83** bad ports (`0` plus 82 non-zero ports
from `1` through `10080`). IANA System (well-known) Ports span `0–1023`; in the
User/Registered range (`>= 1024`), **19** ports are blocked, with **`10080`**
as the current maximum:

`1719`, `1720`, `1723`, `2049`, `3659`, `4045`, `4190`, `5060`, `5061`, `6000`,
`6566`, `6665`, `6666`, `6667`, `6668`, `6669`, `6679`, `6697`, `10080`.

This restriction governs `http:`, `https:`, and browser `ws:`/`wss:` endpoints
(navigation, subresources, `fetch()`, `XHR`, and `WebSocket`). Pure non-HTTP
binary protocols (such as internal database or raw TCP sockets never accessed
via browsers or WHATWG `fetch()`) are outside this blocklist, though ordinary
well-known port and OS ephemeral-range collision constraints still apply.

Because the WHATWG Fetch Standard is a living specification and can add higher
ports over time, `10080` is a current ceiling rather than a permanent protocol
invariant.

## Enforcement differences across browsers and runtimes

Clients do not enforce an identical port set, so the full WHATWG Fetch bad-port
table represents the conservative cross-client baseline:

- **Browsers:** WebKit/Safari enforces all 83 WHATWG bad ports; Firefox
  enforces all 82 non-zero WHATWG bad ports (handling `0` separately); Chromium
  currently enforces 81 static restricted ports (including `0`, omitting `4190`
  and `6679`, plus optional dynamic feature-flag lists such as
  localhost-restricted abuse ports) and fails blocked requests with
  `ERR_UNSAFE_PORT`.
- **JavaScript `fetch()` runtimes:** Node.js's built-in Undici-backed `fetch()`
  rejects the 82 non-zero WHATWG bad ports before connecting
  (`TypeError: fetch failed` with `cause: Error('bad port')`) and does not
  export a public bad-port constant. Deno added WHATWG bad-port blocking in
  June 2026 (after v2.8.1, via
  [Deno PR #34863](https://github.com/denoland/deno/pull/34863)). Bun does not
  currently enforce WHATWG bad-port blocking
  ([Bun issue #20352](https://github.com/oven-sh/bun/issues/20352)).
- **Non-enforcing HTTP and TCP clients:** Low-level clients (`node:http`,
  `curl`, raw TCP libraries) and non-enforcing runtimes (such as Bun or older
  Deno releases) connect to blocked ports without error. Succeeding through
  those clients therefore does not show that a port is reachable from web
  browsers or enforcing `fetch()` runtimes.

## Port-space bands and derived port offsets

Local HTTP port selection interacts with IANA port bands, OS binding-privilege
policy, the WHATWG bad-port ceiling, and operating-system ephemeral port pools
(automatic-assignment pools whose overlap risks port collisions, rather than
hard upper limits on valid listening ports):

| TCP port band | Characteristics and restrictions                                                                                                                                                |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `0–1023`      | IANA System (well-known) Ports; contains 64 of the 83 WHATWG bad ports (including `0`). Binding `0` asks the OS to pick an ephemeral port rather than using `0`.                |
| `1024–10080`  | Lower IANA User/Registered range overlapping the remaining 19 WHATWG bad ports (`1719` through `10080`). Fixed ranges in this band can intersect blocked ports unless filtered. |
| `10081–32767` | Strictly above all current WHATWG bad ports and below default Linux, macOS, and Windows ephemeral ranges; individual ports may still be used by other local services.           |
| `32768–60999` | Default Linux ephemeral port range (`net.ipv4.ip_local_port_range`, configurable per host or container). Fixed allocations here risk colliding with OS ephemeral bindings.      |
| `49152–65535` | IANA Dynamic/Private range, used by default as the ephemeral pool on macOS and modern Windows (overlapping Linux's `32768–60999` default pool).                                 |

Both binding-privilege thresholds and OS ephemeral ranges are defaults governed
by OS and network-namespace policy rather than universal numeric constants. On
Linux, `net.ipv4.ip_unprivileged_port_start` defaults to `1024` per network
namespace—raising it (for example to `20000`) requires privilege for ports above
`1023`, while lowering it permits unprivileged binds below `1024`—and other
operating systems enforce their own port-binding policies. Similarly,
OS-assigned ephemeral ports (bound via port `0`) sit strictly above `10080` on
default Linux, macOS, and Windows configurations, whereas Linux hosts or
containers can lower `net.ipv4.ip_local_port_range` and FreeBSD defaults to
`10000–65535`, which overlaps `10080`.

Every **derived companion port** (such as `p + 1` or `p + 2000` for an API,
inspector, or WebSocket sidecar) is subject to the same bad-port and
ephemeral-range restrictions as the primary port `p`. For example, a primary
range of `3500–4999` hits 3 blocked primary ports (`3659`, `4045`, `4190`),
while a `+2000` companion offset (`5500–6999`) hits 9 additional blocked ports
(`6000`, `6566`, `6665–6669`, `6679`, `6697`)—so 12 primary slots (such as
`4000`, whose companion is `6000`) intersect the conservative WHATWG baseline
in their primary or companion port, with actual blocking depending on each
client's enforced set (for instance, Chromium's static list omits `4190` and
`6679`).

## References

- [WHATWG Fetch Standard: Port blocking](https://fetch.spec.whatwg.org/#port-blocking)
- [IANA Service Name and Transport Protocol Port Number Registry](https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.xhtml)
- [Linux Kernel IP Sysctl documentation](https://docs.kernel.org/networking/ip-sysctl.html)
- [Node.js global `fetch()` documentation](https://nodejs.org/api/globals.html#fetch)
- [Undici Fetch `badPorts` constants](https://github.com/nodejs/undici/blob/main/lib/web/fetch/constants.js)
- [Chromium `net/base/port_util.cc`](https://github.com/chromium/chromium/blob/main/net/base/port_util.cc)
- [Firefox `netwerk/base/nsIOService.cpp`](https://github.com/mozilla-firefox/firefox/blob/main/netwerk/base/nsIOService.cpp)
- [WebKit `Source/WTF/wtf/URL.cpp`](https://github.com/WebKit/WebKit/blob/main/Source/WTF/wtf/URL.cpp)
- [Deno PR #34863: block requests to bad ports per Fetch Standard](https://github.com/denoland/deno/pull/34863)
- [Bun issue #20352: `fetch` does not obey WHATWG port blocking](https://github.com/oven-sh/bun/issues/20352)

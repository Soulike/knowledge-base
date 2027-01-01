# Node.js file URLs and filesystem paths

## Scope

This document defines Node.js rules and traps for converting between `file:`
URLs and OS filesystem paths, passing `<URL>` objects directly to core APIs,
post-conversion path-validation boundaries, and `import.meta.dirname` /
`import.meta.filename` availability. General ESM module-loader semantics,
`FileHandle` identity primitives, and generic filesystem race protection are
outside its scope.

## When to update

Update this document when supported Node.js releases change `node:url`
conversion APIs (`fileURLToPath`, `fileURLToPathBuffer`, `pathToFileURL`),
`<URL>` parameter support on core filesystem, module, or child-process APIs, or
`import.meta.dirname` / `import.meta.filename` stability or protocol
restrictions.

## Never treat `URL.pathname` as an OS filesystem path

Reading `.pathname` on a `file:` `URL` (such as
`new URL('./cli.ts', import.meta.url).pathname`) produces broken OS paths:

- **Percent-encoding stays encoded:** Spaces remain `%20` and non-ASCII UTF-8
  bytes remain percent-encoded (`/%E6%B5%8B%E8%AF%95`), causing `ENOENT` or
  mismatches in `node:fs` and child processes.
- **Windows drive letters keep a leading slash:**
  `new URL('file:///C:/repo/a.ts').pathname` yields `'/C:/repo/a.ts'`.
- **Windows UNC hosts are dropped:** `new URL('file://server/share/a.ts').pathname`
  yields `'/share/a.ts'`, silently losing `server`.

## Pass `file:` `URL` objects directly where `<URL>` is documented

Pass a `URL` object directly where `<URL>` is documented—`node:fs` /
`node:fs/promises` path parameters, `module.createRequire()`, `child_process`
`options.cwd`, and `new Worker()` (`file:` and `data:`).

- **`import.meta.url` is a `string`, not a `URL`:** On `<string> | <URL>`
  parameters (`node:fs` paths, `child_process` `options.cwd`), passing
  `import.meta.url` raw treats it as a literal OS path string; wrap it with
  `new URL(..., import.meta.url)` or `new URL(import.meta.url)`. By contrast,
  `module.createRequire(import.meta.url)` explicitly accepts a `file:` URL
  string directly.
- **`options.cwd` requires a directory `URL`:** Pass
  `new URL(".", import.meta.url)`; passing the module's own file URL fails with
  `ENOTDIR` on POSIX or `ENOENT` on Windows.
- **Scheme and trust boundaries:** Filesystem and `cwd` `<URL>` parameters
  accept only `file:` (other schemes fail), and passing a `<URL>` from
  untrusted input never bypasses authorization or symlink/containment checks.

## Convert `file:` URLs to OS paths with `fileURLToPath()`

When an API requires an OS path string—`child_process.execFile`/`spawn`
executables and `args`, `node:path` operations, logging, or string-only
libraries—convert with
[`fileURLToPath(url[, options])`](https://nodejs.org/api/url.html#urlfileurltopathurl-options)
from `node:url`.

- **Non-UTF-8 POSIX bytes:** Use
  [`fileURLToPathBuffer(url[, options])`](https://nodejs.org/api/url.html#urlfileurltopathbufferurl-options)
  (Node.js v24.3.0 / v22.18.0+) for POSIX `file:` URLs carrying non-UTF-8
  percent-encoded byte sequences—only with APIs that natively preserve
  `<Buffer>` pathnames (such as `node:fs`), because `execFile`/`spawn` `args`
  require strings and cannot pass arbitrary non-UTF-8 bytes verbatim.
- **Security and separator boundary:** Neither converter is an authorization or
  traversal barrier. WHATWG URL parsing resolves encoded dot segments (`%2e`,
  `%2e%2e`) into `.` and `..` before conversion; separator handling then
  diverges—`fileURLToPath()` rejects `%2F` on POSIX and `%2F`/`%5C` on Windows
  while accepting `%5C` as a POSIX filename character, whereas
  `fileURLToPathBuffer()` decodes percent-encoded bytes directly and can yield
  separator bytes in the returned `Buffer`. Validate and contain converted
  paths from external or untrusted `file:` URLs before filesystem use; lexical
  checks alone do not enforce symlink containment.

## Convert OS paths to `file:` URLs with `pathToFileURL()`

Never build `file:` URLs by interpolating `` `file://${path}` `` or calling
`new URL(path)` / `new URL(path, 'file:')`: Windows `C:\repo\a.mjs` parses `C:`
as a URL scheme, `#` and `?` truncate the pathname into a fragment or query
(`new URL('/foo#1', 'file:').pathname` yields `'/foo'`), `%` triggers
percent-decoding or malformed-escape errors, and relative paths do not resolve
against `cwd`.

Use [`pathToFileURL(path[, options])`](https://nodejs.org/api/url.html#urlpathtofileurlpath-options)
for dynamic `import()`, `Worker` URLs, or `file://` URIs. It follows host OS
rules by default (`options.windows` added in Node.js v22.1.0 / v20.13.0) and
resolves relative paths against `cwd`. For dynamic filenames that may contain
`#`, `?`, or `%`, avoid `new URL(untrustedSegment, import.meta.url)`—resolve in
OS pathname space (such as `node:path`) and convert with `pathToFileURL()` only
when a `file:` URL is needed.

## Boundary note on `import.meta.dirname` and `import.meta.filename`

In `file:` ES modules on Node.js v24.0.0 / v22.16.0+ (added in v20.11.0 /
v21.2.0),
[`import.meta.dirname` and `import.meta.filename`](https://nodejs.org/api/esm.html#importmetaurl)
return OS paths directly (with symlinks resolved on `import.meta.filename`),
avoiding a `URL` round-trip when no `URL` is needed. CommonJS lacks
`import.meta`, and non-`file:` ES modules leave both `undefined`; use
`fileURLToPath(import.meta.url)` on older `file:` modules, or verify the
`file:` scheme before converting under custom loaders.

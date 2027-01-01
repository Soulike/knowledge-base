# Node.js filesystem identity primitives

## Scope

This document maps [filesystem identity invariants](../filesystems/pathnames-and-resource-identity.md)
to documented Node.js `node:fs` and `node:fs/promises` APIs: `FileHandle`
binding and lifetime, open flags, errors, atomic pathname primitives, and
missing directory-relative `*at` APIs. General invariants, OS guarantees, and
application storage rules are outside its scope.

## When to update

Update when a supported Node.js release changes handles, resource management,
flags, streams, errors, or directory-relative operations, or operating systems
expose materially different behavior through these APIs.

## Competing-actor and namespace-trust gate

[Shared or untrusted namespaces](../filesystems/pathnames-and-resource-identity.md#competing-actor-and-namespace-trust-gate)
require hardening and race tests; plain Node.js operations suffice for
process-private storage (e.g., single-user `tmpfs`) without untrusted or
uncoordinated actors. Skip adversarial flags and type checks there; trusted
cooperators still need coordination.

## Keep identity-sensitive work on one `FileHandle`

At identity-sensitive boundaries,
[`fsPromises.open()`](https://nodejs.org/api/fs.html#fspromisesopenpath-flags-mode)
returns a [`FileHandle`](https://nodejs.org/api/fs.html#class-filehandle)
wrapping a numeric fd. Keep same-object metadata and I/O on that handle
(`stat()`, `read()`, `readFile()`, `createReadStream()`, `chmod()`), return
`{handle, metadata}` across seams, and assign explicit close or stream
`autoClose` transfer ownership.

- **Explicit close:** Close via `try`/`finally` (`await handle.close()`) or
  `await using`
  ([`Symbol.asyncDispose`](https://nodejs.org/api/fs.html#filehandlesymbolasyncdispose));
  unclosed handles emit a process warning and rely on unreliable GC cleanup.
- **Offset and concurrent-writer traps:** `handle.readFile()` starts at the
  current file offset (prior positionless reads shift it); with concurrent
  writers, `stat().size` before `readFile()` still requires immutability or
  bounded reads.
- **`chmod()` mode:** `handle.chmod()` stays identity-bound even on platforms
  permitting it on read-only handles; pick an access mode matching the required
  handle operations.

## Select flags and validate after opening

Numeric [`fs.constants`](https://nodejs.org/api/fs.html#file-open-constants)
flags vary in availability and behavior by OS. On POSIX shared/untrusted paths,
combine `O_NOFOLLOW` (refuses a final symlink only—does **not** protect mutable
parent dirs) and `O_NONBLOCK` (avoids blocking on a planted FIFO—does **not**
prove regular-file type), then require `handle.stat().isFile()` to reject dirs,
devices, and other kinds (`stat()` cannot replace `O_NONBLOCK` when opening a
FIFO blocks). Reserve `O_CREAT | O_EXCL` for exclusive-creation contracts,
never as a blanket flag on ordinary private reads/writes.

## Account for the parent-directory gap

As of Node.js v26.7.0 docs, [`node:fs`](https://nodejs.org/api/fs.html) exposes
no POSIX `openat`, `fstatat`, `renameat`, `linkat`, or `unlinkat` equivalents:
Node.js can pass `O_NOFOLLOW` on a full path, not pin a directory handle for
relative final-name resolution. Rechecking parent `dev`/`ino` before and after
`open()` detects persistent swaps where `dev`/`ino` identify directories, but
only narrows the race against a swap-and-restore. State this residual
explicitly; if the security boundary requires closing it, delegate to a trusted
component exposing platform containment or redesign so untrusted actors cannot
mutate parent directories.

## Use pathname primitives for directory-entry effects

`link`, `rename`, and `unlink` operate on directory entries; keep check/use
windows small and prefer single-op conflict enforcement—`open` with
`O_CREAT | O_EXCL` claims a new name, and `fsPromises.link()` reports `EEXIST`
when occupied on supported POSIX filesystems (hard links require compatible
filesystem/platform support). Retain filesystem atomic conflict checks across
processes for quotas or shared state.

## Classify filesystem errors narrowly

`err.code` varies by operation and platform: map only defined expected outcomes
(`ENOENT` absent, `EEXIST` conflict), leaving operational errors (`EACCES`,
`EIO`, unsupported flags) intact rather than laundering them into "missing."
Final-symlink refusal codes are OS-dependent—verify per supported platform and
keep open-error classification separate from post-open `stats.isFile()`.

# Node.js filesystem identity primitives

## Scope

This document maps [filesystem identity invariants](../filesystems/pathnames-and-resource-identity.md)
to documented Node.js `node:fs` and `node:fs/promises` APIs. It owns
`FileHandle` use and lifetime, open flags, errors, atomic pathname primitives,
and missing directory-relative APIs; general invariants, operating-system
guarantees, and application storage rules are outside its scope.

## When to update

Update when a supported Node.js release changes handles, resource management,
flags, streams, errors, or directory-relative operations, or operating systems
expose materially different behavior through these APIs.

## Competing-actor and namespace-trust gate

When no untrusted or uncoordinated competing actor shares the directory
namespace, ordinary Node.js reads/writes or straightforward atomic temp-file +
rename suffice without
`O_NOFOLLOW`, `O_NONBLOCK`, `O_EXCL`, `handle.stat().isFile()`, or FIFO/symlink
race suites. This includes a single-user container's private `tmpfs` and an
exclusive app directory with no untrusted local actors. Retain the hardening
below and race tests for shared temp directories, multi-user hosts,
untrusted-path boundaries, and containment roots. Trusted local cooperators
still need coordination for conflicting operations; a dedicated race suite is
warranted when a competing actor can reach the namespace.

## Keep identity-sensitive work on one `FileHandle`

When identity is sensitive, `fsPromises.open()` returns a `FileHandle` wrapping
a numeric file descriptor. Use that handle for facts or effects that must apply
to the same file:

- `filehandle.stat()` instead of a later `stat(path)`;
- `filehandle.read()`, `filehandle.readFile()`, or `filehandle.createReadStream()` instead of reopening the path;
- `filehandle.chmod()` instead of `chmod(path)`; and
- metadata derived from the same handle that will supply the bytes.

Return `{handle, metadata}` rather than `{path, metadata}` that invites another
lookup. State whether the caller closes the handle or transfers it to a stream
that closes it.

A minimal ownership pattern for a competing-actor boundary is:

```ts
import { open } from "node:fs/promises";

const handle = await open(candidatePath, flagsForTheTargetPlatform);
try {
  const stats = await handle.stat();
  if (!stats.isFile()) throw new Error("expected a regular file");
  const bytes = await handle.readFile();
  // Use facts and bytes from this handle.
} finally {
  await handle.close();
}
```

With explicit resource management, `await using handle = await open(...)`
invokes `filehandle[Symbol.asyncDispose]()` at scope exit. An unclosed handle
attempts automatic descriptor cleanup and emits a process warning, but this
fallback is unreliable; explicitly close handles or use `await using`. Make
ownership transfer and stream `autoClose` policy explicit.

## Select flags and validate after opening

At a competing-actor boundary, numeric flags from `fs.constants` expose
operating-system facilities; availability and behavior are platform-specific.

For shared or untrusted paths on POSIX, use `O_NOFOLLOW` to refuse a final
symbolic link and `O_NONBLOCK` to avoid waiting on a planted FIFO when
available; then require `handle.stat().isFile()` before content work to reject
directories, devices, and other unexpected kinds. `O_NOFOLLOW` applies only to
the final pathname component; it does not secure mutable parent directories.
`O_NONBLOCK` does not establish regular-file type, and `handle.stat()` cannot
replace the flag when opening a FIFO could block. Use `O_EXCL` with `O_CREAT`
when exclusive creation is the contract, not as a blanket flag for ordinary
private reads/writes.

Choose access mode for the handle operation: `filehandle.chmod()` is
identity-bound even when a platform permits it on a read-only handle.

A handle pins the object, not its content: size followed by `readFile()` still
needs immutability or a bounded-read guarantee with concurrent writers.
`filehandle.readFile()` starts at the current position; prior reads without an
explicit position can change its result.

## Account for the parent-directory gap

As of the Node.js v26.7.0 API documentation, `node:fs` does not expose POSIX `openat`, `fstatat`, `renameat`, `linkat`, or `unlinkat` equivalents. On supporting POSIX platforms, Node.js can therefore open a full pathname with `O_NOFOLLOW`, but it cannot pin a directory handle and resolve the final name relative to that directory through the documented API.

On platforms where `dev` and `ino` are meaningful identities, rechecking a parent before and after opening a child can detect a replacement that persists, but it only narrows the race: a parent can be swapped for the open and restored before the recheck. State this residual explicitly. If the security boundary requires closing it, use a platform facility exposed through another trusted component or redesign so untrusted actors cannot mutate the parent namespace.

## Use pathname primitives for directory-entry effects

Node.js `link`, `rename`, and `unlink` operate on directory entries. Keep
their check/use sequence small and prefer a primitive that enforces the conflict
rule in one operation.

Exclusive `open` using `O_CREAT | O_EXCL` claims a new pathname;
`fsPromises.link()` reports `EEXIST` when a destination is occupied on
supported POSIX systems. Hard links require compatible filesystem/platform
support. A JavaScript mutex coordinates local callers, not another process;
retain the filesystem's atomic conflict check for quota or other shared state.

## Classify filesystem errors narrowly

Node.js surfaces operating-system failures through error objects whose `code` values vary by operation and platform. Map only codes that the application has defined as an expected outcome. `ENOENT` can represent an absent path and `EEXIST` a naming conflict; failures such as `EACCES`, `EIO`, or an unsupported flag should normally remain operational errors rather than being laundered into “missing.”

The error from refusing a final symlink is also platform-dependent. Do not assume one code without verifying every supported operating system, and keep error classification separate from the post-open `stats.isFile()` type check.

## References

- [Node.js file system documentation](https://nodejs.org/api/fs.html)
- [Node.js `FileHandle`](https://nodejs.org/api/fs.html#class-filehandle)
- [Node.js file open constants](https://nodejs.org/api/fs.html#file-open-constants)
- [Node.js `fsPromises.open()`](https://nodejs.org/api/fs.html#fspromisesopenpath-flags-mode)
- [Node.js `filehandle[Symbol.asyncDispose]()`](https://nodejs.org/api/fs.html#filehandlesymbolasyncdispose)

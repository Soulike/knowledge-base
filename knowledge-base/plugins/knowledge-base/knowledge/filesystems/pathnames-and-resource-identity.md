# Pathnames and filesystem resource identity

## Scope

This document defines language- and runtime-independent invariants for
pathname resolution, access, reads, mutations, rollback, and race testing when
another actor can change the filesystem namespace. It owns resource identity,
handle-bound work, access at use, namespace mutation, coordination, and
rollback; runtime API mappings, filesystem atomicity guarantees, asynchronous
programming, and application storage policy are outside its scope.

## When to update

Update when filesystem primitives change identity or namespace guarantees, or
real failures expose a check/use race, stale authorization, coordination or
rollback hazard, or testing gap.

## Competing-actor and namespace-trust gate

When no untrusted or uncoordinated competing actor shares the directory
namespace, plain reads and writes or straightforward atomic temp-file + rename
suffice for ordinary
status or private storage; dedicated flags and race suites add no protection.
For example, a single-user container's private `tmpfs` or an exclusive app
directory with no untrusted local actors does not need `O_NOFOLLOW`,
`O_NONBLOCK`, `O_EXCL`, or FIFO/symlink race tests merely because it uses
multi-step pathname operations; Node.js `handle.stat().isFile()` is likewise
unneeded there as an adversarial type check. Keep identity hardening and race
tests when actors share the namespace, including shared temp directories,
multi-user hosts, untrusted-path boundaries, and containment roots. A trusted
local cooperator still needs coordination for its own competing operations.

## A pathname is a lookup, not an identity

A pathname tells the filesystem how to look up an object at the instant an operation resolves it. The same pathname can identify a different object on the next operation because a file, symbolic link, or parent directory was renamed, removed, or replaced. Conversely, an opened object can remain usable after its former name is removed or rebound.

Every pathname call performs another lookup: `stat` or `lstat` does not pin a
later `read`, `chmod`, `rename`, or `unlink`. Checking the final component
for a symbolic link does not pin its parents.

An asynchronous suspension makes interleavings easy to see, but another
thread, process, tool, or host can change the namespace between two synchronous
calls as well. Define the competing actors before choosing a safeguard.

## Resolve once, then operate through the opened handle

When correctness requires several observations or effects to concern the same object, open it once, validate it through the resulting descriptor or handle, and keep the dependent work on that handle whenever the platform permits. Typical handle-relative operations include reading, streaming, inspecting metadata, and changing file metadata.

At API seams, return the opened handle with facts measured from it rather than
path plus metadata that invite another lookup. Assign one owner for closing
or transferring the handle.

An opened handle pins identity, not immutable content: another writer with
access can still change bytes or length. Strict content or size may require
immutability, locking, a snapshot, or bounded streaming. The initial open
still resolves a pathname; directory-handle-relative operations anchor it to
an opened parent, but containment separately requires a primitive preventing
escape.

## Check access at the point of use

A pathname returned by an earlier list, search, metadata, or preview response is still untrusted when a later request asks to read or mutate it. The client can alter the request, and the namespace or server-side resource set can change between responses. An earlier response proves what was visible then; it is not a reusable authorization grant.

Resolve the current comparison base, root, tenant, or other owning context through one server-side authority, compute the permitted resource set for that context, resolve the requested pathname under the same contract, and check whether the caller may perform the requested operation on the resolved object immediately before the content operation. List and per-resource operations must agree on this resolution contract rather than reconstructing it independently in different routes or clients.

Containment, file type, size, count, and content-classification limits belong at the boundary that performs the read or mutation. A caller may apply the same checks for earlier feedback, but those checks are defense in depth and cannot replace enforcement at the sink.

## Treat namespace mutation as a separate class of operation

Creating, removing, or moving a directory entry is distinct from mutating the
opened object and cannot generally use its handle.

Prefer directory-handle-relative APIs such as POSIX `*at` when available.
Ordinary `*at` calls are not containment boundaries: absolute paths ignore
the handle; `..` or symlinks can escape. For containment use a platform
facility such as Linux [`openat2()`](https://man7.org/linux/man-pages/man2/openat2.2.html)
with `RESOLVE_BENEATH` or `RESOLVE_IN_ROOT`. Otherwise use a single kernel
operation with the needed atomic property, revalidate the parent close to the
mutation, and record residual races; shortening a check/use gap is not
atomicity.

Atomicity is operation-, platform-, and filesystem-specific. Exclusive creation, no-replace renames, and hard-link placement have different availability and cross-filesystem behavior. Verify the exact primitive on every supported local or network filesystem instead of transferring a guarantee from another environment.

## Match coordination to every competing actor

An in-process mutex coordinates only code that acquires that mutex. It is appropriate when all competing operations are owned by the same process, but it cannot exclude another process or an external tool that writes the same directory.

Use filesystem-enforced atomic operations for conflicts with actors outside the lock domain. For invariants derived from directory state, such as unique-name selection, file counts, or byte quotas, couple admission to the final namespace mutation: observe committed state and perform the commit within one coordination boundary. Counting a temporary file before it is committed, or checking quota outside the placement boundary, creates a second state that can drift from the namespace.

## Make rollback identity-aware

After failure or a lost race, the original pathname is especially untrustworthy.
Undo through the original handle when possible. If rollback must resolve a name
again, retain identity and prior state to prove it still denotes the object
changed by the forward operation.

Skip the undo when the original object is gone, the parent directory changed, or the name now denotes a replacement. A best-effort cleanup that modifies a replacement is worse than leaving the original side effect in place. Preserve the primary failure as well: cleanup failure should not silently replace the reason the operation was already failing unless the cleanup error is itself the required outcome.

## Test the interleaving, not its probability

When a competing actor can reach the namespace, force the relevant ordering
with a barrier, hook, or controlled replacement rather than hoping concurrent
work exposes it. Insert the competing action after the last validation and
before the path-based use under test.

Exercise at least these distinct cases when they are in scope:

- replace the final entry with another regular file or a symbolic link;
- rename a validated parent directory and put another directory or link at its old name;
- substitute a directory, FIFO, or device for an expected regular file;
- interleave two cooperating API operations that should be serialized; and
- change or remove the object before identity-aware rollback begins.

Assert the safety property at the public seam: the replacement or out-of-scope object was not read or modified, the committed result describes the object actually used, cleanup did not touch a new occupant, and every opened handle was closed.

## References

- [MITRE CWE-367: Time-of-check Time-of-use Race Condition](https://cwe.mitre.org/data/definitions/367.html)
- [Linux `open(2)` and `openat(2)`](https://man7.org/linux/man-pages/man2/open.2.html)
- [Linux `openat2(2)`](https://man7.org/linux/man-pages/man2/openat2.2.html)
- [Linux `unlink(2)` and `unlinkat(2)`](https://man7.org/linux/man-pages/man2/unlink.2.html)

# Pathnames and filesystem resource identity

## Scope

This document defines language- and runtime-independent invariants for
pathname resolution, access checks, handle-bound work, namespace mutations,
coordination, rollback, and race verification when another actor can modify
the filesystem namespace. Runtime API mappings, filesystem-specific atomicity
guarantees, asynchronous programming, and application storage policy are
outside its scope.

## When to update

Update when filesystem primitives change identity or namespace guarantees, or
real failures expose a check/use race, stale authorization, coordination or
rollback hazard, or testing gap.

## Competing-actor and namespace-trust gate

Match hardening to reachable actors. Where no untrusted or uncoordinated actor
shares the namespace (e.g., a single-user container's private `tmpfs` or an
exclusive app directory without untrusted local actors), plain reads/writes or
atomic temp-file + rename suffice; `O_NOFOLLOW`, `O_NONBLOCK`, `O_EXCL`,
adversarial `handle.stat().isFile()` checks, and FIFO/symlink race suites add
no protection. Retain identity hardening and race tests for shared namespaces
(shared temp dirs, multi-user hosts, untrusted-path boundaries, containment
roots); trusted local cooperators still need coordination for conflicting
operations.

## A pathname is a lookup, not an identity

A pathname resolves an object at one instant: a subsequent call can resolve a
different object after file, symlink, or parent-directory mutation, while an
opened object stays usable after its name is unlinked or rebound (TOCTOU,
[CWE-367](https://cwe.mitre.org/data/definitions/367.html)).

- Every pathname call re-resolves: `stat`/`lstat` never pins a later `read`,
  `chmod`, `rename`, or `unlink`, and checking the final symlink never pins
  parent directories.
- External threads, processes, tools, or hosts race between synchronous calls
  just as across `await` points; identify competing actors before choosing
  safeguards.

## Resolve once, then operate through the opened handle

When multiple observations or effects must target one object, open it once,
validate through the handle, and keep dependent reads, streams, and metadata
reads/writes on that handle where the platform permits. Across API seams,
return `{handle, metadata}` measured from the handle (never path + metadata
inviting re-lookup) with one explicit close or transfer owner.

**Identity vs. content and containment traps:** An opened handle pins object
identity, not immutable content—concurrent writers can still alter bytes or
length, requiring immutability, locking, a snapshot, or bounded streaming for
strict content/size invariants. Initial `open` still resolves a pathname;
directory-handle-relative opens anchor to an opened parent, while containment
separately requires an escape-preventing primitive.

## Check access at the point of use

Pathnames from earlier list, search, metadata, or preview responses are
untrusted on later read/mutate requests (clients can alter inputs and the
namespace or resource set can drift); earlier visibility is not a reusable
authorization grant. Resolve the current owning context (base, root, tenant),
permitted resource set, and requested pathname through one server-side
authority shared by list and per-resource routes, and enforce authorization,
containment, file type, size, count, and content-classification limits at the
read/mutation sink (caller checks are defense in depth only).

## Treat namespace mutation as a separate class of operation

Creating, removing, or moving directory entries mutates the namespace rather
than an opened object and cannot generally use its handle.

- Prefer directory-handle-relative POSIX `*at` APIs
  ([`openat(2)`](https://man7.org/linux/man-pages/man2/open.2.html),
  [`unlinkat(2)`](https://man7.org/linux/man-pages/man2/unlink.2.html)), but
  **ordinary `*at` calls are not containment boundaries**: absolute paths
  ignore the handle, and `..` or symlinks escape.
- Enforce containment via a dedicated kernel facility such as Linux
  [`openat2()`](https://man7.org/linux/man-pages/man2/openat2.2.html)
  (`RESOLVE_BENEATH` or `RESOLVE_IN_ROOT`). Otherwise use a single atomic
  kernel op, revalidate the parent close to mutation, and record residual
  races—shortening a check/use window is not atomicity.
- Atomicity (exclusive create, no-replace rename, hard-link placement) is
  operation-, platform-, and filesystem-specific (including cross-filesystem
  and network filesystems); verify the exact primitive on every supported
  filesystem.

## Match coordination to every competing actor

An in-process mutex coordinates only callers acquiring it and never excludes
external processes or tools writing the same directory; use filesystem-enforced
atomic primitives against actors outside the lock domain. Couple
directory-state invariants (unique names, file counts, byte quotas) to final
namespace commit within one coordination boundary—counting uncommitted temp
files or checking quota outside placement drifts from committed state.

## Make rollback identity-aware

After failure or a lost race, the original pathname is untrustworthy: undo via
the original handle when possible, or retain identity and prior state to verify
a re-resolved name still denotes the forward-mutated object. Skip undo if the
original object is gone, the parent changed, or a replacement occupies the
name (mutating a replacement is worse than leaving the original side effect).
Preserve the primary failure so cleanup errors do not silently mask it unless
the cleanup error is itself the required outcome.

## Test the interleaving, not its probability

Where a competing actor can reach the namespace, force critical orderings
deterministically (barrier, hook, or controlled replacement) between last
validation and path-based use rather than relying on probabilistic concurrency.
Cover reachable race classes—final-entry swap (regular file/symlink),
validated parent rename/swap, non-regular substitution (directory, FIFO,
device), serialized cooperating-API overlap, and pre-rollback change/removal—
and assert at the public seam that replacement/out-of-scope objects stayed
untouched, committed results match the actual object used, cleanup spared new
occupants, and every handle closed.

# Path-length compatibility

## Scope

This document defines path-length compatibility boundaries, consumer opt-in
limits, operation-scoped settings, cleanup constraints, and platform evidence
requirements for pathname-based filesystem operations across supported hosts
and tools.

## When to update

Update this document when supported operating systems, filesystems, runtimes,
or tools change their path-length limits, accepted pathname forms, or long-path
opt-ins, or when an observed failure exposes a new path-growth, consumer,
cleanup, or verification trap.

## Evaluate complete paths and component limits

Assess and protect path-length compatibility during design and review for every
pathname operation at the boundary owning path construction, admission, or
compatibility policy. Paths within the supported contract must complete; paths
outside it require deliberate rejection and cleanup.

- **Hidden path growth:** Relative paths and short roots mask final length.
  Account for actual root, separators, temp/staging dirs, nested outputs,
  generated names, backup suffixes, and rollback locations at every
  materialization point. For another revision or payload, inspect its admitted
  paths rather than the current checkout; dependency installation and builds
  add deeper paths beyond that inventory.
- **Whole-path vs. component limits:** Check both in the representation and
  units each consumer accepts; a shorter root cuts total length but cannot fix
  an overlong filename component.
- **Preflight vs. proof:** String-length math is preflight evidence only, never
  proof that the real consumer accepts the path.

## Verify every participating consumer

OS APIs, runtimes, VCS tools, shells, package managers, archive libraries,
native programs, and cleanup utilities on one machine have independent limits
and opt-ins; one consumer's success never transfers to the next.

- **Windows:** [Microsoft's Windows path-length documentation](https://learn.microsoft.com/en-us/windows/win32/fileio/maximum-file-path-limitation)
  covers `MAX_PATH`, extended-length forms, and both the system setting and
  application opt-in needed to lift `MAX_PATH` on affected Win32 APIs.
  Component limits still apply, and the shell can differ from filesystem APIs;
  no universal check equals comparing a language string's length to 260.
- **Git for Windows:** [Git for Windows](https://gitforwindows.org/git-cannot-create-a-file-or-directory-with-a-long-path.html)
  disables long paths by default. `core.longpaths` enables them for C-based Git
  commands, while scripted commands can still fail, and it grants zero
  compatibility to package managers, build tools, runtimes, or separate cleanup
  utilities.

## Carry compatibility policy through cleanup and rollback

Scope compatibility options to the operation rather than mutating global
user/machine config—e.g., pass
[`git -c core.longpaths=true`](https://git-scm.com/docs/git#Documentation/git.txt--cnamevalue)
to every owned Git invocation that needs it, including creation and removal.

When a required consumer remains incompatible, use an application-owned shorter
root or reject before publishing partial state. Preflight known limits before
materialization, and keep staging cleanup compatible on later dependency or
output failures. Preserve the failing stage and underlying diagnostic to
attribute failures to the actual consumer.

## Ground compatibility claims in platform evidence

Cover near-boundary paths (with prefix/suffix growth), root changes lengthening
unchanged relative paths, rejection or shorter-root fallback for incompatible
consumers, and post-failure cleanup/rollback (including independently
configured cleanup consumers), asserting required outcomes and filesystem state
against missing options, wrong root construction, or incompatible cleanup.

An option-forwarding test proves only the invocation contract; native path
handling requires exercising the real component on each supported platform
(e.g., real Windows worktree creation, use, removal, plus each downstream
package/build tool before claiming end-to-end support). Record platform, tool
versions, pathname form, root, and exercised lifecycle; report unavailable
platform evidence as unverified.

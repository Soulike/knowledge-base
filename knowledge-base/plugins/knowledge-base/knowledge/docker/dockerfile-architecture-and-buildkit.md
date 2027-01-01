# Dockerfile architecture and BuildKit builds

## Scope

This document defines structural boundaries, multi-image orchestration, layering
invariants, and BuildKit mechanics for maintainable, cache-efficient container
builds.

## When to update

Update this document when Docker BuildKit, the `docker/dockerfile:1` frontend,
Docker Buildx Bake, Compose Build, or OverlayFS changes stage-graph evaluation,
named-context or `.dockerignore` lookup semantics, mount or `COPY` flags, or
multi-platform build behavior, or when real container-build work exposes a
missing structural boundary, cache trap, or version fallback.

## Start from the BuildKit stage graph

Declare `# syntax=docker/dockerfile:1` on line 1 of every maintained
`Dockerfile` ([frontend syntax](https://docs.docker.com/build/buildkit/frontend/))
so BuildKit uses the latest stable `1.x.x` parser independently of the host
Docker daemon. Pin `docker/dockerfile:1-labs` to an exact version if used in
production; experimental syntax has no backward-compatibility guarantee.

Design for BuildKit's concurrent LLB graph
([multi-stage builds](https://docs.docker.com/build/building/multi-stage/)):

- **Lazy pruning and concurrency:** `--target <stage>` builds only ancestor
  stages of `<stage>` and skips unrelated siblings; independent stages run
  concurrently and synchronize at `COPY --from=...` or
  `RUN --mount=type=bind,from=...`.
- **Named stages:** Name every stage (`FROM ... AS <name>`) and reference it by
  name; numeric indices (`COPY --from=0`) break on reorder.
- **`ARG TARGETSTAGE` cache split:** Referencing built-in `ARG TARGETSTAGE` in
  shared base `RUN` steps splits that cache per target; use it only when
  per-target divergence is intentional.

## Choose between one multi-stage Dockerfile and multiple Dockerfiles

Split by **shared source tree and build outputs** versus **independent
lifecycle, runtime stack, and build context**—never by line count.

- **One multi-stage `Dockerfile` (`--target`):** Variants sharing a source
  subtree, toolchain, or compiled artifacts (`base` → `deps` → `build` →
  `dev`/`test`/`lint`/`prod`/`debug`) and one context; copy-pasting
  `Dockerfile.dev`/`test`/`prod` creates configuration drift.
- **Multiple `Dockerfile`s:** Distinct deployable services or divergent runtime
  stacks (`api`, `worker`, `migrations`) needing isolated contexts,
  `.dockerignore` rules, and CI rebuild paths; one giant root `Dockerfile`
  couples lifecycles and churns caches.

Separate build and runtime stages when a target has a build toolchain.

### Coordinate multiple Dockerfiles without duplication

- **[Docker Buildx Bake](https://docs.docker.com/build/bake/reference/)
  (`docker-bake.hcl`):** Define one `target` per image (`context`, `dockerfile`,
  `target`, `platforms`), run builds concurrently via `group` (with
  `output = ["type=cacheonly"]` for non-export lint/test targets), share
  `args`/`labels`/`platforms`/`attest` via `inherits = ["_common"]`, expand
  uniform variants via `matrix`, and chain `Dockerfile`s via
  `contexts = { base = "target:base-image" }` (`FROM base` / `COPY --from=base`
  inside BuildKit without pushing intermediate images). Keep `compose.yaml` (and
  `additional_contexts`) for local runtime/dev builds, layering
  `docker-bake.hcl` on top of `compose.yaml` for matrices, inheritance,
  cross-target contexts, multi-platform releases, and attestations.
- **Named build contexts (`--build-context name=VALUE`):** Attach extra local
  directories, `docker-image://...` images, OCI layouts, or Bake targets and
  consume them via `FROM name`, `COPY --from=name`, or
  `RUN --mount=type=bind,from=name`
  ([build contexts](https://docs.docker.com/build/concepts/context/)). In
  monorepos, keep the primary context narrow (`./services/api`) and attach
  shared libraries (`--build-context shared=./libs/shared`).
- **Per-Dockerfile `.dockerignore`:** Place `<dockerfile-name>.dockerignore`
  (e.g., `docker/api.Dockerfile.dockerignore`) beside its `Dockerfile`; BuildKit
  prioritizes it over the context-root `.dockerignore`.

## Replace shell branching in RUN with conditional stage dispatch

`ARG`-driven `if/else` in `RUN` invalidates the entire layer on any branch or
flag edit, risks leaving dev artifacts in production layers, impairs static
analysis, and cannot branch declarative directives (`USER`, `CMD`, `ENTRYPOINT`,
`ENV`, `COPY --chown`).

Use BuildKit **conditional stage dispatch** (or expose `--target` stages
directly when callers already select targets explicitly):

```dockerfile
# syntax=docker/dockerfile:1
# Global ARG before the first FROM enables interpolation in later FROMs.
ARG APP_ENV=production
FROM debian:bookworm-slim AS base

FROM base AS variant-development
CMD ["app", "--dev"]

FROM base AS variant-production
USER 10001:10001
CMD ["app"]

FROM variant-${APP_ENV} AS final
```

BuildKit prunes unselected variants lazily with independent caches and
declarative directives. When variant axes multiply combinatorially, switch to a
Bake `matrix` or separate `Dockerfile`s.

## Draw a clear boundary between inline RUN and extracted scripts

- **Keep inline:** Package installs, directory setup, and short linear build
  commands (line continuations or heredocs) stay inline for audit transparency;
  avoid opaque wrappers like `RUN ./install-all.sh`.
- **Extract to versioned scripts:** Loops, helper functions, non-trivial
  argument parsing, error recovery, and runtime entrypoints
  (`docker-entrypoint.sh`) belong in standalone scripts linted by `shellcheck`
  and tested independently.
- **Build-time helpers (`RUN --mount=type=bind`):** Mount read-only for one
  `RUN`
  (`RUN --mount=type=bind,source=scripts/build-step.sh,target=/tmp/build-step.sh /tmp/build-step.sh`)
  so zero bytes enter image layers while BuildKit checksums the source for cache
  invalidation.
- **Runtime entrypoints (`COPY --chmod=755`):** Apply permissions during `COPY`.
  Octal modes (`755`) are broadly portable; symbolic modes (`+x`,
  `u=rwX,go=rX`) require Dockerfile frontend `1.14+`
  ([Dockerfile reference](https://docs.docker.com/reference/dockerfile/)).

## Make shell instructions fail closed

- **Heredoc `set -e`:** Multi-line `RUN <<EOF` scripts ignore intermediate
  command failures unless `set -e` (`set -eu` or `set -eux`) is explicit inside
  the heredoc.
- **Pipeline `pipefail`:** Default `/bin/sh -c` returns only the last command's
  exit code in `cmd1 | cmd2`, and Debian `/bin/sh` (`dash`) lacks `pipefail`. In
  stages with `bash`, declare `SHELL ["/bin/bash", "-euo", "pipefail", "-c"]`
  (applies to subsequent shell-form `RUN`, `CMD`, and `ENTRYPOINT`) or use a
  `#!/usr/bin/env bash` heredoc shebang. In minimal POSIX `sh`/`ash` images,
  write downloads to a file and verify exit status and checksums explicitly.
- **Heredoc variable quoting:** Unquoted `COPY <<-EOT /path` expands `${VAR}` at
  build time; quote the delimiter (`COPY <<-'EOT' /path`) to keep variables
  literal for runtime evaluation.

## Layer by change frequency and atomic lifecycle, not minimum layer count

Under the
[OCI Image Config](https://github.com/opencontainers/image-spec/blob/main/config.md),
metadata-only instructions (`ENV`, `LABEL`, `CMD`, `USER`) emit
`empty_layer: true` with no filesystem layer. **`WORKDIR` trap:** `WORKDIR` is
metadata-only only when its target directory already exists; missing directories
are created on the filesystem.

- **Order least-to-most volatile:** Base image → system packages → lockfiles and
  dependencies → application source, so routine edits reuse dependency layers.
- **Merge into one `RUN` only for atomic lifecycle or cache coupling:**
  - **Index consistency:** Keep `apt-get update` and `apt-get install` in one
    `RUN`; a cached stale index breaks later package changes.
  - **No lower-layer debris:** Deleting an earlier-layer file writes an
    OverlayFS whiteout without shrinking the lower layer; clean temp files in
    the creating `RUN`.
  - **Layer ceiling:** Consolidate scattered tiny `COPY` calls near `overlay2`'s
    128-lower-layer limit.

## Use BuildKit mounts, modern COPY flags, and native cross-compilation

See the
[Dockerfile reference](https://docs.docker.com/reference/dockerfile/) for full
flag syntax; observe these invariants and version boundaries:

- **`RUN --mount=type=cache`:** Persists package/compiler caches outside image
  layers. Because `sharing=shared` is the default, explicitly set
  `sharing=locked` for non-concurrent package managers (`apt`). On Debian/Ubuntu
  images caching `/var/cache/apt`, first remove
  `/etc/apt/apt.conf.d/docker-clean` and set
  `Binary::apt::APT::Keep-Downloaded-Packages "true";` or `apt` purges `.deb`
  files immediately. **Local-only trap:** BuildKit stores cache mounts locally
  and never exports (`--cache-to`) or restores (`--cache-from`) them; builds
  must succeed on an empty cache.
- **`RUN --mount=type=bind`:** Mounts lockfiles, manifests, source, or scripts
  for one `RUN` without `COPY` layers; even with `rw`, writes are discarded when
  the step ends.
- **`RUN --mount=type=secret` and `type=ssh`:** Set `required=true` when a
  missing secret must fail the build; secret values do not enter BuildKit cache
  keys. Direct env mounting (`--mount=type=secret,id=...,env=...`) requires
  Dockerfile frontend `v1.10.0+`; on older frontends, read `/run/secrets/<id>`.
- **`COPY --link`:** Emits rebaseable layers independent of prior stages/base
  updates. **Three constraints:** (1) ignores destination symlinks, (2) replaces
  existing target directory permissions with the copied layer's directory mode
  (watch `/tmp`), and (3) `--chown` requires **numeric UID/GID** because the
  empty link target has no `/etc/passwd` or `/etc/group`.
- **`COPY --parents` and `COPY --exclude`:** `COPY --parents` preserves source
  hierarchies (`/./` anchors, `**` globs) for collision-free monorepo manifest
  copies; stabilized in **BuildKit `v0.26.0` (November 2025)**—fall back to
  explicit `COPY` or `RUN --mount=type=bind` on older builders. `COPY --exclude`
  filters narrower than `.dockerignore` for a single `COPY`.
- **Native cross-compilation over QEMU:** Compile natively on
  `FROM --platform=$BUILDPLATFORM <toolchain> AS build` using BuildKit's
  predefined `ARG TARGETOS` and `ARG TARGETARCH` (plus `TARGETPLATFORM` /
  `TARGETVARIANT` as needed), copying only the built artifact into
  `FROM <runtime>`
  ([multi-platform builds](https://docs.docker.com/build/building/multi-platform/)).

## Recognize when an alternative image builder fits better

For many homogeneous services or strict declarative reproducibility, consider:

- **Cloud Native Buildpacks:** Platform-managed detection, uniform baselines,
  and automated base-image rebasing.
- **`ko` / `Jib`:** Daemonless layered OCI builds for pure Go without
  `cgo`/complex OS dependencies (`ko`) or JVM apps (`Jib`).
- **`apko` + `melange` or Nix `pkgs.dockerTools`:** Bit-for-bit reproducible
  declarative OCI assembly (or `apko` hardened base images consumed by minimal
  `Dockerfile`s).

## Converge iterative changes before delivery

- **Context-path parity:** Context-root and `.dockerignore` mismatches are a
  primary refactoring failure mode; verify that caller-supplied build contexts
  (CLI context arguments, local `--build-context` paths, and Bake `context`)
  resolve from the real invocation directory, and that every `COPY` and
  `--mount=type=bind` source resolves relative to its selected context or stage
  (`--from` / `from`, defaulting to the build-context root).
- **No stacked patch layers:** Fold diagnostic fixes into their owning stage so
  compensating `RUN` patches never accumulate at the bottom.
- **Cache-independent build and startup:** Targets must pass a clean build
  (`--no-cache` or clean CI) and start their runtime entrypoint cleanly without
  local builder cache state.

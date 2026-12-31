# Dockerfile architecture and BuildKit builds

## Scope

This document defines how to structure complex and multi-image container builds
with BuildKit and Docker Buildx so build definitions stay modular,
cache-efficient, and reviewable without collapsing into monolithic single-file
scripts. It covers choosing between a single multi-stage `Dockerfile` and
multiple coordinated `Dockerfile`s, replacing shell-branching sprawl with
conditional stage dispatch, isolating build contexts and `.dockerignore` files,
deciding when to keep instructions inline versus extracting scripts, layering by
change frequency and atomic lifecycle, applying BuildKit mounts, modern `COPY`
flags, and multi-platform cross-compilation with version fallbacks, and
recognizing when an alternative image builder fits better.

## When to update

Update this document when Docker BuildKit, the `docker/dockerfile:1` frontend,
Docker Buildx Bake, Compose Build, or OverlayFS changes stage-graph evaluation,
named-context or `.dockerignore` lookup semantics, mount or `COPY` flags, or
multi-platform build behavior, or when real container-build authoring or review
exposes a missing decomposition boundary, cache trap, or version fallback.

## Start from the BuildKit stage graph

Declare `# syntax=docker/dockerfile:1` on the first line of every maintained
`Dockerfile`. That directive tells BuildKit to load the latest stable `1.x.x`
external Dockerfile frontend so local developers and CI parse the same syntax
and receive frontend fixes independently of the host Docker daemon version.
Avoid `docker/dockerfile:1-labs` in production builds unless pinned to an exact
version, because experimental `labs` syntax does not guarantee backward
compatibility.

Design around BuildKit's LLB dependency graph rather than top-to-bottom script
execution:

- **Lazy stage pruning:** When building with `--target <stage>`, BuildKit builds
  only the ancestor stages required to produce `<stage>` and skips unrelated
  sibling stages (unlike legacy non-BuildKit builders, which execute stages
  sequentially).
- **Concurrent independent stages:** Stages without mutual dependencies (for
  example, parallel frontend and backend compilation, or independent `lint` and
  `test` stages) execute concurrently and synchronize only at `COPY --from=...`
  or `RUN --mount=type=bind,from=...`.
- **Named stages everywhere:** Always name stages (`FROM ... AS <name>`) and
  reference them by name rather than fragile numeric indices (`COPY --from=0`).
  Avoid referencing built-in `ARG TARGETSTAGE` inside shared base `RUN` steps
  unless you intentionally want separate caches per target.

## Choose between one multi-stage Dockerfile and multiple Dockerfiles

Decide file boundaries by **shared build artifacts and source tree** versus
**independent lifecycle, runtime stack, and build context**—never by arbitrary
line count. Prefer one multi-stage `Dockerfile` when targets derive from the
same repository subtree and share build outputs; split into multiple
`Dockerfile`s when images evolve independently or require different contexts.

| Dimension                     | One multi-stage `Dockerfile` (`--target`)                                                         | Multiple `Dockerfile`s + Bake / Compose orchestration                                                    |
| ----------------------------- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| **Source and build coupling** | Variants of one artifact (`base` → `deps` → `build` → `dev` / `test` / `lint` / `prod` / `debug`) | Distinct deployable services or unrelated utility images (`api`, `worker`, `migrations`, `seed`)         |
| **Runtime and dependencies**  | Shared toolchain or compiled outputs reused across downstream stages                              | Divergent base OS or runtime stacks that share no meaningful stages                                      |
| **Build context scope**       | One shared build context and `.dockerignore`                                                      | Narrow per-service contexts or distinct ignore rules to prevent cache churn from unrelated files         |
| **Change locality**           | Shared dependency updates should apply coherently to every variant together                       | Editing one service's image should stay isolated from unrelated images' definitions and CI rebuild paths |

Avoid both structural extremes: stuffing unrelated microservices into one giant
root `Dockerfile` couples independent lifecycles and bloats the build context,
while copy-pasting nearly identical `Dockerfile.dev`, `Dockerfile.test`, and
`Dockerfile.prod` files for the same service guarantees configuration drift.

Separate build and runtime stages when a target has a build toolchain; copy
compiled outputs and runtime dependencies into the runtime target. Expose
development, test, and debug variants as distinct targets. The
[runtime surface and debugging strategy](container-image-runtime-and-security.md#separate-build-toolchains-from-minimal-runtime-images)
determine what the final image needs.

### Coordinate multiple Dockerfiles without duplication

When a repository genuinely needs multiple `Dockerfile`s, coordinate them with
native BuildKit and Buildx mechanisms instead of fragile ad-hoc shell glue:

- **Docker Buildx Bake (`docker-bake.hcl` and Compose layering):** Define a
  `target` per image (each with its own `context`, `dockerfile`, `target` stage,
  and `platforms`) and group concurrent builds with `group` (using
  `output = ["type=cacheonly"]` for lint/test targets that should not export an
  image). Share common `args`, `labels`, `platforms`, and attestations through
  `inherits = ["_common"]`, expand uniform variants with `matrix`, and chain
  separate `Dockerfile`s directly via
  `contexts = { base = "target:base-image" }` so downstream `Dockerfile`s write
  `FROM base` or `COPY --from=base` inside BuildKit without pushing intermediate
  images. Use `compose.yaml` when coordinating local multi-container runtime
  services and dev builds (including Compose `additional_contexts`), and layer
  `docker-bake.hcl` on top when build orchestration needs matrices, shared
  target inheritance, cross-target contexts, multi-platform releases, or
  attestation settings.
- **Named build contexts (`--build-context name=VALUE`):** Attach extra local
  directories, images (`docker-image://...`), OCI layouts, or Bake targets
  alongside the primary context and consume them via `FROM name`,
  `COPY --from=name`, or `RUN --mount=type=bind,from=name`. In monorepos, this
  lets a service keep its primary context narrow (`./services/api`) while
  pulling shared libraries (`--build-context shared=./libs/shared`) without
  sending the entire repository root as context.
- **Per-Dockerfile `.dockerignore`:** Place `<dockerfile-name>.dockerignore`
  (for example, `docker/api.Dockerfile.dockerignore`) in the same directory as
  that `Dockerfile`. BuildKit prioritizes it over the context root's
  `.dockerignore`, isolating each image's context when multiple `Dockerfile`s
  must share a parent directory.

## Replace shell branching in RUN with conditional stage dispatch

Do not turn a `Dockerfile` into a shell dispatcher with `ARG`-driven
`if [ "$APP_ENV" = "prod" ]; then ... else ... fi` blocks inside `RUN`. Shell
branching invalidates an entire `RUN` layer whenever any branch or flag changes,
risks leaving dev artifacts in production layers, impairs static analysis, and
cannot branch declarative directives such as `USER`, `CMD`, `ENTRYPOINT`, `ENV`,
or `COPY --chown`.

Use BuildKit **conditional stage dispatch** instead—or expose distinct
`--target` stages directly when callers already select targets explicitly:

```dockerfile
# syntax=docker/dockerfile:1
# Global ARG before the first FROM is required for interpolation in later FROMs.
ARG APP_ENV=production

FROM golang:1.24 AS builder
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -o /out/app ./cmd/app

FROM debian:bookworm-slim AS base
WORKDIR /app

FROM base AS variant-development
COPY --from=builder /out/app /usr/local/bin/app
CMD ["app", "--dev"]

FROM base AS variant-production
RUN groupadd -r -g 10001 app && useradd --no-log-init -r -u 10001 -g app app
COPY --from=builder --chown=10001:10001 /out/app /usr/local/bin/app
USER 10001:10001
CMD ["app"]

FROM variant-${APP_ENV} AS final
```

Because BuildKit prunes unreachable stages lazily, the unselected variant never
executes and each variant keeps clean declarative directives and independent
cache keys. If variant axes multiply combinatorially, switch to a Bake `matrix`
or separate `Dockerfile`s rather than generating dozens of stages in one file.

## Draw a clear boundary between inline RUN and extracted scripts

Balance audit transparency against script testability based on the step's role:

- **Keep concise setup inline:** Package installs, directory setup, and short
  linear build commands belong inline in the `Dockerfile` (using readable line
  continuations or heredocs) so reviewers can audit what the image installs
  without chasing opaque wrapper scripts such as `RUN ./install-all.sh`.
- **Extract complex logic and runtime entrypoints:** Move loops, helper
  functions, non-trivial argument parsing, error recovery, and container
  startup logic (`docker-entrypoint.sh`) into standalone versioned scripts that
  CI can lint directly with `shellcheck` and test independently.

Deliver build-time and runtime scripts differently:

- **Build-time helper scripts (`RUN --mount=type=bind`):** Mount the script
  read-only for the single `RUN` step
  (`RUN --mount=type=bind,source=scripts/build-step.sh,target=/tmp/build-step.sh /tmp/build-step.sh`).
  The script never enters any image layer, avoiding `COPY` + `rm` leftovers,
  while BuildKit still checksums the bound source for accurate cache
  invalidation.
- **Runtime entrypoint scripts (`COPY --chmod=755`):** Copy executable scripts
  with permissions applied directly. Prefer octal permissions (`755`) for broad
  compatibility; symbolic modes (`+x`, `u=rwX,go=rX`) require Dockerfile
  frontend `1.14+`.

## Make shell instructions fail closed

Handle three common shell pitfalls explicitly:

- **Enable `set -e` in multi-line heredocs:** Unlike `cmd1 && cmd2`, a
  multi-line `RUN <<EOF` script runs under `/bin/sh` or `bash` without failing
  on intermediate errors unless `set -e` (typically `set -eu` or `set -eux`) is
  set inside the heredoc.
- **Guard pipelines with a `pipefail`-capable shell:** Default `/bin/sh -c`
  returns only the final command's exit code in `cmd1 | cmd2`, silently masking
  upstream failures, and Debian's `/bin/sh` (`dash`) does not support
  `pipefail`. In stages that include `bash`, declare
  `SHELL ["/bin/bash", "-euo", "pipefail", "-c"]` (noting that `SHELL` applies
  to subsequent shell-form `RUN`, `CMD`, and `ENTRYPOINT` instructions) or use a
  `#!/usr/bin/env bash` shebang inside a heredoc. In minimal images with only
  POSIX `sh`/`ash`, avoid fragile pipelines by writing downloaded artifacts to a
  file and verifying exit status and checksums explicitly.
- **Quote heredoc delimiters when preserving runtime variables:** Unquoted
  `COPY <<-EOT /path` expands `${VAR}` at build time; quote the delimiter
  (`COPY <<-'EOT' /path`) so variables stay literal for runtime evaluation.

## Layer by change frequency and atomic lifecycle, not minimum layer count

Do not cram unrelated commands into one massive `RUN` solely to reduce layer
count. Under the OCI Image Specification, metadata-only instructions (`ENV`,
`LABEL`, `CMD`, `USER`) record `empty_layer: true` and do not create filesystem
layers; `WORKDIR` is only metadata-only when its target directory already
exists, because Dockerfile builds create missing `WORKDIR` directories on the
filesystem.

Instead, structure layers around two concrete rules:

1. **Order from least-frequently changed to most-frequently changed:** Place the
   base image, system packages, and language lockfiles plus dependency
   installation before copying volatile application source so routine code edits
   reuse cached dependency layers.
2. **Merge into one `RUN` only for atomic lifecycle or cache coupling:**
   - **Cache consistency:** Keep `apt-get update` and `apt-get install` in the
     same `RUN`; splitting them lets a cached stale index break later package
     changes.
   - **No lower-layer debris:** Removing files created
     in an earlier layer writes an OverlayFS whiteout without shrinking the
     lower layer. Clean temporary files inside the same `RUN` that creates
     them; apply metadata during `COPY` when appropriate (see
     [runtime ownership](container-image-runtime-and-security.md#run-non-root-with-deterministic-ownership-and-read-only-compatibility)).
   - **Layer ceiling awareness:** Consolidate scattered tiny `COPY` calls when a
     build approaches `overlay2`'s 128-lower-layer limit.

## Use BuildKit mounts, modern COPY flags, and native cross-compilation

Replace fragile cache and monorepo workarounds with BuildKit primitives, noting
version prerequisites where older CI builders may still exist:

- **`RUN --mount=type=cache`:** Persist compiler and package-manager caches
  (`npm`, `pip`, `go-build`, `cargo`, `apt`) across local builds without adding
  them to image layers. Always set `sharing=locked` for package managers that do
  not tolerate concurrent writes (such as `apt`). When caching `/var/cache/apt`
  on Debian/Ubuntu base images, first remove `/etc/apt/apt.conf.d/docker-clean`
  and configure `Binary::apt::APT::Keep-Downloaded-Packages "true";` or `apt`
  will purge downloaded `.deb` files immediately. Never require a warm cache
  mount for correctness: BuildKit stores cache mounts locally on the builder and
  does **not** export them via `--cache-to` or restore them via `--cache-from`.
- **`RUN --mount=type=bind`:** Mount lockfiles, manifests, source trees, or
  scripts temporarily for one `RUN` without creating intermediate `COPY` layers
  (even with `rw`, writes are discarded after the step finishes).
- **`RUN --mount=type=secret` and `type=ssh`:** Set `required=true` whenever
  a missing secret must fail the build, and account for the fact that secret
  values do not enter BuildKit cache keys. Mounting directly into an environment
  variable (`--mount=type=secret,id=...,env=...`) requires Dockerfile frontend
  `v1.10.0+`; on older frontends, read `/run/secrets/<id>` inside the `RUN`
  step. Follow [runtime secret hygiene](container-image-runtime-and-security.md#keep-secrets-out-of-layers-build-args-and-attestations)
  for credential exposure and attestation boundaries.
- **`COPY --link`:** Creates rebaseable layers independent of prior stages,
  allowing base-image updates without rebuilding downstream `COPY` layers. Three
  constraints apply: it does not follow existing symlinks in the destination
  path, it overwrites target directory permissions (avoid copying over `/tmp`
  without care), and `--chown` must use **numeric UID/GID** because the empty
  link target contains no `/etc/passwd` or `/etc/group`.
- **`COPY --parents` and `COPY --exclude`:** `COPY --parents` preserves source
  directory hierarchies (supporting `/./` path anchors and `**` globs) to copy
  monorepo package manifests in one layer without filename collisions; it
  stabilized in BuildKit `v0.26.0` (November 2025). On older builders, fall back
  to explicit `COPY` statements or `RUN --mount=type=bind`. Use `COPY --exclude`
  when a single copy needs narrower filtering than `.dockerignore`.
- **Multi-platform cross-compilation over QEMU:** Avoid slow or flaky QEMU
  user-mode emulation during compilation by running the build stage natively on
  `FROM --platform=$BUILDPLATFORM <toolchain> AS build`, declaring BuildKit's
  predefined `ARG TARGETOS` and `ARG TARGETARCH` (and `TARGETPLATFORM` /
  `TARGETVARIANT` when needed), cross-compiling natively, and copying only the
  built artifact into the target-platform runtime stage (`FROM <runtime>`).

## Recognize when an alternative image builder fits better

Hand-maintained `Dockerfile`s are not always the right abstraction. When a team
maintains many homogeneous services or needs strict declarative reproducibility,
evaluate whether a specialized OCI builder removes unnecessary boilerplate:

- **Cloud Native Buildpacks:** Platform-managed detection, consistent runtime
  baselines, and automated base-image rebasing across many uniform applications.
- **`ko` / `Jib`:** Daemonless, fast, layered OCI builds for pure Go services
  without `cgo`/complex OS dependencies (`ko`) or JVM applications (`Jib`).
- **`apko` + `melange` or Nix `pkgs.dockerTools`:** Fully declarative,
  bit-for-bit reproducible OCI image assembly when strong provenance or existing
  Nix/APK packaging infrastructure already exists (or use `apko` for hardened
  base images consumed by minimal application `Dockerfile`s).

## Converge iterative changes before delivery

Iterative troubleshooting easily leaves behind stacked patch `RUN` steps,
redundant stages, or wrong context assumptions. Before finalizing a created or
refactored build:

1. **Audit build-context paths and `.dockerignore` interactions:** Path and
   context-root mismatches are a leading cause of refactoring build failures;
   verify every `COPY`, `--mount=type=bind`, and Bake `context` path from the
   actual invocation directory.
2. **Collapse trial-and-error residue:** Fold diagnostic fixes back into the
   owning stage rather than appending compensating `RUN` patches at the bottom.
3. **Verify a clean build:** Confirm the target builds cleanly without relying
   on accidental local cache state (`--no-cache` or clean CI execution) and that
   any runtime entrypoint starts cleanly.

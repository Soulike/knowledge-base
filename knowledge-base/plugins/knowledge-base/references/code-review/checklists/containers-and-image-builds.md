# Containers and image builds checklist

Evaluate `Dockerfile`s, BuildKit or Docker Buildx Bake definitions, Compose
`build` configurations, `.dockerignore` files, and container runtime
entrypoints for modular build structure, layer and cache correctness, runtime
process hygiene, and clear separation from deterministic linters.

## What to inspect

- **Platform, builder, and base-image baselines:** Confirm comparison-base
  builder and frontend versions, target runtime platform (Docker/Compose versus
  Kubernetes), and base-image defaults—including packaged files inside
  directories overlaid by `COPY` (even when the diff edits or renames only
  copied runtime config files while leaving the `Dockerfile` untouched),
  implicit `USER` settings in hardened private base images, default
  `ENTRYPOINT`/`CMD`, and shell availability—before assessing frontend syntax,
  overlay conflicts, `USER`, or `HEALTHCHECK`.
- **Stage DAG, multi-image decomposition, and build context:** Evaluate whether
  shared-artifact variants belong in one multi-stage `Dockerfile` while
  independent deployment lifecycles, divergent runtime stacks, or distinct
  build contexts split across multiple `Dockerfile`s coordinated with Buildx
  Bake (`inherits`, `matrix`, `target:` contexts) or `--build-context`. Inspect
  Compose `build` targets, build context roots, per-Dockerfile
  `<dockerfile>.dockerignore` isolation, `COPY` paths against ignored files,
  and script boundaries (`RUN --mount=type=bind` for build scripts;
  `COPY --chmod=755` for runtime entrypoints).
- **Layers, BuildKit mounts, shell behavior, and target platforms:** Inspect
  layer ordering, cache invalidation, `apt` mount locking and cleanup,
  OverlayFS ownership changes, heredoc/shell options, frontend flags, and
  cross-compilation (`$BUILDPLATFORM` versus emulation).
- **Runtime process, least privilege, and overlay configuration:** Inspect
  build-to-runtime separation, deterministic non-root `USER` setup (including
  `useradd --no-log-init` for large UIDs), read-only root filesystem
  compatibility, `ENTRYPOINT`/`CMD` form and wrapper scripts, PID 1
  signal/`STOPSIGNAL`/zombie-reaping behavior, platform-appropriate
  `HEALTHCHECK` wiring, and runtime config files copied onto base-image
  directories.
- **Supply-chain inputs and deterministic linter boundaries:** Inspect secret
  injection paths, BuildKit attestation settings, remote artifact downloads,
  `SOURCE_DATE_EPOCH` usage, base-image digest pins and their update loops, and
  the boundary between deterministic tools (`docker build --check`,
  Hadolint/ShellCheck, Trivy, Dockle) and contextual architecture review.

## Defect signals

- Build-time secrets passed via `ARG`, `ENV`, or `COPY` followed by `RUN rm`,
  including `--build-arg` values exposed in plaintext under BuildKit SLSA
  provenance `mode=max`; unverified remote downloads; or static base-image
  digest pins lacking an active update loop.
- Runtime images retaining build toolchains or running as root (absent a
  verified hardened base-image non-root default), omitting
  `useradd --no-log-init` for large UIDs, breaking read-only root filesystem
  compatibility, or failing startup via shell-form `ENTRYPOINT`/`CMD` in
  shell-less images or missing `COPY` targets excluded by `.dockerignore`.
- Renaming, relocating, or reorganizing config files copied over a base-image
  configuration directory without removing or superseding the base image's
  packaged default file (leaving an active conflicting default config behind,
  even when syntax validation succeeds).
- Independent deployment lifecycles or divergent stacks tangled into one
  `Dockerfile`, `ARG`-driven `if/else` shell branching inside `RUN` where
  conditional stage dispatch or distinct `--target` stages apply, stacked
  trial-and-error patch layers, or opaque installer wrappers obscuring
  transparent package installation.
- Inverted layer cache ordering, split `apt-get update` / `install` layers,
  lower-layer cleanup leaks, `RUN chown -R` / `chmod -R` triggering OverlayFS
  `copy_up` duplication where `COPY --chown` / `--chmod` applies, per-commit
  `SOURCE_DATE_EPOCH` cache busting, `apt` cache mounts missing
  `sharing=locked` or `docker-clean` handling, or accidental QEMU compilation
  where `$BUILDPLATFORM` cross-compilation applies.
- Multi-line heredocs missing `set -e`, non-portable `pipefail` under `/bin/sh`
  (`dash`), entrypoint scripts missing `exec "$@"` or PID 1 signal/
  `STOPSIGNAL`/zombie-reaping handling, or unportable frontend flags
  (`COPY --link` with non-numeric `--chown` or symlink targets,
  `COPY --parents`, `type=secret,env=`) incompatible with the comparison-base
  builder.

## Severity calibration

- **`High` (blocking):** Build-time secret exposure (`ARG`, `ENV`, `COPY` +
  `rm`, or SLSA provenance `mode=max` `--build-arg` leaks); privilege or
  non-root security-baseline breaks, broken read-only rootfs boundaries, or
  unverified remote executable downloads; or broken build or container startup
  behavior (broken stage DAG, `.dockerignore` excluding required files,
  shell-form `ENTRYPOINT`/`CMD` on shell-less images, or missing runtime
  binaries/assets).
- **`Medium` (blocking):** Verified runtime configuration conflicts (such as an
  active base-image default config file conflicting with a renamed or overlaid
  config file); cache-busting bugs, OverlayFS `copy_up` duplication, or
  lower-layer cleanup leaks; shell, heredoc, or PID 1 signal/reaping defects;
  build-context or `.dockerignore` scoping defects; unportable frontend flags
  unsupported by the comparison-base builder; accidental QEMU compilation;
  stacked patch layers, tangled multi-lifecycle stages, `ARG`-branched `RUN`
  monoliths, or opaque installer wrappers; or static base-image digest pins
  lacking an update path.
- **`Low` (optional):** Optional instruction formatting, minor readability
  cleanups, or deterministic-linter style tweaks when build correctness,
  runtime configuration, cache behavior, process hygiene, and security
  baselines are already sound. Omitted `HEALTHCHECK` on Kubernetes-only or
  shell-less images and inherited non-root `USER` on verified hardened base
  images are compliant and require no finding.

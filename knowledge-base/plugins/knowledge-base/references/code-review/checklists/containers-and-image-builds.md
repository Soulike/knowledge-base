# Containers and image builds checklist

Evaluate `Dockerfile`s, BuildKit or Docker Buildx Bake definitions, Compose
`build` configurations, `.dockerignore` files, and container runtime
entrypoints for modular build structure, layer and cache correctness, runtime
process hygiene, and clear separation from deterministic linters.

## Focus areas

- **Stage DAG cohesion and multi-image decomposition:** Check whether
  shared-artifact variants stay cleanly in one multi-stage `Dockerfile` versus
  splitting independent deployment lifecycles, divergent runtime stacks, or
  distinct build contexts across multiple `Dockerfile`s coordinated with Buildx
  Bake (`inherits`, `matrix`, `target:` contexts) or `--build-context`. Flag
  `ARG`-driven `if/else` shell branching inside `RUN` where conditional stage
  dispatch or distinct `--target` stages apply, and catch stacked
  trial-and-error patch layers left behind by iterative fixes.
- **Build context, `.dockerignore`, and script boundaries:** Verify build
  context roots, per-Dockerfile `<dockerfile>.dockerignore` isolation, and
  `COPY` paths against ignored files. Check whether complex control flow or
  startup logic should be extracted into standalone lintable scripts
  (`RUN --mount=type=bind` for build-time scripts; `COPY --chmod=755` for
  runtime entrypoints) without replacing transparent package installation with
  opaque installer wrappers.
- **Layering, BuildKit mounts, shell strictness, and multi-platform builds:**
  Catch inverted cache ordering, split `apt-get update` / `install` layers,
  lower-layer cleanup leaks, `RUN chown -R` / `chmod -R` OverlayFS `copy_up`
  duplication where `COPY --chown` / `--chmod` fits, missing `set -e` in
  multi-line heredocs, non-portable `pipefail` under `/bin/sh` (`dash`), `apt`
  cache mounts missing `sharing=locked` or `docker-clean` handling, unportable
  frontend flag assumptions (`COPY --link` non-numeric `--chown` or symlink
  targets, `COPY --parents`, `type=secret,env=`), and accidental QEMU
  compilation where `$BUILDPLATFORM` cross-compilation fits.
- **Runtime process, least privilege, and platform semantics:** Verify
  build-to-runtime separation, deterministic non-root `USER` (including
  `useradd --no-log-init` for large UIDs), read-only root filesystem
  compatibility, JSON exec-form `ENTRYPOINT`/`CMD`, `exec "$@"` in entrypoint
  scripts, PID 1 signal/`STOPSIGNAL`/zombie-reaping needs, and
  platform-appropriate `HEALTHCHECK` handling (avoiding false-positive findings
  for Kubernetes-only or shell-less images).
- **Supply-chain hygiene and linter boundary:** Flag build secrets passed via
  `ARG`, `ENV`, or `COPY` + `rm` (including SLSA provenance `mode=max` exposure
  of `--build-arg` values), unverified remote downloads, per-commit
  `SOURCE_DATE_EPOCH` cache busting, and static base-image pins lacking an
  update path. Separate checks better enforced by deterministic tools
  (`docker build --check`, Hadolint/ShellCheck, Trivy, Dockle) from contextual
  architecture findings and false positives on hardened private base images.

## Evidence and verification bar

- Trace every finding to the exact stage, instruction, build context,
  `.dockerignore`, Bake target, or entrypoint path and explain the concrete
  build, cache, runtime, or security failure mode.
- Confirm comparison-base builder versions, base-image defaults (including
  hardened private base images), and target runtime platform (Docker/Compose
  versus Kubernetes) before flagging frontend syntax, implicit `USER`, or
  omitted `HEALTHCHECK`.

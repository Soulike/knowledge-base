# Containers and image builds checklist

Evaluate `Dockerfile`s, BuildKit or Docker Buildx Bake definitions, Compose
`build` configurations, `.dockerignore` files, and container runtime
entrypoints for modular build structure, layer and cache correctness, runtime
process hygiene, and clear separation from deterministic linters.

## What to inspect

- **Platform, builder, and base-image baselines:** Confirm the authoritative
  builder/frontend versions, target runtime platform (Docker/Compose versus
  Kubernetes), and base-image defaults—including packaged files inside
  directories overlaid by `COPY` (even when only copied runtime config files
  change while leaving `Dockerfile` untouched), default `ENTRYPOINT`/`CMD`,
  and shell availability—before judging syntax, overlay conflicts, or
  `HEALTHCHECK`.
- **Runtime privileges:** Verify the effective service user from the final
  stage's `USER`, runtime overrides, and entrypoint. A verified inherited
  non-root `USER` meets the
  [image's non-root default](../../../knowledge/docker/container-image-runtime-and-security.md#run-non-root-with-deterministic-ownership-and-read-only-compatibility);
  apply any stricter project policy.
- **Build graph, context, runtime, and linter seams:** Inspect multi-stage vs.
  multi-`Dockerfile` Buildx Bake (`inherits`, `matrix`, `target:`,
  `--build-context`) or Compose `build` boundaries, context roots and
  per-Dockerfile `<dockerfile>.dockerignore` isolation, standalone script seams
  (`RUN --mount=type=bind` for build scripts; `COPY --chmod=755` for runtime
  entrypoints), runtime process setup, supply-chain inputs, and
  separation from deterministic linters (`docker build --check`,
  Hadolint/ShellCheck, Trivy, Dockle).

## Defect signals

- **Secrets and supply chain:** Secrets passed via `ARG`, `ENV`, or `COPY` +
  `RUN rm` (including SLSA provenance `mode=max` `--build-arg` leaks);
  unverified remote downloads; or static base-image digest pins lacking an
  update loop.
- **Runtime privilege, startup, and overlay conflicts:** Build toolchains left
  in runtime images; unjustified root execution or failure to drop privileges
  before service launch after temporary root initialization; missing
  `useradd --no-log-init` for large UIDs; broken read-only rootfs;
  shell-form `ENTRYPOINT`/`CMD` in shell-less images; missing `COPY` targets
  excluded by `.dockerignore`; or renamed/overlaid runtime config files leaving
  an active conflicting base-image default config file (even when syntax checks
  pass).
- **Build structure, caching, and portability:** Independent lifecycles or
  divergent stacks tangled in one `Dockerfile`, `ARG`-driven `if/else` shell
  branching in `RUN` where stage dispatch or `--target` applies, stacked
  trial-and-error patch layers, or opaque installer wrappers; inverted cache
  order, split `apt-get update`/`install`, lower-layer cleanup leaks,
  `RUN chown -R`/`chmod -R` OverlayFS `copy_up` duplication where
  `COPY --chown`/`--chmod` fits, per-commit `SOURCE_DATE_EPOCH` cache busting,
  `apt` mounts missing `sharing=locked` or `docker-clean`, or accidental QEMU
  compilation where `$BUILDPLATFORM` fits; multi-line heredocs missing
  `set -e`, non-portable `pipefail` under `/bin/sh` (`dash`), entrypoints
  missing `exec "$@"` or PID 1 signal/`STOPSIGNAL`/zombie-reaping, or frontend
  flags (`COPY --link` non-numeric `--chown`/symlinks, `COPY --parents`,
  `type=secret,env=`) unsupported by the project's applicable builder.

## Severity calibration

- **`High` (blocking):** Build-time secret exposure; privilege, non-root, or
  read-only rootfs security-baseline breaks or unverified remote executables;
  or broken build or container startup behavior.
- **`Medium` (blocking):** Verified runtime configuration conflicts (such as an
  active base-image default config conflicting with a renamed or overlaid
  config file); cache-busting, OverlayFS `copy_up`, or cleanup leaks; shell,
  heredoc, or PID 1 defects; build-context, `.dockerignore`, or frontend-flag
  defects; accidental QEMU compilation; tangled stages, `ARG`-branched `RUN`
  monoliths, stacked patches, or opaque wrappers; or unmaintained static digest
  pins.
- **`Low` (optional):** Minor formatting or linter readability tweaks when
  build, runtime config, caching, process hygiene, and security hold. Omitted
  `HEALTHCHECK` on Kubernetes-only or shell-less images requires no finding.

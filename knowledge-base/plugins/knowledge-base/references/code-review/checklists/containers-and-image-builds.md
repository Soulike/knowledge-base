# Containers and image builds checklist

Evaluate `Dockerfile`s, BuildKit or Docker Buildx Bake definitions, Compose
`build` configurations, `.dockerignore` files, and container runtime
entrypoints for modular build structure, layer and cache correctness, runtime
process hygiene, and clear separation from deterministic linters.

## What to inspect

- **Platform, builder, and base-image baselines:** Confirm authoritative
  builder/frontend versions, target runtime platform (Docker/Compose versus
  Kubernetes), and base-image defaults—including packaged files inside
  directories overlaid by `COPY` (even when only copied runtime config files
  change while leaving `Dockerfile` untouched), default `ENTRYPOINT`/`CMD`,
  and shell availability—before judging syntax, overlay conflicts, or
  `HEALTHCHECK`.
- **Runtime privileges:** Verify the effective service user from the final
  stage's `USER`, runtime overrides, and entrypoint; treat a verified inherited
  non-root `USER` as satisfying the non-root default unless stricter project
  policy applies.
- **Build graph, runtime, and linter seams:** Inspect multi-stage vs.
  multi-`Dockerfile` orchestration and build-context/ignore boundaries, inline
  vs. extracted script boundaries, runtime process setup, supply-chain inputs,
  and separation from deterministic linters (`docker build --check`,
  Hadolint/ShellCheck, Trivy, Dockle).

## Defect signals

- **Secrets and supply chain:** Build-time credentials exposed through build
  args, env, image layers, or provenance attestations; unverified remote
  downloads; or unmaintained static digest pins.
- **Runtime privilege, startup, and overlay conflicts:** Build toolchains left
  in runtime images; unjustified root execution or failure to drop privileges
  before service launch after temporary root initialization; broken read-only
  rootfs; incompatible entrypoint/shell setup or `.dockerignore`-excluded
  `COPY` targets; or renamed/overlaid runtime config files conflicting with
  active base-image defaults.
- **Build structure, caching, and portability:** Tangled independent
  lifecycles, shell-branched build variants, stacked trial-and-error patch
  layers, or opaque installer wrappers; broken layer cache ordering,
  lower-layer cleanup or `copy_up` bloat, broken package-cache mounts, or
  accidental emulated cross-compilation; fail-open shell heredocs/pipelines,
  broken PID 1 signal/reaping handling, or builder-unsupported frontend
  features.

## Severity calibration

- **`High` (blocking):** Build-time secret exposure; privilege, non-root, or
  read-only rootfs security-baseline breaks or unverified remote executables;
  or broken build or container startup behavior.
- **`Medium` (blocking):** Verified overlaid runtime configuration conflicts;
  cache-busting, OverlayFS `copy_up`, or cleanup leaks; shell, heredoc, or
  PID 1 defects; build-context, `.dockerignore`, or unsupported
  frontend-feature defects; accidental emulated cross-compilation; tangled
  stages, shell-branched `RUN` monoliths, stacked patches, or opaque wrappers;
  or unmaintained static digest pins.
- **`Low` (optional):** Minor formatting or linter readability tweaks when
  build, runtime config, caching, process hygiene, and security hold. Omitted
  `HEALTHCHECK` on Kubernetes-only or shell-less images requires no finding.

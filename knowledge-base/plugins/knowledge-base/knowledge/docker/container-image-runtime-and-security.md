# Container image runtime, security, and verification

## Scope

This document defines the runtime correctness, least-privilege security,
supply-chain reproducibility, and verification boundaries that final container
images and their build definitions must satisfy. It covers build-to-runtime
separation and minimal base-image tradeoffs, base-image configuration overlay
conflicts, non-root execution and filesystem permissions, PID 1 signal handling
and entrypoints, build-secret and attestation hygiene, base-image digest
pinning paired with active update loops, platform differences for `HEALTHCHECK`,
and the division of responsibility between deterministic linters and
architectural or contextual review.

## When to update

Update this document when the OCI Image Specification, Docker Engine, BuildKit
attestation behavior, Kubernetes Pod Security Standards or probe semantics, or
primary static and image-audit tools (`docker build --check`, Hadolint, Trivy,
Dockle) change runtime or security contracts, or when real image-hardening or
review work exposes a missing failure mode or false-positive boundary.

## Separate build toolchains from minimal runtime images

Keep only compiled binaries, runtime assets, and production dependencies in
final runtime images (`scratch`, distroless, or hardened slim bases). Exclude
compilers, package managers, development or test dependencies, `.git` metadata,
and remote-access daemons such as SSH from production targets.

Account for operational debugging explicitly when removing shells and package
managers:

- **Use JSON exec form:** Shell-less images lack `/bin/sh`, so shell-form
  `ENTRYPOINT` or `CMD` instructions fail immediately at container startup.
- **Plan the troubleshooting path:** Pair minimal production images with an
  explicit debugging strategy—such as a separate `:debug` target stage for
  non-production reproduction, or Kubernetes Ephemeral Containers
  (`kubectl debug`) controlled via scoped `pods/ephemeralcontainers` RBAC.

## Reconcile overlaid configuration with base-image defaults

When a build copies runtime configuration files into a directory already
populated by the base image (such as drop-in directories like
`/etc/nginx/conf.d/` or `/etc/php/conf.d/`), adding or renaming a copied file
leaves packaged base-image defaults active alongside it. Even when the copied
file passes syntax validation and the `Dockerfile` itself is unchanged, an
active default listener, virtual host, or directive from the base image can
conflict with the intended configuration or silently alter runtime behavior.

Inspect the packaged files inside every base-image directory overlaid by
`COPY`—including when an edit changes or renames only the copied configuration
files—and explicitly overwrite, remove, or disable conflicting base-image
defaults rather than assuming a newly named file supersedes them.

## Run non-root with deterministic ownership and read-only compatibility

Default every production runtime stage to a non-root `USER`—declaring an
explicit non-root `USER` unless the stage inherits a verified non-root `USER`
from its base image (such as a hardened or `:nonroot` base image) without
switching back to root, or startup genuinely requires temporary root
initialization before dropping privileges below:

- **Use deterministic numeric UID/GID:** Using explicit numeric IDs (declared in
  the stage or verified on the inherited base image) avoids non-deterministic ID
  allocation across rebuilds and satisfies strict cluster policies such as the
  Kubernetes Restricted Pod Security Standard (`runAsNonRoot: true`,
  `allowPrivilegeEscalation: false`, dropping all Linux capabilities except
  explicitly required ones such as `NET_BIND_SERVICE`). When creating users with
  large UIDs via `useradd`, pass `--no-log-init` to avoid sparse
  `/var/log/faillog` file expansion inflating the image layer.
- **Set ownership during `COPY` rather than `RUN chown -R`:** Running
  `RUN chown -R` in a separate layer after `COPY` triggers OverlayFS `copy_up`
  for every touched file, doubling those files' footprint in the image. Apply
  ownership in `COPY --chown=<uid>:<gid>` (or inside the same `RUN` that creates
  the files); [build layering](dockerfile-architecture-and-buildkit.md#layer-by-change-frequency-and-atomic-lifecycle-not-minimum-layer-count)
  owns when to group instructions.
- **Avoid `sudo` inside containers:** `sudo` has unpredictable TTY and signal
  forwarding behavior in containers. When startup genuinely requires temporary
  root privileges to fix mounted-volume ownership before running the service,
  drop privileges via `gosu` or `su-exec` paired with `exec`.
- **Support `readOnlyRootFilesystem: true`:** Keep application binaries and
  static configuration read-only, and direct temporary files, sockets, PID
  files, and runtime caches to explicit writable mount points (such as `/tmp` or
  dedicated volumes).

## Handle PID 1 signals, exit behavior, and zombie reaping

Container orchestrators stop containers by sending a shutdown signal (default
`SIGTERM`) to PID 1 and force-killing with `SIGKILL` after a grace timeout.
Prevent hung shutdowns and leaked processes:

- **Prefer exec form (`["cmd", "arg"]`) for `ENTRYPOINT` and `CMD`:** Shell-form
  instructions wrap the process in `/bin/sh -c`, making the shell PID 1 where
  `SIGTERM` is commonly not forwarded to child processes.
- **Finish entrypoint scripts with `exec "$@"`:** In `docker-entrypoint.sh`
  wrappers, use POSIX `exec` to replace the shell process so the application
  becomes PID 1 and receives OS signals directly.
- **Account for Linux PID 1 semantics:** Linux PID 1 ignores `SIGTERM` unless
  the process registers an explicit signal handler, and PID 1 is responsible for
  reaping orphaned child processes. When the main application does not handle
  signals or reap children itself, wrap it with a lightweight init (`tini`, or
  `docker run --init` in Docker runtimes). Declare `STOPSIGNAL` explicitly when
  the service expects a non-`SIGTERM` graceful-shutdown signal (for example,
  `STOPSIGNAL SIGQUIT` for Nginx).

## Keep secrets out of layers, build args, and attestations

Never supply credentials, tokens, private keys, or internal auth headers through
`ARG`, `ENV`, or `COPY` followed by `RUN rm`:

- `ARG` and `ENV` values persist in image metadata (`docker history`) and build
  caches, and deleting a copied secret in a later `RUN` leaves the file intact
  in the lower OverlayFS layer.
- BuildKit SLSA provenance attestations generated with `--provenance=mode=max`
  record **all `--build-arg` values in plaintext** inside the provenance
  attestation metadata, whereas secret mounts are excluded.

Inject build-time credentials exclusively through `RUN --mount=type=secret` (or
`RUN --mount=type=ssh` with verified `known_hosts` for SSH Git dependencies, and
BuildKit's predefined `GIT_AUTH_TOKEN` / `GIT_AUTH_HEADER` secrets for HTTPS Git
authentication—using `GIT_AUTH_HEADER` when a host requires a custom header or
username rather than fixed `x-access-token`). Inject runtime credentials and
environment-specific configuration at container startup from the orchestrator or
secret store rather than baking them into the image.

## Pin supply-chain inputs with an active update loop

Treat reproducibility and freshness as a coupled requirement:

- **Pair base-image digest pinning with automated updates:** Tags are mutable;
  pin production base images by digest (`FROM image:tag@sha256:...`) so builds
  remain reproducible and auditable. Never leave digest pins static without an
  active update mechanism (such as Dependabot `docker` updates or Renovate) and
  periodic clean-build checks—unmaintained pins miss upstream security fixes and
  eventually fail builds as external package repositories evolve.
- **Prefer `COPY` over `ADD`, and verify remote downloads:** Use `COPY` for
  local files so local archives are not silently extracted. For remote
  artifacts, prefer BuildKit's `ADD --checksum=sha256:... <https-url> <dest>`,
  or download over HTTPS inside `RUN` and verify SHA-256/512 checksums (and PGP
  signatures when published; never MD5 or SHA-1).
- **Avoid per-commit `SOURCE_DATE_EPOCH` cache busting:** BuildKit honors
  `SOURCE_DATE_EPOCH` in instructions including `WORKDIR`; setting it to a
  changing commit timestamp invalidates caches from `WORKDIR` onward on every
  commit. Use a fixed timestamp (such as `0`) when reproducible metadata and
  build-cache reuse are both needed.
- **Publish SBOM and provenance attestations when supported:** Enable
  `--sbom=true` and `--provenance` in release builds when the builder and
  registry support OCI image indexes, verifying that no secret ever reaches a
  `--build-arg` under `mode=max`.

## Match HEALTHCHECK decisions to the target runtime platform

Evaluate `HEALTHCHECK` against the actual deployment target rather than applying
one rigid rule everywhere:

- **Docker Engine and Compose:** `HEALTHCHECK` actively drives container health
  status (`--start-interval` requires Docker Engine `25.0+`; declare
  `HEALTHCHECK NONE` to suppress an unwanted check inherited from a base image).
- **OCI and Kubernetes:** `Healthcheck` is only a reserved compatibility field
  in the OCI Image Config specification and is **ignored by Kubernetes**, which
  governs container health via workload `startupProbe`, `livenessProbe`, and
  `readinessProbe` manifests. Do not treat an omitted `HEALTHCHECK` (or static
  scanner warnings such as Trivy `DS026`) as a defect on Kubernetes-only or
  shell-less distroless images; verify the orchestrator's probe configuration
  instead.
- **Dual-target images (Docker/Compose and Kubernetes):** Because Kubernetes
  ignores `HEALTHCHECK`, defining one using an existing lightweight binary or
  built-in application health subcommand serves Docker and Compose consumers
  without affecting Kubernetes. When no suitable binary exists, add a dedicated
  health subcommand to the application binary or omit `HEALTHCHECK` (using
  orchestrator or external readiness checks) rather than installing `curl`,
  `wget`, or a shell into a minimal runtime image.

## Divide deterministic tooling from architectural and contextual review

Automate mechanical checks in CI and reserve human and Agent review for design,
context, and false-positive judgment:

| Verification concern                    | Deterministic tooling (CI / pre-commit)                                                                                                                                | Human and Agent review                                                                                                                                                  |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Dockerfile and context consistency**  | `docker build --check` (`# check=error=true`, Buildx `0.15.0+`): catches `CopyIgnoredFile`, `SecretsUsedInArgOrEnv`, `JSONArgsRecommended`, `UndefinedArgInFrom`, etc. | Evaluate single multi-stage vs. multi-Dockerfile split, context-root breadth, `.dockerignore` completeness, and stage-graph cohesion.                                   |
| **Shell and package-manager hygiene**   | Hadolint (`DL*` + embedded ShellCheck `SC*`) and standalone `shellcheck` on extracted `.sh` scripts.                                                                   | Judge when long `RUN` blocks should become conditional stages or extracted scripts, catch `RUN chown -R` `copy_up` bloat, and verify `apt` cache-mount setup.           |
| **Final image security and artifacts**  | Trivy misconfig/image scans (catches implicit root `DS002`, unlike Hadolint `DL3002`, plus CVEs and secrets) and Dockle (audits built layers, `setuid`, empty passes). | Discern false positives against hardened private base images (inherited non-root `USER`, internal mirrors) and target platform (`HEALTHCHECK` on Kubernetes vs Docker). |
| **Reproducibility and build integrity** | Automated digest-update bots, clean-build CI runs (`--no-cache`), startup smoke tests, and SBOM/provenance export checks.                                              | Verify pinning-plus-update lifecycle, `$BUILDPLATFORM` cross-compilation vs. QEMU bottlenecks, and removal of iterative debugging residue.                              |

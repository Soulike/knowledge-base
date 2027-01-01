# Container image runtime, security, and verification

## Scope

This document defines runtime correctness, least-privilege hardening,
supply-chain reproducibility, platform health-check semantics, and verification
boundaries for final container images and their build definitions.

## When to update

Update this document when the OCI Image Specification, Docker Engine, BuildKit
attestation behavior, Kubernetes Pod Security Standards or probe semantics, or
primary static and image-audit tools (`docker build --check`, Hadolint, Trivy,
Dockle) change runtime or security contracts, or when real image-hardening or
review work exposes a missing failure mode or false-positive boundary.

## Separate build toolchains from minimal runtime images

Keep only compiled binaries, runtime assets, and production dependencies in
final images (`scratch`, distroless, or hardened slim bases); exclude compilers,
package managers, dev/test dependencies, `.git`, and remote-access daemons
(SSH).

- **Exec form mandatory without a shell:** Shell-less images lack `/bin/sh`, so
  shell-form `ENTRYPOINT`/`CMD` fails immediately at startup; use JSON exec form
  (`["cmd", "arg"]`).
- **Explicit debugging path:** Pair minimal images with a separate `:debug`
  target stage for non-production reproduction, or Kubernetes
  [Ephemeral Containers](https://kubernetes.io/docs/concepts/workloads/pods/ephemeral-containers/)
  (`kubectl debug`) gated by `pods/ephemeralcontainers` RBAC.

## Reconcile overlaid configuration with base-image defaults

Copying runtime configs into a base-image directory containing packaged defaults
(e.g., `/etc/nginx/conf.d/`, `/etc/php/conf.d/`) leaves those defaults active
alongside added or renamed files. Even when copied files pass syntax checks and
the `Dockerfile` is unchanged, active default listeners, virtual hosts, or
directives can conflict or silently alter runtime behavior.

Inspect packaged files in every `COPY`-overlaid directory—including when an edit
changes or renames only copied config files—and explicitly overwrite, remove, or
disable conflicting defaults.

## Run non-root with deterministic ownership and read-only compatibility

Default every production runtime stage to an explicit non-root `USER`, except
when inheriting a non-root `USER` verified in the base image's OCI config (such
as a hardened or `:nonroot` base) without switching back to root, or when
startup genuinely needs temporary root initialization before dropping
privileges:

- **Deterministic numeric UID/GID:** Declare explicit numeric IDs in the stage
  (or verify numeric IDs in the inherited base image's OCI config) to avoid
  non-deterministic IDs across rebuilds and satisfy strict cluster policies like
  the
  [Kubernetes Restricted Pod Security Standard](https://kubernetes.io/docs/concepts/security/pod-security-standards/#restricted)
  (`runAsNonRoot: true`, `allowPrivilegeEscalation: false`, drop `ALL` Linux
  capabilities except explicitly required ones such as `NET_BIND_SERVICE`). Pass
  `useradd --no-log-init` for large UIDs so sparse `/var/log/faillog` expansion
  does not inflate the image layer.
- **`COPY --chown` avoids `copy_up` bloat:** Set ownership in
  `COPY --chown=<uid>:<gid>` (or the creating `RUN`). A separate-layer
  `RUN chown -R` triggers
  [OverlayFS `copy_up`](https://docs.docker.com/engine/storage/drivers/overlayfs-driver/)
  for every touched file, doubling those files' footprint.
- **No `sudo` inside containers:** `sudo` has unpredictable TTY and signal
  forwarding. When temporary startup root is needed (e.g., mounted-volume
  ownership), drop privileges with `gosu` or `su-exec` plus `exec`.
- **`readOnlyRootFilesystem: true`:** Keep binaries and static config read-only;
  direct temp files, sockets, PID files, and caches to explicit writable mounts
  (`/tmp` or dedicated volumes).

## Handle PID 1 signals, exit behavior, and zombie reaping

Orchestrators stop containers with a shutdown signal (default `SIGTERM`) to PID
1, followed by `SIGKILL` after a grace timeout:

- **Exec form for `ENTRYPOINT`/`CMD`:** Shell form runs `/bin/sh -c` as PID 1,
  which commonly drops `SIGTERM` before it reaches child processes.
- **`exec "$@"` in entrypoints:** End `docker-entrypoint.sh` wrappers with POSIX
  `exec "$@"` so the service replaces the shell as PID 1 and receives signals
  directly.
- **Linux PID 1 semantics:** Linux PID 1 ignores `SIGTERM` without an explicit
  handler and must reap orphaned children. Wrap services lacking signal handling
  or child reaping with `tini` (or `docker run --init` in Docker runtimes), and
  declare `STOPSIGNAL` explicitly for non-`SIGTERM` graceful shutdown (e.g.,
  `STOPSIGNAL SIGQUIT` for Nginx).

## Keep secrets out of layers, build args, and attestations

**Hard gate:** Never pass credentials, tokens, private keys, or internal auth
headers through `ARG`, `ENV`, or `COPY` + `RUN rm`:

- `ARG` and `ENV` persist in image metadata (`docker history`) and build caches;
  deleting a copied secret in a later `RUN` leaves it in the lower OverlayFS
  layer.
- BuildKit
  [SLSA provenance](https://docs.docker.com/build/metadata/attestations/slsa-provenance/)
  under `--provenance=mode=max` records **all `--build-arg` values in
  plaintext** in provenance metadata, whereas secret mounts are excluded.

Inject build-time credentials exclusively via `RUN --mount=type=secret`,
`RUN --mount=type=ssh` (with verified `known_hosts`), or BuildKit predefined
`GIT_AUTH_TOKEN` / `GIT_AUTH_HEADER` (use `GIT_AUTH_HEADER` when a host needs a
custom header or username beyond `GIT_AUTH_TOKEN`'s fixed `x-access-token`).
Inject runtime credentials and environment-specific config at startup from the
orchestrator or secret store.

## Pin supply-chain inputs with an active update loop

- **Digest pin + active updates:** Pin production base images by digest
  (`FROM image:tag@sha256:...`) paired with automated updates (Dependabot
  `docker`, Renovate) and periodic clean builds; static unmaintained pins miss
  security fixes and eventually break as external package repositories evolve.
- **`COPY` for local files; verified remote downloads:** `COPY` prevents silent
  local archive extraction. For remote artifacts, use
  `ADD --checksum=sha256:... <https-url> <dest>` or HTTPS in `RUN` with
  SHA-256/512 checksums (and PGP signatures when published; never MD5 or SHA-1).
- **`SOURCE_DATE_EPOCH` cache trap:** BuildKit honors `SOURCE_DATE_EPOCH` in
  instructions including `WORKDIR`
  ([cache invalidation](https://docs.docker.com/build/cache/invalidation/)); a
  per-commit timestamp busts caches from `WORKDIR` onward on every commit. Use a
  fixed timestamp (e.g., `0`) when both reproducible metadata and cache reuse
  are needed.
- **Attestations:** Enable `--sbom=true` and `--provenance` in release builds
  when builder and registry support OCI image indexes, ensuring no secret
  reaches `--build-arg` under `mode=max`.

## Match HEALTHCHECK decisions to the target runtime platform

- **Docker Engine and Compose:** `HEALTHCHECK` actively drives container health
  (`--start-interval` requires Docker Engine `25.0+`; `HEALTHCHECK NONE`
  suppresses an inherited check).
- **OCI and Kubernetes:** `Healthcheck` is only a reserved compatibility field
  in [OCI Image Config](https://github.com/opencontainers/image-spec/blob/main/config.md)
  and is **ignored by Kubernetes**, which uses workload
  [`startupProbe`, `livenessProbe`, and `readinessProbe`](https://kubernetes.io/docs/concepts/workloads/pods/probes/)
  manifests. Omitting `HEALTHCHECK` (or Trivy `DS026`) is not a defect on
  Kubernetes-only or shell-less distroless images; verify workload probes.
- **Dual-target images:** Define `HEALTHCHECK` only via an existing lightweight
  binary or application health subcommand (Kubernetes ignores it harmlessly);
  otherwise add a health subcommand or omit `HEALTHCHECK` and rely on
  orchestrator/external checks—keep `curl`, `wget`, and shells out of minimal
  images.

## Divide deterministic tooling from architectural and contextual review

Automate mechanical checks in CI and reserve review for build architecture,
layer/cache traps, cross-compilation strategy, and scanner false positives:

- **[`docker build --check`](https://docs.docker.com/reference/build-checks/)
  (`# check=error=true`, Buildx `0.15.0+`):** Context-aware Dockerfile checks
  (`CopyIgnoredFile`, `SecretsUsedInArgOrEnv`, `JSONArgsRecommended`,
  `UndefinedArgInFrom`); does not evaluate stage/file boundaries or
  `.dockerignore` completeness.
- **Hadolint (`DL*` + embedded ShellCheck `SC*`) and standalone `shellcheck`:**
  Dockerfile, shell, and package-manager hygiene. **Blind spot:** `DL3002` flags
  only explicit `USER root` and misses implicit root inherited from a base
  image.
- **Trivy and Dockle:** Trivy catches implicit root (`DS002`), missing
  `HEALTHCHECK` (`DS026`), CVEs, and secrets; Dockle audits built layers
  (`setuid`, empty passwords, leftover secrets). **False-positive boundaries:**
  reconcile findings against hardened private base images (inherited non-root
  `USER`, internal mirrors) and target platform (`HEALTHCHECK` on Kubernetes or
  shell-less images).
- **Runtime and supply-chain checks:** Automate digest-update bots, clean
  `--no-cache` builds, entrypoint smoke tests, and SBOM/provenance export
  checks.

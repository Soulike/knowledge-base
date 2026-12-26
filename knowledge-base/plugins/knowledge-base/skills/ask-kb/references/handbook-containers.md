# Containers Handbook

## Foundation

Read both documents in full for primary container-image build work
(`Dockerfile`s, BuildKit or Docker Buildx Bake definitions, Compose `build`
configurations, `.dockerignore` files, or container runtime entrypoints); for a
scoped question with no concrete container-image artifact, match only the
relevant topic:

- **Build structuring, multi-image orchestration, and BuildKit mechanics**
  (single multi-stage DAG vs. multiple `Dockerfile`s, Buildx Bake, named build
  contexts, `.dockerignore`, conditional stage dispatch, script extraction,
  layering, BuildKit mounts, `COPY` flags, shell strictness, multi-platform
  cross-compilation, and alternative image builders):
  [Dockerfile architecture and BuildKit
  builds](../../../knowledge/docker/dockerfile-architecture-and-buildkit.md)
- **Final image runtime, security, supply chain, and verification**
  (build-vs.-runtime separation, minimal or shell-less images, overlaid runtime
  config conflicts, non-root execution and `COPY --chown`, read-only root
  filesystems, PID 1 signals and entrypoints, secret and SLSA attestation
  hygiene, digest pinning with update loops, Docker vs. Kubernetes
  `HEALTHCHECK`, and deterministic-linter vs. contextual review boundaries):
  [Container image runtime, security, and
  verification](../../../knowledge/docker/container-image-runtime-and-security.md)

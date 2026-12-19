# Pass 3 checklist selection

## Scope

This internal sub-reference of
[Code review methodology](review-methodology.md) owns Pass 3 semantic
checklist selection, Scoped Early-Exit checklist scoping, the zero-match
fallback, and the built-in internal review checklist catalog. Read it when
entering Pass 3 (never on trivial-change or incremental fast paths).

## When to update

Update this reference when adding, revising, merging, or removing an internal
Pass 3 review checklist or changing how Pass 3 matches semantic scopes,
Scoped Early-Exit subsets, or zero-match fallbacks.

## Pass 3 selection paths

After completing Checkpoints 1–2 and the Pass 2 Macro Design & Approach Gate in
[Code review methodology](review-methodology.md), choose the matching Pass 3
path below and complete Checkpoint 3 of
[Evaluate applicable Handbooks, Workflows, and Skills](review-methodology.md#evaluate-applicable-handbooks-workflows-and-skills)
before walking diff hunks:

1. **Semantic progressive selection:** Match internal checklists below strictly
   by semantic applicability and exclusions (never file paths alone), read
   **only** matching files cumulatively (plus additive user/caller checklists),
   and complete Checkpoint 3 over all selected checklists. Use `correctness` as
   the baseline for non-trivial executable code or logic. Under
   [Scoped Early-Exit](../macro-design-review.md#scoped-early-exit), select
   checklists only for independent non-superseded changes and touched red-line
   surfaces (`security`, `testing`, `contracts-and-compatibility`,
   `reliability-and-operations`). Record `Macro:` and `Checklists:` in the
   metadata footer per
   [Code review output](../review-output.md#5-compact-metadata-footer).
2. **Zero-match fallback:** When no internal checklist matches the active
   Pass 3 scope, run Checkpoint 3 against any additive checklists and active
   Pass 3 focus areas, record `Checklists: none (general review)` in the
   footer, and inspect directly:
   - **Full Pass 3 (non-superseded review):** inspect directly across
     correctness, reliability, compatibility, security, ownership,
     documentation, and tests.
   - **Under Scoped Early-Exit:** inspect directly only for independent
     non-superseded changes (across those dimensions) and the three
     cross-cutting red lines across the full diff, keeping micro-polishing
     inside superseded areas deferred.

## Internal review checklists

Read each matching checklist when the non-superseded diff (or a touched
red-line surface under Scoped Early-Exit) covers its listed scope:

- **[`correctness`](../checklists/correctness.md):** Non-trivial executable
  code or logic: functional correctness, control-flow/state invariants,
  boundary and edge cases, regressions across full affected responsibility,
  language/runtime/filesystem semantics, structured failure classification,
  and regex/ad-hoc string matching. Excludes Pass 2 macro architecture/reuse/
  defensive scope, runtime concurrency/scaling/recovery, external wire/API/
  CLI/schema compatibility, adversarial security, test-suite design,
  frontend internals, UX/accessibility, CI mechanics, and doc/Agent audits.
- **[`automation-and-ci`](../checklists/automation-and-ci.md):** CI/CD
  pipelines, GitHub Actions or agentic workflow sources/lockfiles, build/
  packaging/release automation, job gates, workflow permissions, checkout
  topology, artifact handoff, or rerun idempotency. Excludes app runtime logic,
  app security/dependency audits, test effectiveness, general project docs, and
  `Dockerfile`/container-image internals (co-select `containers-and-image-builds`
  when CI also builds or edits container images).
- **[`containers-and-image-builds`](../checklists/containers-and-image-builds.md):**
  `Dockerfile`s, BuildKit or Docker Buildx Bake definitions, Compose `build`
  configurations, `.dockerignore` files, or container runtime entrypoints—stage
  DAG and multi-image structure, build-context scoping, layering and BuildKit
  mounts, shell and PID 1 hygiene, non-root runtime compatibility, and
  platform-specific `HEALTHCHECK` or linter false-positive boundaries. Excludes
  CI/CD workflow triggers and job gates, Kubernetes cluster orchestration or
  networking manifests, application business logic, and adversarial threat
  modeling beyond container build/runtime hygiene (co-select `security` for
  secret exposure, untrusted inputs, or supply-chain risks, and
  `automation-and-ci` when CI pipelines also change).
- **[`contracts-and-compatibility`](../checklists/contracts-and-compatibility.md):**
  Public APIs, exported interfaces, CLI flags/outputs, config schemas,
  defaults, error semantics, serialization formats, persisted data/schema
  migrations, or LLM tool/MCP server contracts. Excludes contract-preserving
  private refactors, runtime recovery/scaling, security auth/injection, UI
  ergonomics, and prose-only doc edits.
- **[`docs-and-agent-guidance`](../checklists/docs-and-agent-guidance.md):**
  Maintained READMEs, guides, API/inline commentary, ADRs, glossaries, Agent
  Skills, repo instructions (`AGENTS.md`/`CLAUDE.md`), review checklists,
  custom agent profiles, or workflow prompts—or behavioral/interface/
  architectural changes that may leave maintained docs or guidance stale.
  Excludes runtime correctness, wire/API compatibility, UI ergonomics, CI
  execution mechanics, and test design.
- **[`frontend-web`](../checklists/frontend-web.md):** Browser HTML, CSS, DOM,
  client-side JS/TS, UI components/Hooks, rendering or Core Web Vitals, web
  platform APIs, or Chrome Extensions (MV3). Excludes platform-agnostic
  product ergonomics and WCAG journeys, server business logic, client security
  audits, and test-suite design.
- **[`reliability-and-operations`](../checklists/reliability-and-operations.md):**
  Concurrency, shared/persisted state, background/multi-state operations,
  failure recovery, retries, timeouts, resource bounds, performance,
  scalability, observability, or rollout/rollback behavior. Excludes
  single-flow business logic, wire/API/CLI/schema compatibility, adversarial
  security, CI config, and test-suite design.
- **[`security`](../checklists/security.md):** Untrusted inputs, path/
  filesystem containment, authentication, authorization, credentials, secrets,
  cryptography, sensitive logging, HTML/command/query/prompt injection
  surfaces, third-party dependencies/lockfiles, or security-sensitive workflow
  triggers. Excludes non-security logic bugs, non-adversarial performance
  tuning, routine API compatibility, and general CI mechanics outside
  trust-boundary risks.
- **[`testing`](../checklists/testing.md):** Tests, fixtures, or harnesses—or
  production code altering observable behavior or shifting implementation/
  validation ownership (delegating to an upstream dependency, static/schema
  gate, or another tested owner) where tests may need addition, re-scoping, or
  retirement. Excludes ownership-preserving cleanup, production bug hunting
  outside test protection gaps, runtime performance tuning, and CI runner
  scheduling.
- **[`ux-and-product-experience`](../checklists/ux-and-product-experience.md):**
  Human-facing interfaces or flows across Web, mobile, desktop, or CLI/TUI—
  usability, discoverability, keyboard/assistive-tech accessibility (WCAG),
  empty/loading states, or user-facing error/recovery feedback. Excludes
  browser/CSS/DOM or framework mechanics, machine-to-machine APIs, internal
  logging, and contributor-only docs.

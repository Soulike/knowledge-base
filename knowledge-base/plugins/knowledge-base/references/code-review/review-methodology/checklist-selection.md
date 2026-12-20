# Pass 3 checklist selection

## Scope

This internal sub-reference of
[Code review methodology](review-methodology.md) owns Pass 3 semantic
checklist selection, Scoped Early-Exit checklist scoping, the zero-match
fallback, the three-section checklist contract for Pass 3a/3b, and the built-in
internal review checklist catalog. Read it when entering Pass 3a on every full
or delta incremental review (code-free same-head incremental reruns without
deferred backfill follow
[Incremental code review](../incremental-review.md#incremental-pass-2-and-pass-3-execution)).

## When to update

Update this reference when adding, revising, merging, or removing an internal
Pass 3 review checklist or changing how Pass 3 matches semantic scopes, applies
checklists across Pass 3a and Pass 3b, handles Scoped Early-Exit subsets, or
runs the zero-match fallback.

## Pass 3 selection paths

Choose the matching Pass 3 path below, complete Checkpoint 3 of
[Evaluate applicable Handbooks, Workflows, and Skills](review-methodology.md#evaluate-applicable-handbooks-workflows-and-skills)
over all selected built-in and additive checklists before walking diff hunks,
and record `Macro:` and `Checklists:` per
[Code review output](../review-output.md#5-compact-metadata-footer):

1. **Semantic progressive selection:** Match internal checklists below by
   semantic applicability and exclusions (never file paths alone) and read only
   matching files cumulatively alongside any additive checklists. Use
   `correctness` as the baseline for non-trivial executable code or logic.
   Under [Scoped Early-Exit](../macro-design-review.md#scoped-early-exit),
   select checklists only for independent non-superseded changes and touched
   red-line surfaces (`security`, `testing`, `contracts-and-compatibility`,
   `reliability-and-operations`).
2. **Apply checklists across Pass 3a and Pass 3b:** Each internal checklist
   follows a uniform three-section contract separating discovery from grading:
   - Use **`What to inspect`** (domain surfaces, boundaries, and specialized
     lookup or measurement actions) and **`Defect signals`** (observable
     diff-level red flags) during **Pass 3a** while walking every
     non-superseded file and diff hunk at high recall.
   - Use **`Severity calibration`** (domain-anchored `High`/`Medium` blocking
     floors and non-obvious `Low` boundaries) during **Pass 3b** alongside
     [Verification, severity, and blocking bar](review-methodology.md#verification-severity-and-blocking-bar)
     for grounded symmetric verification, rubric grading, and verdict locking.
3. **Zero-match fallback:** When no internal checklist matches the active
   Pass 3 scope, record `Checklists: none (general review)` and run Pass 3a
   discovery and Pass 3b grounded symmetric verification directly across
   correctness, reliability, compatibility, security, ownership, documentation,
   and tests (scoped under
   [Scoped Early-Exit](../macro-design-review.md#scoped-early-exit) to
   independent non-superseded changes and the three red lines).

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
  configurations, `.dockerignore` files, container runtime entrypoints, or
  runtime config files copied into container images—stage DAG and multi-image
  structure, build-context scoping, layering and BuildKit mounts, shell and
  PID 1 hygiene, non-root runtime compatibility, and platform-specific
  `HEALTHCHECK` or linter false-positive boundaries. Excludes CI/CD workflow
  triggers and job gates, Kubernetes cluster orchestration or networking
  manifests, application business logic, and adversarial threat modeling beyond
  container build/runtime hygiene (co-select `security` for secret exposure,
  untrusted inputs, or supply-chain risks, and `automation-and-ci` when CI
  pipelines also change).
- **[`contracts-and-compatibility`](../checklists/contracts-and-compatibility.md):**
  Public APIs, exported interfaces, CLI flags/outputs, config schemas,
  defaults, error semantics, serialization formats, persisted data/schema
  migrations, or LLM tool/MCP server contracts. Excludes contract-preserving
  private refactors, runtime recovery/scaling, security auth/injection, UI
  ergonomics, and prose-only doc edits.
- **[`docs-and-agent-guidance`](../checklists/docs-and-agent-guidance.md):**
  Maintained READMEs, guides, reference docs, knowledge articles,
  specifications, API/inline commentary, ADRs, glossaries, Agent Skills, repo
  instructions (`AGENTS.md`/`CLAUDE.md`), review checklists, custom agent
  profiles, or workflow prompts—or behavioral/interface/architectural changes
  that may leave maintained docs or guidance stale. Excludes runtime
  correctness, wire/API compatibility, UI ergonomics, CI execution mechanics,
  and test design.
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

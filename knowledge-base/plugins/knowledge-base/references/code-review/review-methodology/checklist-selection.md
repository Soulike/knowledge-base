# Pass 3 checklist selection

## Scope

This internal sub-reference of
[Code review methodology](review-methodology.md) owns Pass 3 semantic
checklist selection, Scoped Early-Exit scoping, the zero-match fallback, the
three-section checklist contract for Pass 3a/3b, and the built-in checklist
catalog. Read it when entering Pass 3a on every full or delta incremental
review (code-free same-head reruns without deferred backfill follow
[Incremental code review](../incremental-review.md#incremental-pass-2-and-pass-3-execution)).

## When to update

Update this reference when adding, revising, merging, or removing an internal
Pass 3 review checklist or changing semantic matching, Pass 3a/3b checklist
application, Scoped Early-Exit subsets, or the zero-match fallback.

## Pass 3 selection paths

Re-evaluate
[applicable Handbooks, Workflows, and Skills](review-methodology.md#evaluate-applicable-handbooks-workflows-and-skills)
if selected built-in or additive checklists reveal an unread domain before
walking the active Pass 3 scope, and track `Macro:` and `Checklists:` (formatted per
[Code review output](../review-output.md#5-compact-metadata-footer)):

1. **Semantic progressive selection:** Match checklists below by semantic
   applicability and exclusions (never file paths alone) and read matching
   files cumulatively alongside additive checklists. Use `correctness` as the
   baseline for non-trivial executable logic. Under
   [Scoped Early-Exit](../macro-design-review.md#scoped-early-exit), select
   checklists only for independent non-superseded areas and in-scope red-line
   surfaces (`security`, `testing`, `contracts-and-compatibility`,
   `reliability-and-operations`).
2. **Three-section Pass 3a/3b contract:** Apply each checklist's `What to
inspect` and `Defect signals` during **Pass 3a** across the
   [active inspection scope](review-methodology.md#progressive-review-checklist-selection),
   and its `Severity calibration` during **Pass 3b**
   alongside
   [Verification, severity, and blocking bar](review-methodology.md#verification-severity-and-blocking-bar).
3. **Zero-match fallback:** When no checklist matches the active Pass 3 scope,
   record `Checklists: none (general review)` and run Pass 3a and Pass 3b
   directly across correctness, reliability, compatibility, security,
   ownership, documentation, and tests (scoped under
   [Scoped Early-Exit](../macro-design-review.md#scoped-early-exit) to
   independent non-superseded areas and the three red lines).

## Internal review checklists

Read each matching checklist when a non-superseded area (or a red-line
surface under Scoped Early-Exit) covers its listed scope. Use the entry flow's
authority, evidence, and responsibility rules for the review mode:

- **[`correctness`](../checklists/correctness.md):** Non-trivial executable
  logic: functional correctness, state/control-flow invariants, semantic
  exploration residue, local roundabout logic, edge cases, regressions across
  full affected responsibility, language/runtime/filesystem semantics,
  structured failure classification, and regex/ad-hoc string matching. Excludes Pass 2 macro architecture/reuse/defensive scope, runtime
  concurrency/scaling/recovery, external wire/API/CLI/schema compatibility,
  adversarial security, test design, frontend internals, UX/accessibility, CI
  mechanics, and doc/Agent audits.
- **[`automation-and-ci`](../checklists/automation-and-ci.md):** CI/CD
  pipelines, GitHub Actions or agentic workflow sources/lockfiles, build/
  packaging/release automation, job gates, permissions, checkout topology,
  artifact handoff, or rerun idempotency. Excludes app logic, app security/
  dependency audits, test effectiveness, general docs, and container-image
  internals (co-select `containers-and-image-builds` when CI builds or edits
  container images in scope).
- **[`containers-and-image-builds`](../checklists/containers-and-image-builds.md):**
  `Dockerfile`s, BuildKit/Buildx Bake definitions, Compose `build` configs,
  `.dockerignore` files, container entrypoints, or runtime config files copied
  into container images—stage DAG, multi-image structure, build-context
  scoping, layers/mounts, shell/PID 1 hygiene, non-root runtime compatibility,
  and platform `HEALTHCHECK`/linter boundaries. Excludes CI triggers/gates,
  Kubernetes orchestration/networking, app logic, and adversarial threat
  modeling beyond build/runtime hygiene (co-select `security` for secrets,
  untrusted inputs, or supply-chain risks, and `automation-and-ci` when CI
  pipelines are also in scope).
- **[`contracts-and-compatibility`](../checklists/contracts-and-compatibility.md):**
  Public APIs, exported interfaces, CLI flags/outputs, config schemas,
  defaults, error semantics, serialization formats, persisted data/migrations,
  or LLM/MCP tool contracts. Excludes contract-preserving private refactors,
  runtime recovery/scaling, security auth/injection, UI ergonomics, and
  prose-only doc edits.
- **[`docs-and-agent-guidance`](../checklists/docs-and-agent-guidance.md):**
  Maintained READMEs, guides, reference docs, knowledge articles, specs,
  API/inline commentary, ADRs, glossaries, Agent Skills, repo instructions
  (`AGENTS.md`/`CLAUDE.md`), review checklists, custom agent profiles, or
  workflow prompts—or behavioral/interface/architectural changes that may leave
  maintained docs or guidance stale. Excludes runtime correctness, wire/API
  compatibility, UI ergonomics, CI execution mechanics, and test design.
- **[`frontend-web`](../checklists/frontend-web.md):** Browser HTML, CSS, DOM,
  client-side JS/TS, UI components/Hooks, rendering or Core Web Vitals, web
  platform APIs, or Chrome Extensions (MV3). Excludes platform-agnostic product
  ergonomics and WCAG journeys, server business logic, client security audits,
  and test design.
- **[`reliability-and-operations`](../checklists/reliability-and-operations.md):**
  Concurrency, shared/persisted state, background/multi-state operations,
  failure recovery, retries, timeouts, resource bounds, performance,
  scalability, observability, or rollout/rollback behavior. Excludes
  single-flow business logic, wire/API/CLI/schema compatibility, adversarial
  security, CI config, and test design.
- **[`security`](../checklists/security.md):** Untrusted inputs, path/
  filesystem containment, authentication, authorization, credentials, secrets,
  cryptography, sensitive logging, HTML/command/query/prompt injection
  surfaces, third-party dependencies/lockfiles, or security-sensitive workflow
  triggers. Excludes non-security logic bugs, non-adversarial performance
  tuning, routine API compatibility, and general CI mechanics outside trust
  boundaries.
- **[`testing`](../checklists/testing.md):** Tests, fixtures, or harnesses—or
  production code carrying observable behavior or implementation/validation
  responsibility (including boundaries with an upstream dependency,
  static/schema gate, or another tested owner) where test protection is owed.
  In change review, look for changes to that behavior or responsibility.
  Excludes ownership-preserving cleanup, production bug hunting outside test
  protection gaps, runtime performance tuning, and CI runner scheduling.
- **[`ux-and-product-experience`](../checklists/ux-and-product-experience.md):**
  Human-facing interfaces or flows across Web, mobile, desktop, or CLI/TUI—
  usability, discoverability, keyboard/assistive-tech accessibility (WCAG),
  empty/loading states, or user-facing error/recovery feedback. Excludes
  browser/CSS/DOM or framework mechanics, machine-to-machine APIs, internal
  logging, and contributor-only docs.

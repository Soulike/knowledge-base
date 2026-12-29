# Implementation: Checklist selection

## Scope

This reference owns Implementation Discovery semantic checklist selection,
area-scoped Early-Exit checklist scoping, the zero-match fallback, the
three-section Discovery/Verification checklist contract, and the built-in
domain checklist catalog. Read it only when entering Discovery (full, delta
incremental, or backfill/re-audit)—never when whole-change (or full-target
present-state) Justification Early-Exit halted the review (`Checklists: deferred`).

## When to update

Update this reference when adding, revising, merging, or removing a built-in
Implementation review checklist or changing semantic matching,
Discovery/Verification checklist application, area-scoped Early-Exit subsets,
or the zero-match fallback.

## Checklist selection paths

Record the applied checklist IDs for the `Checklists:` metadata footer field:

1. **Semantic progressive selection:** Match checklists below by semantic
   applicability and exclusions (never file paths alone) and read **every**
   matching checklist file in full cumulatively alongside additive checklists.
   Use `correctness` as the baseline for non-trivial executable logic. Under
   area-scoped Early-Exit (`Design: early-exit`, or partial present-state
   `Justification: early-exit`), select checklists only for independent
   non-superseded areas and in-scope red-line surfaces (`security`, `testing`,
   `contracts-and-compatibility`, `reliability-and-operations`).
2. **Three-section Discovery/Verification contract:** Apply each checklist's
   `What to inspect` baselines and `Defect signals` during **Discovery** across
   the active inspection scope. Treat `Defect signals` as concise high-recall
   cues rather than exhaustive standalone rule definitions: verify triggered
   candidates against authoritative domain guidance loaded through `ask-kb`
   (its Handbook and Workflow directories) or applicable Skills—loading any
   newly surfaced guidance before Verification judgment—and apply
   `Severity calibration` during **Verification** alongside
   [Code review verification](../review-verification.md#verification-severity-and-blocking-bar).
3. **Zero-match fallback:** When no checklist matches the active Implementation
   scope, record `Checklists: none (general review)` and run Discovery and
   Verification directly across correctness, reliability, compatibility,
   security, ownership, documentation, and tests (scoped under area-scoped
   Early-Exit to independent non-superseded areas and the three red lines).

## Internal review checklists

Read each matching checklist when a non-superseded area (or a red-line surface
under area-scoped Early-Exit) covers its listed scope, applying the active
review mode's authority, evidence, and ownership rules:

- **[`correctness`](../checklists/correctness.md):** Non-trivial executable
  logic: functional correctness, state/control-flow invariants, semantic
  exploration residue, local roundabout logic, edge cases, regressions across
  full affected responsibility, language/runtime/filesystem semantics,
  structured failure classification, and regex/ad-hoc string matching. Excludes
  Justification direction checks, Design architecture/reuse/defensive scope,
  runtime concurrency/scaling/recovery, external wire/API/CLI/schema
  compatibility, adversarial security, test design, frontend internals,
  UX/accessibility, CI mechanics, and doc/Agent audits.
- **[`automation-and-ci`](../checklists/automation-and-ci.md):** CI/CD
  pipelines, GitHub Actions or agentic workflow sources/lockfiles,
  build/packaging/release automation, job gates, permissions, checkout
  topology, artifact handoff, or rerun idempotency. Excludes app logic, app
  security/dependency audits, test effectiveness, general docs, and
  container-image internals (co-select `containers-and-image-builds` when CI
  builds or edits container images in scope).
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
- **[`security`](../checklists/security.md):** Untrusted inputs,
  path/filesystem containment, authentication, authorization, credentials,
  secrets, cryptography, sensitive logging, HTML/command/query/prompt injection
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

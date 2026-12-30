# Semantic domain checklist selection

## Scope

This reference owns semantic domain checklist selection, area-scoped deferral
checklist scoping, the three-section Discovery/Verification checklist contract,
the zero-match general-review fallback, and the ten built-in domain checklists.
Calling workflows decide when to enter domain checklist review, which files or
hunks are in active scope, and how to report applied checklists.

## When to update

Update this reference when adding, revising, merging, or removing a built-in
domain review checklist or changing semantic matching, Discovery/Verification
checklist application, deferral red-line subsets, or the zero-match fallback.

## Selection and application rules

1. **Semantic progressive selection:** Match built-in checklists below by
   semantic applicability and exclusions (never file paths alone) and read
   **every** matching checklist file in full cumulatively alongside any
   additive user-, baseline-, or caller-supplied checklists (retaining each
   additive checklist's declared ID when specified). Use
   [`correctness`](checklists/correctness.md) as the baseline for non-trivial
   executable logic.
2. **Area-scoped deferral subset:** When a blocking design defect or
   obsolete-subsystem direction defect defers line-level review inside
   superseded areas, select checklists only for independent non-superseded
   areas and in-scope
   [cross-cutting red-line](review-standards.md#cross-cutting-red-lines)
   surfaces ([`security`](checklists/security.md),
   [`testing`](checklists/testing.md),
   [`contracts-and-compatibility`](checklists/contracts-and-compatibility.md),
   [`reliability-and-operations`](checklists/reliability-and-operations.md)).
3. **Three-section Discovery/Verification contract:** Walk every active
   in-scope unit against each selected checklist's `What to inspect` baselines
   and `Defect signals` during **Discovery**, recording concrete candidates
   without premature self-censoring or grading, alongside universal
   static-blind-spot checks per
   [Statically unchecked hardcoding](../../knowledge/code-foundation/statically-unchecked-hardcoding.md).
   Treat `Defect signals` as concise high-recall cues rather than exhaustive
   standalone rule definitions: verify triggered candidates against
   authoritative domain guidance loaded through `ask-kb` (its Handbook and
   Workflow directories) or applicable Skills—loading newly surfaced guidance
   before verification judgment—and apply `Severity calibration` during
   **Verification** alongside
   [Grounded symmetric verification](review-standards.md#grounded-symmetric-verification).
4. **Zero-match general-review fallback:** When no checklist matches the active
   review scope, run Discovery and Verification directly across correctness,
   reliability, compatibility, security, ownership, documentation, and tests
   (scoped under area-scoped deferral to independent non-superseded areas and
   the three cross-cutting red lines).

## Built-in domain checklists

Read each matching checklist in full when an active non-superseded area (or a
red-line surface under area-scoped deferral) covers its listed scope:

- **[`correctness`](checklists/correctness.md):** Non-trivial executable logic:
  functional correctness, state and control-flow invariants, semantic
  exploration residue, local roundabout logic, edge cases, regressions across
  the full affected responsibility, language/runtime/filesystem semantics,
  structured failure classification, and regex or ad-hoc string matching.
  Excludes direction and viability checks, structural design/reuse/defensive
  scope, runtime concurrency/scaling/recovery, external wire/API/CLI/schema
  compatibility, adversarial security, test design, frontend internals,
  UX/accessibility, CI mechanics, and doc/Agent audits.
- **[`automation-and-ci`](checklists/automation-and-ci.md):** CI/CD pipelines,
  GitHub Actions or agentic workflow sources and lockfiles,
  build/packaging/release automation, job gates, permissions, checkout
  topology, artifact handoff, or rerun idempotency. Excludes app logic, app
  security/dependency audits, test effectiveness, general docs, and
  container-image internals (co-select `containers-and-image-builds` when CI
  builds or edits container images in scope).
- **[`containers-and-image-builds`](checklists/containers-and-image-builds.md):**
  `Dockerfile`s, BuildKit/Buildx Bake definitions, Compose `build` configs,
  `.dockerignore` files, container entrypoints, or runtime config files copied
  into container images—stage DAG, multi-image structure, build-context
  scoping, layers/mounts, shell/PID 1 hygiene, non-root runtime compatibility,
  and platform `HEALTHCHECK`/linter boundaries. Excludes CI triggers/gates,
  Kubernetes orchestration/networking, app logic, and adversarial threat
  modeling beyond build/runtime hygiene (co-select `security` for secrets,
  untrusted inputs, or supply-chain risks, and `automation-and-ci` when CI
  pipelines are also in scope).
- **[`contracts-and-compatibility`](checklists/contracts-and-compatibility.md):**
  Public APIs, exported interfaces, CLI flags/outputs, config schemas,
  defaults, error semantics, serialization formats, persisted data/migrations,
  or LLM/MCP tool contracts. Excludes contract-preserving private refactors,
  runtime recovery/scaling, security auth/injection, UI ergonomics, and
  prose-only doc edits.
- **[`docs-and-agent-guidance`](checklists/docs-and-agent-guidance.md):**
  Maintained READMEs, guides, reference docs, knowledge articles, specs,
  API/inline commentary, ADRs, glossaries, Agent Skills, repo instructions
  (`AGENTS.md`/`CLAUDE.md`), review checklists, custom agent profiles, or
  workflow prompts—or behavioral, interface, or architectural surfaces whose
  evolution can leave maintained docs or guidance stale. Excludes runtime
  correctness, wire/API compatibility, UI ergonomics, CI execution mechanics,
  and test design.
- **[`frontend-web`](checklists/frontend-web.md):** Browser HTML, CSS, DOM,
  client-side JS/TS, UI components/Hooks, rendering or Core Web Vitals, web
  platform APIs, or Chrome Extensions (MV3). Excludes platform-agnostic product
  ergonomics and WCAG journeys, server business logic, client security audits,
  and test design.
- **[`reliability-and-operations`](checklists/reliability-and-operations.md):**
  Concurrency, shared/persisted state, background/multi-state operations,
  failure recovery, retries, timeouts, resource bounds, performance,
  scalability, observability, or rollout/rollback behavior. Excludes
  single-flow business logic, wire/API/CLI/schema compatibility, adversarial
  security, CI config, and test design.
- **[`security`](checklists/security.md):** Untrusted inputs, path/filesystem
  containment, authentication, authorization, credentials, secrets,
  cryptography, sensitive logging, HTML/command/query/prompt injection surfaces,
  third-party dependencies/lockfiles, or security-sensitive workflow triggers.
  Excludes non-security logic bugs, non-adversarial performance tuning, routine
  API compatibility, and general CI mechanics outside trust boundaries.
- **[`testing`](checklists/testing.md):** Tests, fixtures, or harnesses—or
  production code carrying or altering observable behavior or
  implementation/validation responsibility (including boundaries with an
  upstream dependency, static/schema gate, or another tested owner) where test
  protection is owed. Excludes ownership-preserving cleanup, production bug
  hunting outside test protection gaps, runtime performance tuning, and CI
  runner scheduling.
- **[`ux-and-product-experience`](checklists/ux-and-product-experience.md):**
  Human-facing interfaces or flows across Web, mobile, desktop, or CLI/TUI—
  usability, discoverability, keyboard/assistive-tech accessibility (WCAG),
  empty/loading states, or user-facing error/recovery feedback. Excludes
  browser/CSS/DOM or framework mechanics, machine-to-machine APIs, internal
  logging, and contributor-only docs.

# 0010: Route base plugin Handbooks and Workflows through ask-kb

## Status

Accepted. Amends the base `knowledge-base` plugin entrypoint in
[ADR 0008](0008-consolidate-base-handbooks-under-one-skill-entrypoint.md)
(replacing `handbooks` with `ask-kb` and adding a script-synced **Workflow
directory**) while preserving the isomorphic plugin isolation contract in
[ADR 0007](0007-organize-knowledge-base-as-isomorphic-plugins.md) and native
top-level **Workflow Skills**.

## Context

[ADR 0008](0008-consolidate-base-handbooks-under-one-skill-entrypoint.md)
consolidated the base `knowledge-base` plugin's domain **Handbooks** under
`handbooks`, but the base plugin still ships 14 top-level `workflow-*` Skills
alongside user, project, and third-party plugin Skills. Three harness realities
undermine reliable Workflow discovery:

- **Alphabetical ordering and tail eviction.** Both OpenAI Codex CLI
  (`CoreCompatible` scope-then-name ordering and grouped catalog name ordering)
  and GitHub Copilot CLI sort plugin/user Skills alphabetically by `name`. When
  catalog budgets tighten, `w`-prefixed `workflow-*` Skills sit at the tail of
  the list and are truncated or omitted first.
- **Omitted descriptions in Codex CLI.** Starting in Codex CLI `0.176.0`,
  descriptions are omitted from the initial Skill catalog by default, hiding the
  applicability conditions that distinguish preventative or nuanced Workflows
  from one another.
- **Interactive and unattended requirements.** Humans should not have to
  memorize 14 individual slash commands, yet unattended environments (such as
  automated pull-request reviews and subagents) still require automatic Skill
  discovery without human intervention.

At the same time, demoting stateful multi-step Workflows out of `skills/` into
plain `references/` files carries concrete execution-quality risks:

- **Compaction retention.** GitHub Copilot's SDK documents preserving invoked
  Skill instructions across compaction, whereas ordinary tool-read supporting
  files are summarized as regular tool outputs.
- **Reference nesting depth.** Multi-reference Workflows (such as
  `workflow-watch-pull-request`, which already links 10 local reference files)
  would become two to three hops deep behind a router, conflicting with
  Anthropic and Agent Skills guidance against nested reference chains that cause
  partial reads.
- **Subagent preloading and policy integrity.** Custom subagents can preload
  named Skills via `skills:` but not plain reference files. Conversely, keeping
  top-level `SKILL.md` files marked `disable-model-invocation: true` /
  `policy.allow_implicit_invocation: false` and bypassing that restriction via
  direct file reads from a router would contradict client contracts and this
  repository's own
  [`workflow-resolve-invoked-codex-skill`](../../knowledge-base/plugins/codex/skills/workflow-resolve-invoked-codex-skill/SKILL.md).

## Decision

Upgrade the base `knowledge-base` plugin's consolidated entrypoint to a **Plugin
entrypoint** named `ask-kb` while keeping all **Workflow Skills** as native
model-invocable Skills, using the vocabulary in
[knowledge-base/GLOSSARY.md](../../knowledge-base/GLOSSARY.md):

1. **Consolidated base entrypoint `ask-kb`.** Replace `handbooks` with a single
   model-invocable **Plugin entrypoint** at
   [`skills/ask-kb/SKILL.md`](../../knowledge-base/plugins/knowledge-base/skills/ask-kb/SKILL.md)
   (frontmatter `name: ask-kb`). It retains the universal working foundation and
   **Handbook directory** from
   [ADR 0008](0008-consolidate-base-handbooks-under-one-skill-entrypoint.md) and
   adds routing to a **Workflow directory**. The short `a`-prefixed name is easy
   to invoke manually as a single task-start fallback (`$ask-kb` /
   `/knowledge-base:ask-kb`) while sorting first alphabetically among plugin
   Skills in both Codex CLI and GitHub Copilot CLI to resist tail eviction.
2. **Preserve native model-invocable Workflow Skills.** Keep every base
   `skills/workflow-*/SKILL.md` entrypoint as a native, model-invocable Skill
   with its own 1-level-deep local `references/`. Unattended review agents,
   subagent `skills:` preloading, and Copilot compaction retention remain
   intact.
3. **Separate generated Workflow directory for the 8,000-byte ceiling.** Store
   the base plugin's **Workflow directory** in
   [`skills/ask-kb/references/workflow-directory.md`](../../knowledge-base/plugins/knowledge-base/skills/ask-kb/references/workflow-directory.md)
   rather than inlining it into
   [`skills/ask-kb/SKILL.md`](../../knowledge-base/plugins/knowledge-base/skills/ask-kb/SKILL.md),
   keeping `SKILL.md` safely below Codex CLI's `8,000`-byte silent-truncation
   ceiling (`MAX_SKILL_PROMPT_BYTES`) and avoiding partial-file code generation
   inside hand-authored prose. Read
   [`references/workflow-directory.md`](../../knowledge-base/plugins/knowledge-base/skills/ask-kb/references/workflow-directory.md)
   in parallel with
   [Independent collaboration](../../knowledge-base/plugins/knowledge-base/references/foundation/independent-collaboration.md)
   at task start and re-establish it across compaction and task-stage
   transitions per
   [Keep guidance current](../../knowledge-base/plugins/knowledge-base/references/foundation/independent-collaboration.md#keep-guidance-current).
4. **Native-first, direct-read fallback routing.** Have
   [`references/workflow-directory.md`](../../knowledge-base/plugins/knowledge-base/skills/ask-kb/references/workflow-directory.md)
   instruct Agents to activate any matching Workflow through the client's native
   Skill mechanism when available there, and fall back to reading the linked
   relative `../../workflow-<name>/SKILL.md` directly when omitted or truncated
   from the client's initial Skill list.
5. **Single source of truth with parser-based sync and drift checks.** Treat
   each sibling `skills/workflow-*/SKILL.md` file's YAML frontmatter (`name` and
   `description`) as the sole authoritative trigger source. Build a
   deterministic workspace tool under
   [`knowledge-base/tools/workflow-directory/`](../../knowledge-base/tools/workflow-directory/)
   using standard Markdown and YAML frontmatter parser libraries (never
   hand-rolled regex or string-splitting parsers) that both generates
   [`references/workflow-directory.md`](../../knowledge-base/plugins/knowledge-base/skills/ask-kb/references/workflow-directory.md)
   cleanly and enforces zero drift via `pnpm workflow-directory:check` (included
   in `pnpm check`).
6. **Intra-package isolation and phased rollout.** Keep routing and
   synchronization strictly intra-package per
   [ADR 0007](0007-organize-knowledge-base-as-isomorphic-plugins.md). Roll out
   first in the base `knowledge-base` plugin while designing the tooling and
   conventions to be plugin-agnostic so multi-Skill optional sibling plugins
   (such as `generative-media` and `codex`) can opt in independently later.
   Update downstream repository references ([`.agents/`](../../.agents/),
   [`.github/`](../../.github/), docs, and tests) from `handbooks` to `ask-kb`
   as part of implementation.

## Considered Options

- **Demote all base Workflows into `skills/ask-kb/references/`.** Frees 14
  top-level Skill slots, but loses Copilot compaction retention for active
  Workflow instructions, creates 2–3-level nested reference chains for complex
  Workflows such as `workflow-watch-pull-request`, prevents subagent `skills:`
  preloading, concentrates all unattended Codex discovery onto a single
  descriptionless name, and lacks controlled evidence of execution-quality
  parity.
- **Hide Workflows via `disable-model-invocation: true` and
  `policy.allow_implicit_invocation: false`.** Frees catalog slots, but either
  forces humans to memorize manual slash commands and breaks unattended
  auto-discovery, or—if bypassed by direct reads from a router—violates the
  explicit-only invocation semantics enforced by clients and
  [`workflow-resolve-invoked-codex-skill`](../../knowledge-base/plugins/codex/skills/workflow-resolve-invoked-codex-skill/SKILL.md).
- **Keep `handbooks` separate from a second Workflow router Skill.** Preserves
  the reading-only scope of `handbooks` without renaming it, but forces users
  who want a single task-start fallback to invoke two entrypoints and leaves
  `handbooks` sorting mid-alphabet (`h`).
- **Inline both directories inside `SKILL.md`.** Saves one parallel read on turn
  1, but approaches Codex CLI's hard `8,000`-byte silent-truncation ceiling
  immediately (~6.5 KB existing `handbooks` + ~2.7 KB Workflow metadata) and
  couples generated directory blocks into hand-authored instructions.
- **Name the entrypoint `kb-start` or `apply-kb`.** `kb-start` sorts lower in
  alphabetical eviction order (`k`); `apply-kb` conveys imperative action well
  in Codex's descriptionless list, while `ask-kb` keeps the top `a`-prefix slot
  with shorter, more memorable interactive ergonomics.

## Consequences

- Base plugin Workflow triggers keep one authoritative home (`SKILL.md`
  frontmatter), with zero hand-maintained duplicate triggers and CI-enforced
  zero drift for
  [`references/workflow-directory.md`](../../knowledge-base/plugins/knowledge-base/skills/ask-kb/references/workflow-directory.md).
- Invoking `ask-kb` (automatically or manually) surfaces complete, untruncated
  Workflow descriptions and relative fallback routes even when Codex omits
  descriptions or a client evicts tail `w`-prefixed Skills.
- Native Workflow execution semantics—Copilot compaction protection, 1-level
  reference depth, and subagent `skills:` preloading—are preserved unchanged.
- Top-level Skill slot count in the base plugin remains 15 by deliberate
  trade-off; `ask-kb` mitigates eviction risk by sorting first alphabetically
  and recovering omitted siblings on demand.
- Implementation requires a coordinated rename of `handbooks` references across
  [`.agents/`](../../.agents/), [`.github/`](../../.github/) (including
  maintained-content verification prompts), documentation, and tests.

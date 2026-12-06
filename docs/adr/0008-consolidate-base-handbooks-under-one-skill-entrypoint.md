# 0008: Consolidate base Handbooks under one Skill entrypoint

## Status

Accepted. Amends the base foundation entrypoint name in
[ADR 0007](0007-organize-knowledge-base-as-isomorphic-plugins.md) from
`handbook-foundation` to `handbooks` while preserving its isomorphic plugin
architecture.

## Context

[ADR 0007](0007-organize-knowledge-base-as-isomorphic-plugins.md) reduced
prompt-budget pressure by splitting optional domains into sibling plugins, but
the always-installed base `knowledge-base` plugin still exposed 9 separate
`handbook-*` Skills alongside 12 `workflow-*` Skills (21 Skills total).

Target clients bound their initial Skill-listing budget (Codex CLI defaults to
2% of the context window, or 8,000 characters when unknown, and places
installed plugin Skills in the lowest-priority `User` scope after repository
`Repo` Skills). When a workspace contributes its own Skills, plugin Skill
descriptions are truncated first and tail plugin Skills are omitted entirely.
Exposing every base domain Handbook as an independent top-level Skill also
relies on concurrent multi-Skill selection across overlapping engineering tasks
and multiplies slot usage as curated domains grow.

## Decision

Consolidate the base `knowledge-base` plugin's universal working foundation and
all of its domain **Handbooks** under a single installed **Handbook Skill**
named `handbooks`
([skills/handbooks/SKILL.md](../../knowledge-base/plugins/knowledge-base/skills/handbooks/SKILL.md)),
using the terminology in
[knowledge-base/GLOSSARY.md](../../knowledge-base/GLOSSARY.md):

1. **Single base Handbook Skill entrypoint.** Replace `handbook-foundation` and
   the 8 domain `handbook-*` Skills in the base plugin with
   [skills/handbooks/SKILL.md](../../knowledge-base/plugins/knowledge-base/skills/handbooks/SKILL.md).
   Keep its frontmatter `description` as one concise universal applicability
   rule (without enumerating individual domains) and include a **Handbook
   directory** table inside `SKILL.md` routing each domain **Handbook**
   cumulatively from observable work, material, language, platform, or task
   stage.
2. **Domain Handbooks inside Skill-local `references/`.** Store the base
   plugin's non-Skill domain **Handbooks** at
   `skills/handbooks/references/handbook-<domain>.md` without YAML frontmatter.
   Keep each domain's semantic applicability trigger solely in the
   **Handbook directory** of
   [skills/handbooks/SKILL.md](../../knowledge-base/plugins/knowledge-base/skills/handbooks/SKILL.md)
   so triggers have a single authoritative owner. Keep shared foundation
   references under
   [references/foundation/](../../knowledge-base/plugins/knowledge-base/references/foundation/)
   because multiple Skills consume them.
3. **Multi-domain plugin pattern and cross-plugin naming.** Allow any
   multi-domain Knowledge plugin to adopt the same two-level pattern
   (`skills/<entrypoint>/SKILL.md` routing `references/handbook-<domain>.md`),
   while reserving the bare `handbooks` name exclusively for the always-installed
   base `knowledge-base` plugin so optional sibling plugins keep collision-free
   `handbook-<domain>` Skill names. Leave optional sibling plugins unchanged in
   this migration.
4. **Deterministic reference hygiene.** Extend `pnpm knowledge:check`
   reachability validation to reject unlinked Markdown files under
   `skills/*/references/` and nested `SKILL.md` files inside `references/`,
   preventing new domain **Handbooks** or Skill references from drifting out of
   their owning `SKILL.md`.

## Considered Options

- **Keep one top-level Skill per domain Handbook.** Preserves two-hop direct
  loading, but occupies 9 Skill slots in the base plugin alone, worsens
  description truncation and Rank-3 eviction in repositories with their own
  Skills, and relies on concurrent multi-Skill activation.
- **Expose a single MCP retrieval tool (`mcp.json`).** Eliminates Handbook
  Skill slots, but loses ambient discovery under deferred tool loading
  (`tool_search` in Codex CLI and Copilot CLI), cannot rely on MCP
  `InitializeResult.instructions` (allowlist-gated in Copilot CLI and truncated
  to 250 characters in Codex CLI), adds uncached round-trip latency, and
  introduces local `stdio` server lifecycle and lexical-mismatch challenges for
  a small, principle-heavy corpus.
- **Inject Handbook lists through client Hooks.** Operates outside Skill and
  tool budgets, but sits outside the portable Agent Plugins v1 core, requires
  divergent Codex CLI and Copilot CLI hook configurations, output schemas, and
  environment-variable handling, triggers Codex whole-plugin SHA-256 trust
  reapproval whenever any Knowledge file changes, and omits Copilot in the
  cloud and Copilot CLI's built-in `general-purpose` subagent.
- **Place domain Handbooks in a custom `skills/handbooks/handbooks/` directory
  or plugin-root `handbooks/`.** Either introduces a directory outside Agent
  Skills' standard `references/` layout and requires custom directory
  allowlisting across repository tools; `skills/handbooks/references/handbook-<domain>.md`
  retains clear `handbook-` identity while working natively with Agent Skills
  supporting-file discovery, `agent-doc-size:check`, plugin versioning, content
  verification, and reachability traversal.

## Consequences

- Base `knowledge-base` plugin Skills drop from 21 to 13 (saving 8 Skill
  slots), while
  [skills/handbooks/SKILL.md](../../knowledge-base/plugins/knowledge-base/skills/handbooks/SKILL.md)
  stays well below Codex CLI's 8,000-byte Skill prompt cap and keeps every base
  domain trigger untruncated once opened.
- Reading a base domain **Handbook** adds one concurrent file read from
  [skills/handbooks/SKILL.md](../../knowledge-base/plugins/knowledge-base/skills/handbooks/SKILL.md)
  into `references/handbook-<domain>.md`, and `handbooks` becomes the single
  activation gate for base-plugin domain **Handbooks** (mitigated by its
  universal applicability trigger and explicit invocation when needed).
- Optional sibling plugins remain strictly self-contained with zero static
  cross-plugin links per
  [ADR 0007](0007-organize-knowledge-base-as-isomorphic-plugins.md).
- `pnpm knowledge:check` catches orphan files and nested `SKILL.md` files under
  `skills/*/references/` across every marketplace plugin.

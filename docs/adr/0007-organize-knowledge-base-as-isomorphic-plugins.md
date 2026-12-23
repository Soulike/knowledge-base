# 0007: Organize knowledge-base as isomorphic plugins

## Status

Accepted. Supersedes
[ADR 0005](0005-organize-the-primary-product-as-a-top-level-source-module.md).
Base foundation entrypoint name amended by
[ADR 0008](0008-consolidate-base-handbooks-under-one-skill-entrypoint.md) and
further amended to `ask-kb` with a script-synced Workflow directory by
[ADR 0010](0010-route-base-plugin-handbooks-and-workflows-through-ask-kb.md).
Plugin version allocation timing amended by
[ADR 0009](0009-automate-plugin-version-bumps-on-main.md).

**In-place amendment: optional sibling plugin boundary.** The original decision
allowed self-contained domains to ship separately; Chromium and Azure DevOps
were originally optional sibling plugins. After the base entrypoint became
`ask-kb`, their Handbooks and Knowledge moved into the base plugin. Its
[Handbook directory](../../knowledge-base/plugins/knowledge-base/skills/ask-kb/SKILL.md#handbook-directory)
lets small Handbook-only domains share the base Skill slot and reading
protocol. The amended boundary is recorded in [Decision](#decision).

## Context

[ADR 0005](0005-organize-the-primary-product-as-a-top-level-source-module.md)
organized the primary `knowledge-base` product as a single installable
package at `knowledge-base/plugin/` while reserving a separate top-level
`plugins/<plugin-name>/` directory for auxiliary plugins. In practice, placing
every Knowledge domain and client-specific Workflow into that single package
accumulates more Skills and description metadata than host prompt budgets can
reliably disclose together, causing tail Skills to be truncated in Codex and
Copilot CLI sessions.

Several self-contained domains and client-specific Workflows had no
cross-links with the rest of the knowledge base, yet the single-package
structure exposed all their Skill descriptions in every session. Meanwhile,
the separate `plugins/` directory remained empty and introduced an artificial
structural split between the primary plugin and sibling packages that share
the same Agent Plugins format, Skill conventions, and product-owned tooling.

Additionally, an earlier authoring fallback instructed Handbooks in any bundle
lacking a co-packaged foundation Handbook to duplicate reading-lifecycle
rules locally. Because `knowledge-base` itself is the always-installed base
plugin that owns the foundation Handbook, duplicating lifecycle prose in
optional sibling plugins would create unnecessary drift.

## Decision

Organize all installable Knowledge plugins as isomorphic peer packages under
`knowledge-base/plugins/<plugin-name>/`, registered through the shared
[marketplace](../../.claude-plugin/marketplace.json). Remove the unused
top-level `plugins/` placeholder and its workspace reference.

Keep shared product-specific development facilities—`knowledge-base/lib/`,
`knowledge-base/tools/`, `knowledge-base/AGENTS.md`,
`knowledge-base/GLOSSARY.md`, and `knowledge-base/docs/`—in the top-level
`knowledge-base/` source module beside `knowledge-base/plugins/`. Installed
plugins must remain independent of those development facilities and of a
repository checkout.

Establish the **base-versus-optional runtime contract** alongside strict
static package isolation:

1. **Isomorphic package structure.** Every plugin under
   `knowledge-base/plugins/<name>/` follows the same self-contained layout:
   `plugin.json`, `README.md`, `LICENSE`, `skills/` entrypoints, optional
   `references/`, and optional collocated `tests/`. Plugins that ship Knowledge
   include `knowledge/` leaves and their own Knowledge Catalog
   (`knowledge/index.md`).
2. **Always-installed base plugin.** The
   [`knowledge-base` plugin](../../knowledge-base/plugins/knowledge-base/)
   is always installed with its stable marketplace selector
   (`knowledge-base@knowledge-base`).
   It owns the `ask-kb` base **Plugin entrypoint** (originally named
   `handbook-foundation`, then `handbooks`; see
   [ADR 0008](0008-consolidate-base-handbooks-under-one-skill-entrypoint.md) and
   [ADR 0010](0010-route-base-plugin-handbooks-and-workflows-through-ask-kb.md))
   and the shared reading-lifecycle rules in
   [Keep guidance current](../../knowledge-base/plugins/knowledge-base/references/foundation/independent-collaboration.md#keep-guidance-current).
3. **Optional sibling plugins (as amended).** Keep a small domain with only a
   Handbook and its Knowledge under the base `ask-kb` entrypoint. Reserve
   separate packages for client-specific Workflows, large distinct multi-Skill
   suites, or optional operational Workflows that users install when needed.
   Optional plugins assume the base plugin is installed at runtime for shared
   foundation guidance and reading-lifecycle behavior and do not duplicate
   those rules.
4. **Strict static intra-package isolation.** Every plugin under
   `knowledge-base/plugins/<name>/` must remain strictly self-contained on disk:
   no Markdown link or runtime reading route inside any plugin may cross into a
   sibling plugin or source-module tooling. Contribution Workflows whose
   explicit user-facing task inspects the whole knowledge base may read the
   canonical GitHub repository remotely via the manifest `repository` field
   without creating static cross-plugin dependencies.

Generalize repository Knowledge format and reachability validation, independent
date-based plugin versioning, and content-verification target discovery to
treat every marketplace-registered plugin under `knowledge-base/plugins/<name>/`
uniformly.

## Consequences

- `knowledge-base` keeps its marketplace name and `knowledge-base@knowledge-base`
  selector while relocating from `knowledge-base/plugin/` to
  `knowledge-base/plugins/knowledge-base/`.
- Optional sibling plugins share the same package layout, format checker, and
  verification contract. Small Handbook-only domains share the base Skill
  slot and reading protocol instead of consuming a slot per domain.
- Optional Handbooks remain concise without duplicating collaboration
  reading-lifecycle rules, because the always-installed base plugin owns them
  at runtime while static package reachability enforces zero cross-plugin links.
- Plugins that ship Knowledge maintain their own Knowledge Catalog. Each
  plugin has an independent date-based version derived from changes to its
  own `knowledge/`, `references/`, and `skills/` directories.

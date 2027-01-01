# Repository conventions

## Agent skills

Specs and tickets use [GitHub Issues](docs/agents/issue-tracker.md) and the
[five-role triage vocabulary](docs/agents/triage-labels.md). Before design or
implementation, follow [domain-document instructions](docs/agents/domain.md) and
select context from the [glossary map](GLOSSARY-MAP.md).

## Repository architecture

This marketplace and source monorepo centers on `knowledge-base`. Its
[source module](knowledge-base/README.md) owns installable isomorphic plugins
under `knowledge-base/plugins/<plugin-name>/`—anchored by the always-installed
base [knowledge-base plugin](knowledge-base/plugins/knowledge-base/README.md)
plus optional plugins—alongside product-specific instructions, domain docs,
tooling, and libraries; read [source-module rules](knowledge-base/AGENTS.md) when
working under `knowledge-base/`. Root [docs/](docs/) owns repo-wide rules and
ADRs (add plugin-specific glossaries, design docs, or ADRs only when content
needs maintaining); [.github/](.github/) owns repo-wide automation sharing
source-module code via the [pnpm workspace](pnpm-workspace.yaml).

- **Self-contained packages and base runtime:** Each plugin ships its manifest,
  docs, Skills, and packaged references/runtime (plus `knowledge/` and a
  Knowledge Catalog, omitted only by Skill-only plugins) and runs without
  source-module tooling, the pnpm workspace, repo-root files, or static
  cross-plugin links. Base `knowledge-base` owns the `ask-kb` Plugin entrypoint,
  universal working-charter references (`references/foundation/`: collaboration,
  reading lifecycle, maintained-artifact coherence), base domain Handbooks
  (`skills/ask-kb/references/handbook-*.md`), and script-synced
  [Workflow directory](knowledge-base/plugins/knowledge-base/skills/ask-kb/references/workflow-directory.md).
  Optional sibling plugins assume it is installed at runtime without duplicating
  foundation rules.
- **Dependency boundary and one-way delegation:** Place each workflow, Skill, or
  reference at one authoritative home by dependency boundary. Material valid
  independently of this repo's layout, catalog, versioning, CI gates, and this
  product's internal domain model, content taxonomy, and organization policy
  belongs in `knowledge-base/plugins/<plugin-name>/` (`skills/` or `references/`,
  using the [base plugin](knowledge-base/plugins/knowledge-base/) for
  cross-domain craft), even when discovered during maintenance. Only
  repo-coupled rules, maintenance orchestration, and rules defining,
  classifying, modeling, or validating this product's internal architecture
  belong in [`.agents/skills/`](.agents/skills/)
  ([repository-maintenance workflows](GLOSSARY.md#repository-maintenance-workflow)),
  local `references/`, or `.agents/references/` when shared across them.
  Maintenance workflows delegate **one-way** to the owning plugin without
  restating, paraphrasing, splitting, or overriding general-purpose craft;
  reading checkout plugin content creates no dependency for another installed
  plugin.
- **Plugin reference placement:** Single-Skill references (including packaged
  domain Handbooks) live in that Skill's `references/`; multi-Skill shared
  references live in `references/<domain>/`. Route directly from consuming steps
  or Handbook directories without reference indexes; cross-plugin sharing
  requires reconsidering ownership over a repo-global route.
- **Symmetric independence and product-interface isolation:** General-purpose
  installed content (subject guidance, usage Skills, shared references) may
  target a product, platform, protocol, or domain, but stays independent of any
  downstream repo, layout, domain model, policy, or private infrastructure—and
  symmetrically independent of this product's internal architecture. Generalize
  project-derived material only when valid without that project; otherwise keep
  it in the source project. Only installed workflows whose explicit user-facing
  task interacts with this product (such as contributing) and their dedicated
  product-interface contracts may rely on this product's internal model;
  general-purpose installed content must not depend on, assume, or route to
  them.
- **Contribution Skill boundary:** A contribution Skill may read its manifest's
  `repository` field to inspect canonical source and issue history remotely and
  publish a sanitized issue or confirmed sanitized incremental comment without a
  checkout. Treat the installed plugin as read-only; source edits, Git refs,
  PRs, and post-publication issue activity fall outside that workflow.
- **Maintenance entrypoint:** Use
  [maintain-knowledge-base](.agents/skills/maintain-knowledge-base/SKILL.md)
  when assessing contribution classification, ownership, or placement, and for
  authorized changes adding, editing, restructuring, or removing Knowledge,
  Workflow Skills, Handbook Skills, Skill references, or governing Agent
  instructions and prompts. It classifies every affected responsibility before
  selecting workflows and the smallest coherent operation; assessment alone
  never authorizes edits.

## Markdown references

Write prose references to statically known repo files or headings as
document-relative Markdown links (link text may show repo-root-relative paths;
inline code alone does not qualify), except under `.github/scripts/*/prompts/`,
`.github/workflows/*.md` (excluding `.github/workflows/README.md`), and
`.github/workflows/shared/*.md`, which resolve from repo root with
repo-root-relative targets and no `..` components. `pnpm links:check` validates
document-relative links; `pnpm prompt-links:check` validates prompt and Agentic
workflow links and headings.

Literal command operands, path patterns, directory-layout entries, and paths
resolved only after selecting or creating a runtime workspace (including
isolated checkouts) are not static prose references.

## Markdown tests

Tests inspecting Markdown documents must use the repository's existing Markdown
parser and assert against parsed structure; treat raw Markdown solely as parser
input without matching, splitting, or replacing text.

## Agent document size limits

`pnpm agent-doc-size:check` (in `pnpm check`) enforces UTF-8 byte ceilings
across every marketplace plugin's `knowledge/**/*.md`, `references/**/*.md`, and
`skills/**/*.md`, plus `.agents/**/*.md`:

- `<= 8,000` UTF-8 bytes for Skill entrypoints (`skills/<skill-name>/SKILL.md`
  under plugins and `.agents/skills/<skill-name>/SKILL.md`);
- `<= 20,480` UTF-8 bytes for all other checked Agent-read Markdown documents.

Keep the combined `AGENTS.md` chain comfortably below Codex CLI's `32,768`-byte
(32 KiB) cap; see
[Client document size limits for AI agents](knowledge-base/plugins/knowledge-base/knowledge/agents/client-document-size-limits.md)
for client limits and progressive-disclosure or splitting rules.

## Behavioral and documentation change summary

PRs (or pre-PR handoffs) adding or substantively revising maintained Knowledge,
Workflow Skills, Handbook Skills, Skill references, or maintained Agent
instructions/prompts should concisely state:

- affected responsibilities and changes (noting any new plugin at `"0.0.0"`;
  existing plugin versions stay untouched in PRs and auto-bump on `main`);
- deterministic checks run (`pnpm check`, PR plugin version check, etc.); and
- probe decision per
  [Verify reader understanding](knowledge-base/plugins/knowledge-base/references/agents/reader-understanding.md#summarize-probe-decisions)
  (why low risk skipped probing, or what risky boundary/scenario was probed,
  what surfaced, and what changed).

Keep lasting rules in their authoritative Knowledge, Skill, or reference; omit
design-history files, raw transcripts, model capability essays, reasoning-effort
tables, and failed-attempt rosters from PRs.

## Plugin compatibility

Target Codex and GitHub Copilot; Claude Code is out of scope.

Keep the single marketplace at
[`.claude-plugin/marketplace.json`](.claude-plugin/marketplace.json)
(legacy-compatible bridge accepted by both clients, outside Agent Plugins v1),
selecting the base
[knowledge-base manifest](knowledge-base/plugins/knowledge-base/plugin.json) via
`./knowledge-base/plugins/knowledge-base` and optional siblings under
`./knowledge-base/plugins/<plugin-name>`. Package each plugin as Agent Plugins
v1.0.0 (`plugin.json`, portable `skills/`, optional root `mcp.json`,
client-specific components outside the portable core). Match marketplace entry
names to `plugin.json`, keep marketplace and base plugin identity
`knowledge-base` stable, and keep installed Skill links relative to their
containing file regardless of checkout location.

## Authoritative sources

- [OpenAI: local marketplace discovery](https://developers.openai.com/plugins/build/plugins#how-local-marketplaces-work)
- [GitHub: Copilot CLI plugin and marketplace reference](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-plugin-reference)
- [Agent Plugins v1 specification](https://agent-plugins.org/specification)
- [Agent Plugins compatible clients](https://agent-plugins.org/compatible-clients)

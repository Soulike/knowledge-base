# Repository conventions

## Agent skills

Engineering specs and tickets use [GitHub Issues](docs/agents/issue-tracker.md)
and the [five-role triage vocabulary](docs/agents/triage-labels.md).
Before design or implementation, follow the
[domain-document instructions](docs/agents/domain.md) and select the applicable
context from the [glossary map](GLOSSARY-MAP.md).

## Repository architecture

This repository is a marketplace and source monorepo centered on the
`knowledge-base` product. Its [source module](knowledge-base/README.md) owns
all installable isomorphic plugins under `knowledge-base/plugins/<plugin-name>/`
(including the always-installed base
[knowledge-base plugin](knowledge-base/plugins/knowledge-base/README.md) and
optional domain or client plugins), alongside product-specific development
tooling, libraries, and domain documents. The repository root owns shared
automation, marketplace metadata, and contributor instructions. When authoring
or reviewing Knowledge plugins, read the
[authoring rules](knowledge-base/AGENTS.md).

- Keep each marketplace-selected plugin package self-contained, with its own
  manifest, user documentation, Skills, and any packaged references or runtime
  implementation; plugins that ship Knowledge also include their own Knowledge
  leaves and Knowledge Catalog, while optional Skill-only plugins may omit both.
  Installed content must not depend on its source module's development tooling,
  repository-root files, or static links into sibling plugins.
- Designate `knowledge-base` (`knowledge-base/plugins/knowledge-base/`) as the
  always-installed base plugin owning the `ask-kb` base Plugin entrypoint, its
  universal working-charter references (`references/foundation/`, including
  shared reading-lifecycle and maintained-artifact coherence rules), its
  packaged base domain Handbooks (`skills/ask-kb/references/handbook-*.md`),
  and its script-synced
  [Workflow directory](knowledge-base/plugins/knowledge-base/skills/ask-kb/references/workflow-directory.md).
  Optional sibling plugins assume the base plugin is installed at runtime
  without duplicating those foundation rules locally or adding static
  cross-plugin links.
- Keep product-specific development instructions, domain documents, tooling,
  and libraries in the owning source module beside `knowledge-base/plugins/`.
  Root [docs/](docs/) owns repository-wide development rules and architectural
  decisions. Create plugin-specific glossaries, design documents, and ADRs only
  when there is content to maintain.
- [`.agents/skills/`](.agents/skills/) contains
  [repository-maintenance workflows](GLOSSARY.md#repository-maintenance-workflow);
  `.agents/references/` holds references shared only by those workflows.
  Maintenance workflows may read canonical plugin content from the checkout;
  this does not make that content a dependency of another installed plugin.
- [.github/](.github/) owns repository-wide automation. Product-specific
  tooling and libraries live in their source module and are shared with root
  automation through the [pnpm workspace](pnpm-workspace.yaml); each installed
  plugin must remain usable without that workspace.

Choose a workflow or Skill's location by its **dependency boundary**, and keep
one authoritative copy. Any guidance, judgment criterion, or workflow that
remains valid independently of this repository's layout, catalog, versioning,
CI gates, and this product's own internal domain model, content taxonomy, and
organization policy belongs in `knowledge-base/plugins/<plugin-name>/` (using
the base [knowledge-base plugin](knowledge-base/plugins/knowledge-base/) for
general-purpose cross-domain guidance) under its `skills/<skill-name>/` or
`references/` directory—including when it originates while maintaining this
repository. Only repository-coupled rules, maintenance orchestration, and rules
that exist only to define, classify, model, or validate this product's own
internal architecture belong in `.agents/`: put repository-maintenance workflows
under `.agents/skills/<skill-name>/`, and put their repository- and
product-specific references in each workflow's `references/` directory or
`.agents/references/` when shared across those workflows.

Repository-maintenance workflows and their references delegate **one-way** to
`knowledge-base/plugins/knowledge-base/` (or the owning plugin under
`knowledge-base/plugins/`) without restating, paraphrasing, splitting, or
locally overriding general-purpose guidance, quality rules, or evaluation
procedures owned there. Within any plugin package, a reference used by one Skill
(including packaged domain Handbooks routed by a multi-domain Handbook Skill)
belongs in that Skill's `references/` directory, and a reference shared by
Skills in the same plugin belongs under that plugin's `references/<domain>/`.
Route directly from the consuming Skill step or Handbook directory and do not
create reference indexes. Sharing across plugin packages requires reconsidering
ownership rather than adding a repository-global route.

General-purpose installed plugin content—installed subject guidance, usage
Skills, and shared references—must preserve symmetric **downstream-project
independence** and **domain-model neutrality**. It may target a product,
platform, protocol, or engineering domain, but must not require a particular
downstream repository, path layout, domain model, organization policy, or
private infrastructure—and, symmetrically, must remain valid independently of
this product's own internal domain model, content taxonomy, and organization
policy. Generalize project-derived material only when it remains correct
without that project; otherwise leave it in the source project.

Only installed workflows whose explicit user-facing task is interacting with
this product (such as contributing to it) and their dedicated
product-interface contracts may rely on this product's internal model;
general-purpose installed Skills and shared references must not depend on,
assume, or route to those product-interface contracts.

A contribution Skill may read its plugin manifest's `repository` field, use
that explicit identity to inspect the canonical source and issue history
remotely, and publish a sanitized issue or confirmed sanitized incremental
comment without a source checkout. Treat the installed plugin as a read-only
runtime artifact. Source modification, Git refs, pull requests, and issue
activity after the publication terminal result are outside that workflow.

Use [maintain-knowledge-base](.agents/skills/maintain-knowledge-base/SKILL.md)
when assessing a contribution's classification, ownership, or placement, and
whenever an authorized change adds, corrects, rewrites, splits, merges, moves,
or removes Knowledge, a Workflow Skill, a Handbook Skill, a Skill reference, or
maintained Agent instructions and prompts that govern them. It classifies every
affected responsibility before selecting repository-maintenance workflows and
the smallest coherent operation; assessment alone does not authorize edits.

## Markdown references

Outside `.github/scripts/*/prompts/`, write every prose reference to another
statically known repository file or to a document heading as a Markdown link
whose target is relative to the document that contains it. The link text may
show the repository-root-relative path when that helps the reader, but an
inline-code pathname alone does not satisfy this requirement.

Markdown under `.github/scripts/*/prompts/`, Agentic workflow sources under
`.github/workflows/*.md` except `.github/workflows/README.md`, and shared
Agentic workflow components under `.github/workflows/shared/*.md` are consumed
with the repository root as their path base. Use repository-root-relative
Markdown link targets there, and do not use `..` components. `pnpm links:check`
validates document-relative links outside these prompt sources; `pnpm
prompt-links:check` separately validates their repository-root-relative links
and headings.

A pathname used as a literal command operand, a path pattern, or an entry in a
directory-layout diagram is not a prose reference. A pathname resolved only
after selecting or creating a runtime workspace, including a path inside an
isolated checkout, is not a static reference to the source document's
repository.

## Markdown tests

Tests that inspect Markdown documents must use the repository's existing
Markdown parser and assert against the parsed structure. Treat Markdown source
text only as parser input; do not infer Markdown structure by matching,
splitting, or replacing raw text.

## Agent document size limits

`pnpm agent-doc-size:check` (included in `pnpm check`) enforces UTF-8 byte
ceilings across every marketplace-registered plugin's `knowledge/**/*.md`,
`references/**/*.md`, and `skills/**/*.md`, plus `.agents/**/*.md`:

- `<= 8,000` UTF-8 bytes for Skill entrypoints (`skills/<skill-name>/SKILL.md`
  under plugins and `.agents/skills/<skill-name>/SKILL.md`); and
- `<= 20,480` UTF-8 bytes for all other checked Agent-read Markdown documents.

Keep this file concisely bounded well below Codex CLI's `32,768`-byte (32 KiB)
project-instruction cap. See
[Client document size limits for AI agents](knowledge-base/plugins/knowledge-base/knowledge/agents/client-document-size-limits.md)
for the underlying client limits and progressive-disclosure or splitting
guidance.

## Behavioral and documentation change summary

A pull request (or handoff when authoring stops before a pull request exists)
that adds or substantively revises maintained Knowledge, Workflow Skills,
Handbook Skills, Skill references, or maintained Agent instructions or prompts
should include a concise summary covering:

- affected responsibilities and what changed (noting any newly added plugin
  using the `"0.0.0"` placeholder; existing plugin versions remain untouched in
  pull requests and are bumped automatically on `main` after merge);
- deterministic checks run (`pnpm check`, PR plugin version check, etc.); and
- probe decision per
  [Verify reader understanding](knowledge-base/plugins/knowledge-base/references/agents/reader-understanding.md#summarize-probe-decisions):
  either why the change is low risk and skipped probing, or which risky
  boundary or scenario was probed, what surfaced, and what changed in the text.

Keep lasting rules in their authoritative Knowledge, Skill, or reference rather
than adding design-history files. Raw transcripts, model capability essays,
reasoning-effort tables, and failed-attempt rosters are not required in pull
requests.

## Plugin compatibility

Target Codex and GitHub Copilot. Claude Code compatibility is out of scope.

Keep the single marketplace at
[`.claude-plugin/marketplace.json`](.claude-plugin/marketplace.json). This
legacy-compatible path is a compatibility bridge accepted by both target
clients; it is neither client's native marketplace format and is not part of
Agent Plugins v1.

Package every plugin as an Agent Plugins v1.0.0 directory with its own
`plugin.json`. Put portable behavior in its `skills/` and, when needed, an
`mcp.json` at the plugin root. Keep client-specific components outside the
portable core. Match each marketplace entry's name with its plugin manifest
name. Keep the marketplace name `knowledge-base` and its existing
`knowledge-base` plugin identity stable.

The [marketplace](.claude-plugin/marketplace.json) selects the base
[knowledge-base manifest](knowledge-base/plugins/knowledge-base/plugin.json)
through `./knowledge-base/plugins/knowledge-base`, alongside any optional
sibling plugins under `./knowledge-base/plugins/<plugin-name>`. Relative links
inside installed Skills resolve from their own `SKILL.md` or packaged reference
file, independently of the repository checkout location.

## Authoritative sources

- [OpenAI: local marketplace discovery](https://developers.openai.com/plugins/build/plugins#how-local-marketplaces-work)
- [GitHub: Copilot CLI plugin and marketplace reference](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-plugin-reference)
- [Agent Plugins v1 specification](https://agent-plugins.org/specification)
- [Agent Plugins compatible clients](https://agent-plugins.org/compatible-clients)

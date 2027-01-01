# Knowledge-base source module

Use the [plugin glossary](GLOSSARY.md) for product terms. This source module
([ADR 0007](../docs/adr/0007-organize-knowledge-base-as-isomorphic-plugins.md))
houses isomorphic installable plugins under `plugins/<plugin-name>/`, anchored
by the always-installed base [knowledge-base plugin](plugins/knowledge-base/).
Each package is standalone and usable without this source module, a checkout, or
static cross-plugin links; optional sibling plugins assume the base plugin is
installed at runtime for shared foundation guidance and reading lifecycle
without duplicating those rules. Enforce root
[repository architecture](../AGENTS.md#repository-architecture) and
[Agent document size limits](../AGENTS.md#agent-document-size-limits).

## Knowledge

Non-procedural canonical leaves live under `plugins/<plugin-name>/knowledge/`
(base [knowledge/](plugins/knowledge-base/knowledge/)), cataloged in
`knowledge/index.md` (omitted by Skill-only plugins) and reachable from a
same-package installed Skill (`pnpm knowledge:check`). When assessing, creating,
editing, or reviewing Knowledge, invoke
[maintain-knowledge-base](../.agents/skills/maintain-knowledge-base/SKILL.md)
and read
[`maintain-knowledge.md`](../.agents/skills/maintain-knowledge-base/references/maintain-knowledge.md)
([Knowledge authoring contract](../.agents/skills/maintain-knowledge-base/references/maintain-knowledge.md#knowledge-authoring-contract),
[Frontier-model default admission gate](../.agents/skills/maintain-knowledge-base/references/maintain-knowledge.md#frontier-model-default-admission-gate)).

## Skills and references

Installed entrypoints live under `plugins/<plugin-name>/skills/<name>/SKILL.md`
(`ask-kb` for the base Plugin entrypoint, `workflow-` for Workflow Skills,
plugin-unique `handbook-` for optional sibling and single-domain Handbook
Skills). Single-Skill references—including packaged domain Handbooks and
script-synced `workflow-directory.md` (`pnpm workflow-directory:check`)—belong
in `skills/<skill>/references/`; shared references belong in
`references/<domain>/`, using intra-package relative links. When assessing,
creating, editing, or reviewing Skills or Skill references, invoke
[maintain-knowledge-base](../.agents/skills/maintain-knowledge-base/SKILL.md)
and read
[`maintain-skill.md`](../.agents/skills/maintain-knowledge-base/references/maintain-skill.md)
([Foundation and conditional routing](../.agents/skills/maintain-knowledge-base/references/maintain-skill.md#foundation-and-conditional-routing),
[Model a Workflow Skill](../.agents/skills/maintain-knowledge-base/references/maintain-skill.md#model-a-workflow-skill))
and
[`maintain-skill-reference.md`](../.agents/skills/maintain-knowledge-base/references/maintain-skill-reference.md)
([Placement and package boundaries](../.agents/skills/maintain-knowledge-base/references/maintain-skill-reference.md#placement-and-package-boundaries),
[Necessity, ownership, and footprint](../.agents/skills/maintain-knowledge-base/references/maintain-skill-reference.md#necessity-ownership-and-footprint)).

## Development support

[lib/](lib/) holds source-only imported modules; [tools/](tools/) holds
executable development and release entrypoints. Tools may import libraries;
libraries must not depend on tools. Repository automation may import libraries
or call tools. Both may inspect canonical plugin content, while
`plugins/<plugin-name>/` must not depend on them.

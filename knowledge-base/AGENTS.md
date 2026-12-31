# Knowledge-base plugin authoring

Use the [plugin glossary](GLOSSARY.md) for Knowledge, Workflow Skills, Plugin
entrypoints, Handbooks, Handbook Skills, Handbook directories, Workflow
directories, and Skill references. This directory is the `knowledge-base` product's source module. Its isomorphic
installable packages live under `plugins/<plugin-name>/`, anchored by the
always-installed base [knowledge-base plugin](plugins/knowledge-base/). Every
package under `plugins/<plugin-name>/` is a complete installed plugin and must
remain usable without the rest of this source module, a repository checkout, or
static links into another plugin.

At runtime, optional sibling plugins under `plugins/<plugin-name>/` assume the
base `knowledge-base` plugin is installed for shared foundation guidance and
reading-lifecycle behavior, while preserving strict static intra-package link
isolation.

Apply the
[dependency-boundary, domain-model neutrality, product-interface isolation, and one-way delegation rules](../AGENTS.md#repository-architecture)
to `plugins/<plugin-name>/`: keep general-purpose subject guidance, usage
Skills, and shared references inside the owning plugin package free of this
repository's layout, internal domain model, content taxonomy, and organization
policy, and keep dedicated product-interface contracts isolated to installed
workflows whose explicit user-facing task is interacting with this product.
Rules that exist only to define, classify, model, or validate this product's own
internal architecture belong in
[repository-maintenance workflows](../GLOSSARY.md#repository-maintenance-workflow)
under `.agents/`, delegating one-way to general-purpose craft in
[plugins/knowledge-base/](plugins/knowledge-base/).

## Reader understanding

Write Knowledge, Workflow Skills, Handbook Skills, and Skill references for
both humans and Agents with different background knowledge and comprehension
abilities. Assume readers have the subject's stated prerequisites, but have not
participated in authoring and do not know internal terminology. Supply the
context they need using
[Maintained document quality](plugins/knowledge-base/knowledge/documentation/maintained-document-quality.md#design-for-reader-use).
The author's ability to understand a passage does not establish that its readers
can understand or apply it.

Assess whether a change warrants a weak-model or blind probe using
[Verify reader understanding](plugins/knowledge-base/references/agents/reader-understanding.md)
to catch hidden prerequisites, ambiguous boundaries, or trigger confusion before
pull-request review. Low-risk edits skip probing; final suitability and
semantic review happens in pull-request AI review.

## Knowledge

Each plugin's `knowledge/` directory (starting with the base plugin's
[knowledge/](plugins/knowledge-base/knowledge/)) contains canonical Knowledge
organized by domain. A leaf's concrete reading need must follow from the user's
work, subject, or current material before a Workflow Skill makes the decisions
that the understanding informs. Removing every consuming Workflow or Handbook
must not remove that reason to read it.

Keep each plugin's `knowledge/index.md` (such as the base plugin's
[knowledge/index.md](plugins/knowledge-base/knowledge/index.md)) as that
plugin's complete maintenance inventory of Knowledge. List every leaf directly
with its `time-sensitive` or `evergreen` Knowledge Type. Catalog link labels use
plugin-root-relative paths; their targets resolve relative to the catalog file.
Use subdirectories for organization rather than nested catalogs. An optional
Skill-only plugin with no Knowledge leaves (such as
[`utilities`](plugins/utilities/README.md)) may omit `knowledge/` and its
catalog while still passing Skills-directory and isolation validation.

Every leaf must remain reachable from at least one installed Plugin entrypoint,
Workflow Skill, or Handbook Skill in the same plugin package through direct
package-local Markdown links and eligible packaged references (including
packaged domain Handbooks in a Plugin entrypoint's or multi-domain Handbook
Skill's local `references/` directory). Runtime
traversal stops at Knowledge; Catalog membership, repository-maintenance
content, tests, research, README files, sibling plugins, and links between
Knowledge leaves do not establish an installed reading route. The required
`pnpm knowledge:check` command enforces this contract across every
marketplace-registered plugin, and also rejects unlinked Markdown files and
nested `SKILL.md` entrypoints inside `skills/*/references/`.

Each leaf must supply enough context for its independent reading responsibility
and for every complete-file or context-sufficient-section route that selects
it. Do not add `Related Knowledge`, `See also`, or similar leaf indexes. For a
claim that depends on another leaf, state the relied-upon conclusion as a
brief local premise with an inline link where the dependency is applied. Give
focused readers the condition that determines the specialized choice; the target
owns its full rule, rationale, and examples. Keep the premise when a Handbook
co-selects the owner. A context-sufficient section supplies it where it applies
the dependency, so a reader entering that section can make the specialized
choice.

### Frontier-model default admission gate

Alongside the independent reading reason and semantic ownership checks, apply
this frontier-model default (no-op) admission check to every proposed or
existing leaf:

1. **Reject or retire:** frontier coding Agents already apply the guidance
   reliably without prompting, the subject is outside target Agent work (for
   example, offline work requiring a human operator), or it duplicates an
   existing leaf that owns the same subject responsibility.
2. **Known by frontier models when quizzed, but frequently forgotten or violated
   during real execution:** eligible at its own semantic owner; keep it concise
   as a reminder rather than paraphrasing a textbook or official guide.
3. **Non-obvious empirical, platform, protocol, or post-cutoff fact not reliably
   known from model defaults:** eligible for substantive Knowledge coverage.

For borderline claims, use evidence from real execution: knowing an answer when
quizzed does not establish that it is applied reliably without prompting.

## Skills and references

Each plugin's `skills/` directory (such as the base plugin's
[skills/](plugins/knowledge-base/skills/)) owns installed Plugin entrypoints,
Workflow Skills, and Handbook Skills. Keep each entrypoint in an immediate
child directory with one `SKILL.md`, and match the directory name to its
frontmatter `name`. Reserve the registered name `ask-kb` exclusively for the
always-installed base `knowledge-base` plugin's consolidated Plugin entrypoint;
use `workflow-` for Workflow Skills and plugin-unique `handbook-` names for
optional sibling plugins' Handbook Skills (and single-domain Handbook Skills),
without custom kind metadata, aliases, wrapper Skills, or a prefix-kind
checker. When an authorized change renames, replaces, or removes an entrypoint,
update every consumer and remove the obsolete registered name rather than
preserving a compatibility route.

A Workflow Skill owns an independently invoked user task's decisions, actions,
failure and stopping behavior, outputs, and completion criteria. Its description
selects that task from the user's requested result. Keep Workflow Skills as
native model-invocable Skills so unattended discovery, compaction retention,
one-level-deep Skill-local references, and subagent preloading stay intact. A
Workflow may read canonical Knowledge directly when an execution step requires
it and cannot safely depend on native co-selection of a Handbook.

A consolidated **Plugin entrypoint**—starting with the base plugin's
[skills/ask-kb/SKILL.md](plugins/knowledge-base/skills/ask-kb/SKILL.md)—combines
a **Handbook directory** (and, for the base plugin, its universal working
foundation) with a script-synced **Workflow directory** stored at
`skills/<entrypoint>/references/workflow-directory.md`. Keep the Workflow
directory out of `SKILL.md` to preserve headroom below Codex CLI's `8,000`-byte
Skill prompt cap, derive it solely from sibling `skills/workflow-*/SKILL.md`
YAML frontmatter via `pnpm workflow-directory:sync` (enforced with zero drift by
`pnpm workflow-directory:check`, included in `pnpm check`), and instruct Agents
to invoke matching Workflows natively when available and fall back to reading
their linked `SKILL.md` directly when omitted or truncated from the initial
Skill list. An optional multi-Skill sibling plugin adopting this pattern must
use a plugin-unique entrypoint name rather than `ask-kb`.

A Handbook owns required reading for the base plugin's universal working
foundation or for one user task family, technical domain, or stable platform
context. A single-domain Handbook Skill exposes one Handbook directly in
`skills/handbook-<domain>/SKILL.md`, with its description written as one short
semantic applicability rule decidable from the user's work or current material
(without enumerating internal Knowledge or package branches). A multi-domain
Handbook Skill or consolidated Plugin entrypoint—starting with the base
plugin's [skills/ask-kb/SKILL.md](plugins/knowledge-base/skills/ask-kb/SKILL.md)—uses
a two-level layout: one `SKILL.md` entrypoint whose concise description states
its universal or multi-domain applicability rule without enumerating individual
domains or Workflows, paired with a **Handbook directory** routing Skill-local
packaged domain Handbooks at `skills/<entrypoint>/references/handbook-<domain>.md`.
Packaged domain Handbooks omit YAML frontmatter so the **Handbook directory**
remains the single authoritative owner of each domain's semantic trigger; an
optional multi-domain sibling plugin adopting this pattern must still use a
plugin-unique `handbook-` (or plugin-unique entrypoint) name rather than
`ask-kb`. In a multi-domain Handbook Skill or consolidated Plugin entrypoint,
keep all shared reading-protocol rules—supplemental precedence, relative link
resolution, complete foundation and cumulative conditional package selection,
focused-learning defaults, non-exhaustive coverage and valid no-match behavior,
no rule inference without reading, and domain independence—centralized in
`SKILL.md`, and keep each packaged domain Handbook
(`skills/<entrypoint>/references/handbook-<domain>.md`) as a pure declarative
routing manifest containing only its `Foundation` (when present),
`Conditional packages`, and genuine domain-specific routing or bundling
exceptions. Single-domain standalone Handbook Skills
(`skills/handbook-<domain>/SKILL.md`) keep their own self-contained reading
protocol.

Reuse an existing Handbook when it already owns the reading scene. Add another only for a distinct task family, technical domain, or stable
platform context—never as a narrow 1:1 wrapper for one Knowledge leaf's specific
practice. A distinct, self-contained domain, framework, or platform entry may
start sparsely with a single curated Knowledge leaf (and explicitly
non-exhaustive coverage) even when a broader language or engineering Handbook
also co-selects on the same work, provided that broader Handbook does not itself
own that specialized domain scene. A sparse domain or platform entry must
include a valid no-match path for unrelated work within that domain or platform.

A Handbook may define a foundation required for its primary artifact work (or
every task in the universal working foundation) and conditional required-reading
packages selected from observable work, material, language, platform, or task
stage. Read the entire foundation when it applies and every matching domain
Handbook and conditional package cumulatively. A valid Handbook may have no
foundation when no current Knowledge is common to the family. Give a direct
learning or explanation request about a package's subject its own matching
route, without forcing an unrelated artifact-work foundation. Centralize that
work-and-question equivalence in the Handbook Skill's reading protocol so
directory rows and conditional packages express each condition once as an
observable situation or subject boundary—without repeating action-verb lists
and `, or when learning or explaining ...` boilerplate—and present any splittable
multi-file `Foundation` as one unified list with per-unit topic cues rather than
duplicating the file list. Use complete
canonical files or complete context-sufficient sections as reading units. The
always-installed base plugin's `ask-kb` Plugin entrypoint and its required
[shared reading lifecycle](plugins/knowledge-base/references/foundation/independent-collaboration.md#keep-guidance-current)
own reuse, rereading, and reassessment of both available Skills (including
routed Workflow directories) and applicable Handbooks as work or context
changes. Keep that policy at its shared owner rather than copying it into each
subject Handbook (including in optional sibling plugins), and verify its
independent selection and application alongside them.

Resolve packaged links relative to the containing file (`SKILL.md` or a
packaged domain Handbook or reference file). Workflows and domain Handbooks
read canonical packaged Knowledge directly; a domain Handbook must not invoke,
depend on, or hide a required route through another domain Handbook (only a
multi-domain Handbook Skill's or Plugin entrypoint's Handbook directory routes
its packaged domain Handbooks). Treat packaged guidance as supplemental to
instructions, requirements, Skills, and domain decisions in the Agent's active
working directory.

Each plugin's `references/` directory (such as the base plugin's
[references/](plugins/knowledge-base/references/)) holds non-indexed supporting
material shared by that plugin's Skills, including references also read one-way
by repository-maintenance workflows. Keep a reference used by only one Skill
(including packaged domain Handbooks and a script-synced Workflow directory in
a Plugin entrypoint or multi-domain Handbook Skill) inside that Skill's own
`references/` directory. Select task-supporting references at the Skill step
that needs them; place universal cross-domain Agent working-charter rules (such
as collaboration, reading lifecycle, and maintained-artifact coherence) in the
base plugin's
[references/foundation/](plugins/knowledge-base/references/foundation/)
directory routed by `ask-kb`, rather than in `knowledge/` or duplicated in
optional sibling plugins. Sharing a reference across Skills does not turn it
into Knowledge. Broad domain foundations (such as
[knowledge/code-foundation/](plugins/knowledge-base/knowledge/code-foundation/)
under the software engineering domain Handbook) remain canonical `knowledge/`
leaves routed by their owning Handbook through independent co-selection or
cumulative directory selection rather than copied into narrow domain Handbooks
or chained via Knowledge-to-Knowledge links to guarantee loading.

### Foundation and conditional routing

Default domain Handbooks to independent single-leaf conditional packages composed
cumulatively. Write each trigger as one concise, durable semantic boundary
observable before a mistake occurs. Apply
[Design selection triggers](plugins/knowledge-base/references/agents/selection-triggers.md#choose-baseline-and-bundled-resources)
for the generalizable trigger and bundling principles.

Admit a Knowledge leaf to a domain `Foundation` only when it governs nearly
every routine edit in that domain, including localized fixes, and the
domain-wide baseline is the cleanest concise pre-mistake expression of its
coverage. Keep every `Foundation` splittable by topic for focused
questions; manage the cost of legitimate baselines through concise authoring.
Use multi-file conditional packages when the leaves share one indivisible
semantic scene or one leaf is genuinely incomplete or unsafe without another.
Give every addition or expansion of a domain `Foundation` or multi-file
conditional package heightened review: verify admission and evaluate the
incremental forced reading footprint on representative routine tasks.

## Agent document size limits

Every installed Skill entrypoint (`plugins/<plugin-name>/skills/<skill-name>/SKILL.md`)
must stay at or below `8,000` UTF-8 bytes, and every Knowledge leaf and Skill
reference (`plugins/<plugin-name>/knowledge/**/*.md`,
`plugins/<plugin-name>/references/**/*.md`, and non-entrypoint
`plugins/<plugin-name>/skills/**/*.md`) must stay at or below `20,480` UTF-8
bytes. `pnpm agent-doc-size:check` (included in `pnpm check`) enforces these
ceilings; see [Agent document size limits](../AGENTS.md#agent-document-size-limits)
for the repository-wide scope (including repository-maintenance workflows and
references).

When a document approaches or exceeds its ceiling, keep `SKILL.md` concise via
progressive disclosure into Skill-local references, and tighten or split
oversized Knowledge by independent reader responsibility rather than dropping
rules or edge cases. See
[Client document size limits for AI agents](plugins/knowledge-base/knowledge/agents/client-document-size-limits.md)
for the client read and truncation limits behind these thresholds.

## Development support

[lib/](lib/) contains source-only modules consumed through imports.
[tools/](tools/) contains executable development and release entrypoints. Tools
may import libraries, while libraries must not depend on tools. Repository
automation may import libraries or call tools. These source-only facilities may
inspect canonical plugin content, but files under `plugins/<plugin-name>/` must
not depend on them.

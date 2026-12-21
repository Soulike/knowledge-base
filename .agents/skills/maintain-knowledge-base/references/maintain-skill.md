# Maintain a Skill

1. Apply the dependency-boundary rule in
   [`AGENTS.md`](../../../../AGENTS.md#repository-architecture) before choosing
   a path:
   - Keep generalizable installed plugin Skills—Plugin entrypoints (including
     their universal working-foundation, Handbook-directory, and
     Workflow-directory responsibilities), Workflow Skills, and Handbook
     Skills—in the owning plugin's flat `skills/` directory under
     `knowledge-base/plugins/<plugin-name>/skills/` (the base package is
     [`knowledge-base/plugins/knowledge-base/skills/`](../../../../knowledge-base/plugins/knowledge-base/skills/)).
   - Keep only repository-coupled
     [repository-maintenance workflows](../../../../GLOSSARY.md#repository-maintenance-workflow)
     in [`.agents/skills/`](../..), delegating one-way to
     `knowledge-base/plugins/knowledge-base/`
     without restating, paraphrasing, splitting, or overriding product-owned
     rules.
2. Read
   [Agent Skill authoring](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md)
   and
   [Design selection triggers](../../../../knowledge-base/plugins/knowledge-base/references/agents/selection-triggers.md),
   and delegate all general Skill responsibility, task and reading-scene
   modeling, downstream-project independence, description and body authoring,
   bundle organization, composed-bundle review, and behavioral-proof rules to
   those authorities without restating them here.
3. Inspect the owning plugin's `knowledge/index.md` and `knowledge/` tree (such
   as the base plugin's
   [Knowledge Catalog](../../../../knowledge-base/plugins/knowledge-base/knowledge/index.md) and
   [Knowledge tree](../../../../knowledge-base/plugins/knowledge-base/knowledge/)) alongside existing Skills in the target scope.
   Return missing independently retrievable subject understanding to the parent
   workflow's Knowledge branch first, and return ordinary step-selected support
   and shared foundation references to its Skill-reference branch (keeping
   packaged domain Handbooks and script-synced Workflow directories in this
   Skill branch per
   [Classifying Knowledge and Skill material](../../../../knowledge-base/plugins/knowledge-base/references/agents/knowledge-and-skills.md#roles)).
   Confirm downstream-project independence for installed Skills per
   [`AGENTS.md`](../../../../AGENTS.md#repository-architecture), returning
   non-generalizable content to the parent as neither.
4. Apply the parent-selected operation to each complete affected responsibility
   unit and enforce repository layout and packaging rules:
   - For installed Skills under `knowledge-base/plugins/*/skills/`,
     follow
     [Skills and references](../../../../knowledge-base/AGENTS.md#skills-and-references):
     place each entrypoint in an immediate child directory with one `SKILL.md`
     and matching frontmatter `name` (`ask-kb` reserved exclusively for the
     base `knowledge-base` plugin's consolidated Plugin entrypoint, `workflow-`
     for Workflow Skills, and plugin-unique `handbook-` names for optional
     sibling plugins and single-domain Handbook Skills), without custom kind
     metadata, aliases, wrapper Skills, or a prefix-kind checker. In a
     consolidated Plugin entrypoint or multi-domain Handbook Skill, place
     packaged domain Handbooks at
     `skills/<entrypoint>/references/handbook-<domain>.md` without YAML
     frontmatter, keeping each domain's trigger solely in the **Handbook
     directory** of `SKILL.md`; in a consolidated Plugin entrypoint, store the
     script-synced **Workflow directory** at
     `skills/<entrypoint>/references/workflow-directory.md` and run
     `pnpm workflow-directory:sync` whenever sibling Workflow Skills change.
   - Keep `knowledge-base/plugins/*/skills/**` inside its package boundary and free
     of `.agents/`, source-checkout tooling (`knowledge-base/lib/`,
     `knowledge-base/tools/`), and static cross-plugin links into sibling
     plugins, applying only the explicit contribution-Skill manifest exception
     in [`AGENTS.md`](../../../../AGENTS.md#repository-architecture) when it
     governs the Skill under change.
   - For repository-maintenance workflows under `.agents/skills/`, use a
     task-appropriate verb-led directory and frontmatter `name`.
5. When adding, renaming, splitting, merging, moving, or removing a Skill under
   an authorized change, reconcile every affected repository consumer—invocation
   pointers, marketplace and manifest routes
   ([`.claude-plugin/marketplace.json`](../../../../.claude-plugin/marketplace.json),
   `plugin.json`), `.github/` prompts and verification workflows, and repository
   docs—then remove obsolete routes and wrappers.
6. Verify branch-specific plugin invariants when plugin Skills or routes
   change—Knowledge Catalog reachability and Skill-local reference hygiene
   (`pnpm knowledge:check`) alongside Workflow directory synchronization
   (`pnpm workflow-directory:check`), once any dependent Knowledge or
   Skill-reference updates in the same operation are in place—so every leaf in
   each plugin's `knowledge/index.md` (such as the base plugin's
   [knowledge/index.md](../../../../knowledge-base/plugins/knowledge-base/knowledge/index.md))
   remains reachable through that plugin's package-local graph, every eligible
   Markdown file under `skills/*/references/` is linked from its owning
   `SKILL.md`, no nested `SKILL.md` exists inside `skills/*/references/`, and
   every Plugin entrypoint's `references/workflow-directory.md` matches its
   sibling Workflow Skills' YAML frontmatter with zero drift
   ([Knowledge](../../../../knowledge-base/AGENTS.md#knowledge)).
7. Return to [maintain-knowledge-base](../SKILL.md) with the Skill
   responsibility kind, boundary, owner comparison, reconciled consumers, and
   any trigger or behavior probe inputs (for
   [Prove the behavior](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#prove-the-behavior)
   and
   [Prove Handbook and Workflow behavior](#prove-handbook-and-workflow-behavior))
   so the parent workflow owns the single final composed-bundle suitability
   review, global validation stage, risk-based probes, and PR or handoff
   summary after all dependent branches complete.

Complete this branch only when the Skill lives at the boundary required by its
dependencies, satisfies repository layout, package-isolation,
Catalog-reachability, and Workflow-directory synchronization contracts, has all
repository consumers reconciled, and hands off its summary to
[maintain-knowledge-base](../SKILL.md) for parent-owned final validation and
delivery.

## Choose the Skill responsibility

Classify proposed Knowledge-plugin material into its owning responsibility using
[Classifying Knowledge and Skill material](../../../../knowledge-base/plugins/knowledge-base/references/agents/knowledge-and-skills.md)
and
[Skills and references](../../../../knowledge-base/AGENTS.md#skills-and-references).
Do not package a reading route as a Workflow Skill or copy canonical Knowledge
into a Skill. When proposed material mixes responsibilities, stabilize its
Knowledge owners before finalizing Plugin entrypoint, Workflow, or Handbook
routes. Delegate generic Skill-responsibility and boundary craft one-way to
[Model the Skill and its boundaries](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#model-the-skill-and-its-boundaries).

## Model a Workflow Skill

Apply
[Skills and references](../../../../knowledge-base/AGENTS.md#skills-and-references)
for Workflow task ownership and direct canonical Knowledge reading when an
execution step cannot safely depend on native Handbook co-selection (without
copying canonical Knowledge into the Workflow). Delegate generic task modeling,
splitting across domains or completion directions, professional research,
ordered imperative instructions, observable postconditions, progressive
disclosure, and completion gates one-way to
[Agent Skill authoring](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md).

## Model a Plugin entrypoint

Apply the consolidated Plugin entrypoint contract in
[Skills and references](../../../../knowledge-base/AGENTS.md#skills-and-references)
and the
[plugin glossary](../../../../knowledge-base/GLOSSARY.md#language). A Plugin
entrypoint (such as the base plugin's `ask-kb`) combines a **Handbook
directory** (and, for the base plugin, its universal working foundation) with a
script-synced **Workflow directory**
(`skills/<entrypoint>/references/workflow-directory.md`) routing sibling
Workflow Skills—distinct from a Handbook Skill, which does not route Workflows,
and without owning any Workflow's task execution. Model its Handbook-directory
and packaged domain Handbook halves per
[Model a Handbook Skill](#model-a-handbook-skill) and
[Write a Handbook body](#write-a-handbook-body), derive its Workflow directory
solely from sibling Workflow frontmatter via `pnpm workflow-directory:sync`,
and preserve native-first Workflow activation with direct-read fallback.

Delegate generic guidance-Skill and selection-trigger craft one-way to
[Model the Skill and its boundaries](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#model-the-skill-and-its-boundaries)
and
[Design selection triggers](../../../../knowledge-base/plugins/knowledge-base/references/agents/selection-triggers.md).

## Model a Handbook Skill

Inventory canonical Knowledge responsibilities first, keeping Knowledge leaves
separate when subject ownership or maintenance lifecycle differs even when one
Handbook reads them together. Apply the complete Handbook reading-selection,
package, reading-unit, sparse-entry, and lifecycle-ownership contract in
[Skills and references](../../../../knowledge-base/AGENTS.md#skills-and-references),
using the always-installed base plugin's
[Keep guidance current](../../../../knowledge-base/plugins/knowledge-base/references/foundation/independent-collaboration.md#keep-guidance-current)
as the shared reading-lifecycle owner.

Delegate generic guidance-Skill modeling (including keeping reading-only Skills
free of task procedures or completion gates) and observable condition drafting
one-way to
[Agent Skill authoring](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#model-the-skill-and-its-boundaries)
and
[Design selection triggers](../../../../knowledge-base/plugins/knowledge-base/references/agents/selection-triggers.md).

## Assign Knowledge, references, and bundle ownership

Complete missing independently retrievable understanding as canonical Knowledge
and register it in the owning plugin's `knowledge/index.md` (such as the base
plugin's
[knowledge/index.md](../../../../knowledge-base/plugins/knowledge-base/knowledge/index.md))
before finalizing a dependent Plugin entrypoint, Workflow Skill, or Handbook
Skill. Enforce direct
package-local canonical routes, absence of Handbook-to-Handbook dependencies,
and supplemental status per
[Skills and references](../../../../knowledge-base/AGENTS.md#skills-and-references),
and delegate generic bundle portability, working-directory precedence,
registered-name references, and reference split-or-merge rules one-way to
[Organize the bundle and ownership](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#organize-the-bundle-and-ownership).

## Write a Handbook body

Follow the Handbook structure, two-level Handbook directory, reading-unit, and
lifecycle-ownership contract in
[Skills and references](../../../../knowledge-base/AGENTS.md#skills-and-references)
alongside [Model a Handbook Skill](#model-a-handbook-skill), and delegate
generic instruction and condition craft one-way to
[Write Skill instructions](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#write-skill-instructions)
and
[Write the condition](../../../../knowledge-base/plugins/knowledge-base/references/agents/selection-triggers.md#write-the-condition).
Apply these Knowledge-plugin Handbook body rules:

- Link directly to complete canonical Knowledge files or context-sufficient
  sections relative to the Handbook file (`SKILL.md` for a single-domain
  Handbook Skill, or `references/handbook-<domain>.md` for a packaged domain
  Handbook) within the same plugin, never through `knowledge/index.md` (such as
  the base plugin's
  [knowledge/index.md](../../../../knowledge-base/plugins/knowledge-base/knowledge/index.md))
  or another domain Handbook.
- In a consolidated Plugin entrypoint or multi-domain Handbook Skill, keep each
  packaged domain Handbook's semantic trigger solely in the **Handbook
  directory** of `SKILL.md`, keep shared reading-protocol and no-match
  behavioral rules—including that matching conditions apply across artifact work
  and direct questions—centralized once in `SKILL.md`, omit YAML frontmatter
  from `references/handbook-<domain>.md`, and keep each packaged domain Handbook
  purely declarative (its `Foundation` when present, `Conditional packages`, and
  only genuine domain-specific routing or bundling exceptions rather than
  repeated generic reading protocol). Delegate directory and package condition
  phrasing and unified splittable bundle presentation one-way to
  [Write the condition](../../../../knowledge-base/plugins/knowledge-base/references/agents/selection-triggers.md#write-the-condition).
- For a single-domain standalone Handbook Skill (`skills/handbook-<domain>/SKILL.md`),
  make every modeled reading and no-match path from
  [Skills and references](../../../../knowledge-base/AGENTS.md#skills-and-references)
  explicit once in its own `SKILL.md` header, delegating condition phrasing and
  unified splittable bundle presentation to
  [Write the condition](../../../../knowledge-base/plugins/knowledge-base/references/agents/selection-triggers.md#write-the-condition).
  Keep shared reading-lifecycle rules at
  [Keep guidance current](../../../../knowledge-base/plugins/knowledge-base/references/foundation/independent-collaboration.md#keep-guidance-current)
  in the always-installed base plugin.

## Handbook and Workflow selection triggers

Delegate generic coverage analysis, earliest-observable-point drafting,
cumulative condition craft, and blind request verification one-way to
[Design selection triggers](../../../../knowledge-base/plugins/knowledge-base/references/agents/selection-triggers.md)
([Establish coverage before drafting](../../../../knowledge-base/plugins/knowledge-base/references/agents/selection-triggers.md#establish-coverage-before-drafting),
[Write the condition](../../../../knowledge-base/plugins/knowledge-base/references/agents/selection-triggers.md#write-the-condition),
and
[Check selection from requests](../../../../knowledge-base/plugins/knowledge-base/references/agents/selection-triggers.md#check-selection-from-requests)),
delegate generic description craft (`Use when` / `Use before` and single-rule
applicability) one-way to
[Write the description](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#write-the-description),
and apply the Workflow and Handbook selection contract in
[Skills and references](../../../../knowledge-base/AGENTS.md#skills-and-references).
Apply these Knowledge-plugin taxonomy rules:

- **Coverage separation:** Keep a Plugin entrypoint or Handbook Skill's native
  description scoped to its owning scene independently of internal Handbook
  directory rows, Workflow directory entries, or package conditions (never
  enumerating individual domains, Workflows, or internal packages in a
  multi-domain entrypoint's description), and omit `workflow-`, `handbook-`,
  and `ask-kb` registered names from descriptions.
- **Directory and package condition hygiene:** Enforce
  [Write the condition](../../../../knowledge-base/plugins/knowledge-base/references/agents/selection-triggers.md#write-the-condition)
  on every Handbook directory row and every Handbook conditional package
  condition just as strictly as on top-level Handbook descriptions.
- **Package routing verification:** Apply
  [Check selection from requests](../../../../knowledge-base/plugins/knowledge-base/references/agents/selection-triggers.md#check-selection-from-requests)
  proportionately to affected Handbook routes (including two-level Handbook
  directory routing) required by
  [Skills and references](../../../../knowledge-base/AGENTS.md#skills-and-references),
  running blind routing probes when new or revised conditions create plausible
  overlap or trigger risk.

## Prove Handbook and Workflow behavior

Delegate generic composed-bundle review, risk-based probe triggers and
attribution, blind selection checks, fresh-context isolation, and pull-request
summary formatting one-way to
[Review the composed bundle](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#review-the-composed-bundle),
[Prove the behavior](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#prove-the-behavior),
[Prepare pull-request and handoff evidence](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#prepare-pull-request-and-handoff-evidence),
[Check selection from requests](../../../../knowledge-base/plugins/knowledge-base/references/agents/selection-triggers.md#check-selection-from-requests),
[Agent behavioral evaluation](../../../../knowledge-base/plugins/knowledge-base/references/agents/behavioral-evaluation.md),
and
[Verify reader understanding](../../../../knowledge-base/plugins/knowledge-base/references/agents/reader-understanding.md).
Apply these Knowledge-plugin deltas when tracing bundles or running warranted
probes:

- **Product routing and reading separation:** Keep Plugin-entrypoint
  Workflow-directory routing (native-first with direct-read fallback), Workflow
  native selection, Handbook native and Handbook-directory selection, Handbook
  conditional package choices
  ([Skills and references](../../../../knowledge-base/AGENTS.md#skills-and-references)),
  direct canonical Knowledge reading, and Knowledge application distinct across
  composed-bundle traces and any warranted probes. Trace later-stage
  reassessment and reuse at the shared reading-lifecycle owner
  ([Keep guidance current](../../../../knowledge-base/plugins/knowledge-base/references/foundation/independent-collaboration.md#keep-guidance-current))
  when it governs the scene.
- **Domain-connection probes vs shared lifecycle unit:** Keep generic
  reading-lifecycle checks at the authoritative shared owner. Focus subject
  probes on the Skill's own conditions, direct Knowledge routes, and domain
  connections—such as a newly applicable foundation after focused learning or an
  ongoing Workflow gaining a conditional Knowledge route—when those boundaries
  create real blind-spot risk.
- **Pull-request summary:** Include Plugin entrypoint, Workflow, or Handbook
  responsibility kind and boundary, owner comparison, and authoritative
  Knowledge and reference placement alongside the concise summary in
  [Prepare pull-request and handoff evidence](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#prepare-pull-request-and-handoff-evidence).

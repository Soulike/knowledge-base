# Maintain a Skill

## Branch flow

1. **Analysis:** Partition installed Skills
   (`knowledge-base/plugins/<plugin-name>/skills/`) from
   [repository-maintenance workflows](../../../../GLOSSARY.md#repository-maintenance-workflow)
   ([`.agents/skills/`](../..)) per
   [`AGENTS.md`](../../../../AGENTS.md#repository-architecture). For installed
   Skills, inspect the owning plugin's Catalog, `knowledge/`, and sibling
   Skills, confirm downstream-project independence and domain-model neutrality,
   and return missing Knowledge to the Knowledge branch first, step-selected or
   foundation references to the Skill-reference branch (keeping packaged domain
   Handbooks and Workflow directories here), and non-generalizable material to
   the parent.
2. **Execution and handoff:** Apply the matching role section, reconcile
   consumers (pointers, [marketplace](../../../../.claude-plugin/marketplace.json),
   manifests, verification workflows, prompts, docs), delete obsolete names,
   routes, and wrappers (no compatibility routes), and pass reference repairs
   to the Skill-reference branch. Check layout, package isolation
   ([`knowledge-base/AGENTS.md`](../../../../knowledge-base/AGENTS.md)), and
   ready [reachability](maintain-knowledge.md#knowledge-authoring-contract);
   return kind, boundary, owner comparison, reconciled consumers, deferred
   checks, and probe inputs to [maintain-knowledge-base](../SKILL.md).

## Choose the Skill responsibility

Classify material via
[Classifying Knowledge and Skill material](../../../../knowledge-base/plugins/knowledge-base/references/agents/knowledge-and-skills.md)
and
[Model the Skill and its boundaries](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#model-the-skill-and-its-boundaries);
stabilize Knowledge owners before finalizing routes.

**Layout and naming:** Place each installed entrypoint at
`skills/<name>/SKILL.md` matching directory name to frontmatter `name`. Reserve
`ask-kb` exclusively for the base `knowledge-base` plugin's consolidated Plugin
entrypoint; use `workflow-` for Workflow Skills and plugin-unique `handbook-`
names for optional sibling and single-domain Handbook Skills, omitting custom
kind metadata, aliases, wrapper Skills, and prefix-kind checkers. On rename,
replacement, or removal, update consumers and remove the obsolete name. Use
verb-led names for [`.agents/skills/`](../..) workflows.

## Model a Workflow Skill

Owns an independently invoked user task's decisions, actions, stopping
behavior, outputs, and completion criteria (description selects from requested
result). Keep Workflow Skills native and model-invocable so unattended
discovery, compaction retention, one-level-deep local references, and subagent
preloading stay intact. Read canonical Knowledge directly when a step cannot
safely rely on Handbook co-selection.

Product overlays (one-way delegation):

- **[Necessity](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#verify-necessity-against-frontier-model-defaults):**
  Independent user task closing an unprompted gap without duplicating a Skill,
  foundation reference, or Knowledge leaf.
- **[Single-layer ownership](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#maintain-single-layer-ownership):**
  Link universal foundation, canonical `knowledge/`, or shared `references/`
  via a brief local premise; keep full doctrine at the owner.
- **[Invocation footprint](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#evaluate-per-invocation-reading-footprint):**
  Sum `SKILL.md` plus unconditional local/shared references and direct
  Knowledge reads on a routine run; disclose situational branches conditionally
  and justify any floor increase.
- **[Coarse flow](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#keep-procedures-coarse-and-ceremony-free):**
  Coarse phases, observable postconditions, and crisp stopping/authorization
  gates; omit waterfalls, completion echoes, sprawling templates, and
  prose-only status taxonomies.

## Model a Plugin entrypoint

A consolidated **Plugin entrypoint** (base
[`skills/ask-kb/SKILL.md`](../../../../knowledge-base/plugins/knowledge-base/skills/ask-kb/SKILL.md),
or a plugin-unique entrypoint name—never `ask-kb`—in an optional multi-Skill
sibling plugin) combines a **Handbook directory** (plus base universal
foundation) with a script-synced **Workflow directory** at
`skills/<entrypoint>/references/workflow-directory.md`.

Keep `workflow-directory.md` outside `SKILL.md` for Codex's `8,000`-byte cap
([`AGENTS.md`](../../../../AGENTS.md#agent-document-size-limits)), derive it
solely from sibling `skills/workflow-*/SKILL.md` YAML frontmatter via
`pnpm workflow-directory:sync` (`pnpm workflow-directory:check` enforces zero
drift in `pnpm check`), and instruct native invocation with direct-read
fallback when omitted or truncated from the initial Skill list. Apply
[Model a Handbook Skill](#model-a-handbook-skill) for its Handbook directory
and packaged Handbooks.

## Model a Handbook Skill

Inventory canonical Knowledge owners first. A Handbook owns required reading
for the base universal working foundation or one user task family, technical
domain, or stable platform context.

- **Layout:** Single-domain standalone (`skills/handbook-<domain>/SKILL.md`)
  keeps a self-contained reading protocol and one-rule applicability description
  (no Knowledge/package lists). Two-level entrypoints
  (`skills/<entrypoint>/SKILL.md`: base `ask-kb`, or plugin-unique `handbook-`/
  entrypoint name in sibling plugins) pair one universal/multi-domain
  description (no domain/Workflow lists) and **Handbook directory** with
  frontmatter-free packaged domain Handbooks at
  `skills/<entrypoint>/references/handbook-<domain>.md` (Handbook directory
  solely owns domain triggers).
- **Centralized protocol and pure manifests:** In two-level entrypoints, keep
  all shared reading-protocol rules in `SKILL.md` (including non-exhaustive
  coverage, valid no-match, no rule inference without reading, and domain
  independence) and keep packaged domain Handbooks as pure declarative
  manifests (`Foundation` when present, `Conditional packages`, and genuine
  domain routing/bundling exceptions only).
- **Reuse and sparse domains:** Reuse an existing owning Handbook; add one only
  for a distinct task family, domain, or stable platform context (never a 1:1
  leaf wrapper). A distinct self-contained domain, framework, or platform may
  start sparsely with one curated leaf, explicitly non-exhaustive coverage, and
  a valid no-match path even alongside a co-selecting broader Handbook not
  owning that specialized scene.
- **Reading protocol, direct links, and shared lifecycle:** Define an optional
  `Foundation` (valid to omit) and cumulative conditional packages (observable
  work, material, language, platform, stage) over complete files or
  context-sufficient sections. Give focused learning/explanation requests
  direct routes without forcing unrelated artifact foundations; centralize
  work-and-question equivalence in `SKILL.md` so rows and packages state each
  condition once (no action-verb chains or `, or when learning or explaining ...`
  boilerplate), and list splittable multi-file `Foundation`s once with per-unit
  topic cues. Resolve links relative to the containing file; treat packaged
  guidance as supplemental to active-working-directory instructions,
  requirements, Skills, and decisions. Domain Handbooks read canonical
  Knowledge directly without invoking, depending on, or routing through another
  domain Handbook. Keep reuse, rereading, and reassessment of Skills (including
  Workflow directories) and Handbooks at `ask-kb` and
  [Keep guidance current](../../../../knowledge-base/plugins/knowledge-base/references/foundation/independent-collaboration.md#keep-guidance-current)—never
  copy into subject or optional-plugin Handbooks, and verify independent
  co-selection.

## Foundation and conditional routing

Default domain Handbooks to independent single-leaf conditional packages
composed cumulatively, each as one concise pre-mistake semantic boundary
([Choose baseline and bundled resources](../../../../knowledge-base/plugins/knowledge-base/references/agents/selection-triggers.md#choose-baseline-and-bundled-resources)).

Admit a leaf to a domain `Foundation` only when it governs nearly every routine
edit in that domain (including localized fixes) and the baseline is the
cleanest concise pre-mistake expression of its coverage; keep every
`Foundation` topic-splittable for focused questions and control cost via
concise authoring. Use multi-file packages only when leaves share one
indivisible scene or one is genuinely incomplete or unsafe without another.
Apply heightened review to every `Foundation` or multi-file addition/expansion:
verify admission and evaluate incremental routine forced reading
([Evaluate per-invocation reading footprint](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#evaluate-per-invocation-reading-footprint)).

## Assign Knowledge, references, and bundle ownership

Register missing Knowledge in the owning plugin's `knowledge/index.md` before
finalizing dependent Skills. Delegate general bundling to
[Organize the bundle and ownership](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#organize-the-bundle-and-ownership)
and apply
[Placement and package boundaries](maintain-skill-reference.md#placement-and-package-boundaries).

## Handbook and Workflow selection triggers

Delegate coverage, wording, and blind selection checks to
[Design selection triggers](../../../../knowledge-base/plugins/knowledge-base/references/agents/selection-triggers.md).
Product boundaries: omit registered plugin Skill names from Plugin entrypoint
and Handbook descriptions, keep packaged domain triggers solely in the
**Handbook directory**, and enforce
[Foundation and conditional routing](#foundation-and-conditional-routing).

## Prove Handbook and Workflow behavior

Delegate composed-bundle review, risk-based probes, blind selection, isolation,
attribution, and PR summaries one-way to
[Review the composed bundle](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#review-the-composed-bundle),
[Prove the behavior](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#prove-the-behavior),
[Prepare pull-request and handoff evidence](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#prepare-pull-request-and-handoff-evidence),
and
[Verify reader understanding](../../../../knowledge-base/plugins/knowledge-base/references/agents/reader-understanding.md).
Product deltas:

- **Routing vs. reading separation:** Track native selection, directory
  routing, Handbook package picks, direct Knowledge reading, and application
  separately; trace later-stage reuse/reassessment at
  [Keep guidance current](../../../../knowledge-base/plugins/knowledge-base/references/foundation/independent-collaboration.md#keep-guidance-current).
- **Domain-connection vs. shared-lifecycle probes:** Keep generic lifecycle
  checks at the shared owner; target subject probes at Skill conditions, direct
  Knowledge routes, and domain connections (e.g., newly applicable foundation
  after focused learning, or an active Workflow gaining a conditional Knowledge
  route).
- **Pull-request summary:** Include Plugin entrypoint, Workflow, or Handbook
  kind/boundary, owner comparison, and Knowledge/reference placement.

# Classifying Knowledge and Skill material

## Scope

Dedicated product-interface contract for `knowledge-base`'s internal taxonomy
(Knowledge, Workflow Skills, Plugin entrypoints and Handbook Skills, Skill
references, mixed, or neither). Restrict use to repository maintenance and
installed workflows whose explicit user-facing task is interacting with
`knowledge-base`; keep general-purpose Skill craft independent of this
taxonomy.

## When to update

Update when a classification case or capability shift exposes role-boundary
ambiguity across Knowledge, Skills, routing, references, or mixed material.

## Roles

### Knowledge

Subject understanding with a concrete reading need arising from user work,
subject, or material before any Workflow Skill decides, surviving removal of
all Workflows and Handbooks. Runtime bundling co-selects leaves without merging
ownership or lifecycles.

### Workflow Skill

Independently invoked user task owning execution decisions, actions, tool use,
stopping behavior, outputs, and completion criteria.

### Handbook Skill and Plugin entrypoint

- **Handbook:** Curated reading-route doc for a universal working foundation,
  task family, domain, or stable platform context. Owns mandatory selection of
  canonical Knowledge (or shared foundation references) via optional foundation
  plus cumulative conditional packages, without owning task execution or
  subject explanation; lifecycle follows the reading scene and routes.
- **Handbook Skill:** Installed Skill exposing one Handbook directly or a
  **Handbook directory** (routing observable work, material, language,
  platform, or stage to Skill-local packaged domain Handbooks) without routing
  Workflows.
- **Plugin entrypoint:** Consolidated entrypoint (e.g., `ask-kb`) combining a
  **Handbook directory** (and base universal working foundation) with a
  script-synced **Workflow directory** routing installed native Workflows
  (native invocation preferred, direct read fallback). Handbook directory owns
  packaged domain triggers; packaged Handbooks own direct canonical Knowledge
  routes; Workflow frontmatter owns Workflow triggers mirrored zero-drift by
  the Workflow directory.

### Skill reference

Step-selected supporting material loaded after Skill entry, or universal
cross-domain Agent working-charter rules routed by the universal working
foundation. Sharing across Skills creates no Knowledge responsibility;
lifecycle follows the selecting step or working charter. Packaged domain
Handbooks and script-synced Workflow directories in local `references/` keep
their Handbook and Workflow-routing roles.

## Boundary

Classify by subject, execution, and routing responsibility—never Markdown form.
Run four tests per distinct part:

1. **Reading origin:** Needed from user work, subject, or material before
   entering a Workflow?
2. **Workflow removal:** Concrete retrieval need survives removing every
   Workflow?
3. **Owned behavior:** Explains a subject, executes a task, selects a reading
   scene, routes installed Workflows, or supports a step / universal working
   charter?
4. **Lifecycle:** Goes stale with the subject, task procedure, reading
   scene/routing, or selecting step / working charter?

Knowledge passes 1–2 with subject explanation and subject lifecycle; Workflows
own execution; Handbooks own reading scenes/routes; Plugin entrypoints add
script-synced Workflow routing; Skill references serve a step or universal
working charter. Keep subject understanding in Knowledge (never a foundation
reference). `Read when ...` framing creates no Knowledge role; link grouping
creates no Handbook role.

## Classifying material

1. Start from user work, decisions, and required understanding; split distinct
   responsibilities before assigning roles.
2. Map consumers, retrieval/invocation origin, owned behavior, and lifecycle
   through the four tests:
   - **Knowledge:** one authoritative owner per independent subject.
   - **Workflow Skill:** task execution and completion.
   - **Handbook:** compare existing Handbooks first; add only for a distinct
     scene (never a narrow 1:1 leaf wrapper; a distinct domain/platform may
     start sparsely with one curated leaf alongside a co-selecting broader
     Handbook).
   - **[Plugin-entrypoint routing](#handbook-skill-and-plugin-entrypoint):**
     installed Workflow selection.
   - **Skill reference:** step support or universal working charter; link
     canonical Knowledge directly without copying.
3. Split mixed material into its authoritative parts before picking artifacts;
   keep non-matching material in its actual owning artifact type.

## Examples

| Knowledge                                 | Handbook Skill                           | Workflow / Skill reference           |
| ----------------------------------------- | ---------------------------------------- | ------------------------------------ |
| Test effectiveness & execution (separate) | Testing reading (baseline + perf cost)   | Test review workflow + step criteria |
| Chromium iOS architecture                 | Chromium entry + conditional iOS package | Chromium UI change workflow          |
| Filesystem identity semantics             | Filesystem entry + conditional Node.js   | Migration workflow + checklist       |

# Classifying Knowledge and Skill material

## Scope

This reference is `knowledge-base`'s dedicated product-interface contract for
classifying material under its internal taxonomy—authoritative Knowledge,
Workflow Skills, Plugin entrypoints and Handbook Skills, and Skill
references—into one of those responsibilities, mixed, or neither. Use it only
in repository maintenance and installed workflows whose explicit user-facing
task is interacting with `knowledge-base` (such as proposing contributions),
rather than treating this product taxonomy as general-purpose Skill craft.

## When to update

Update this reference when Agent capabilities or a real classification case
exposes an ambiguity in subject ownership, execution ownership, reading or
Workflow routing, supporting references, or mixed and neither material.

## Roles

### Knowledge

Knowledge preserves understanding about a subject with a concrete reading need
arising from the user's work, subject, or current material. The need exists
before a Workflow Skill makes the decisions that the understanding informs and
remains if every consuming Workflow and Handbook is removed. A route may bundle
several Knowledge documents at reading time without merging their authoritative
responsibilities or maintenance lifecycles.

### Workflow Skill

A Workflow Skill owns an independently invoked user task. It controls the
execution decisions, actions, tool use, failure and stopping behavior, outputs,
and completion criteria that produce the user's result.

### Handbook Skill and Plugin entrypoint

A **Handbook** is a curated reading-route document for a universal working
foundation, user task family, technical domain, or stable platform context. It
owns when canonical Knowledge—or, for a universal working foundation, shared
foundation references—must be read, including a common foundation and
cumulative conditional packages, without owning the user's task procedure or
completion. Its lifecycle follows the reading scene and routes rather than the
subjects explained by the Knowledge.

A **Handbook Skill** is an installed Agent Skill entrypoint that either exposes
a single Handbook directly or exposes a **Handbook directory**—a runtime
routing table mapping observable work, material, language, platform, or task
stage to multiple Skill-local packaged domain Handbooks—without routing
Workflow Skills.

A **Plugin entrypoint** (such as the base `knowledge-base` plugin's `ask-kb`)
combines a **Handbook directory** (and, for the base plugin, its universal
working foundation) with a script-synced **Workflow directory** routing that
plugin's installed native Workflow Skills (native invocation preferred, direct
reading as fallback). In both a two-level Handbook Skill and a Plugin
entrypoint, the Handbook directory owns each packaged domain Handbook's
semantic selection trigger while each packaged domain Handbook owns direct
canonical Knowledge routes for its domain; in a Plugin entrypoint, each sibling
Workflow Skill's frontmatter owns its semantic selection trigger and the
script-synced Workflow directory mirrors it with zero drift.

### Skill reference

A Skill reference supplies facts, criteria, examples, or decision support to a
particular Skill step, or supplies universal cross-domain Agent working-charter
rules routed as a shared foundation reference by the universal working
foundation. The invoking Skill selects it after entry. It may be shared by
several Skills without acquiring an independent subject-Knowledge reading
responsibility, and its lifecycle follows that selecting or working-charter
behavior. Packaged domain Handbooks in a Plugin entrypoint's or multi-domain
Handbook Skill's local references directory retain their Handbook
responsibility. A script-synced Workflow directory in a Plugin entrypoint's
local references directory retains its Workflow-routing responsibility.

## Boundary

Classify content by subject, execution, and routing responsibility rather than
Markdown form or expository style. Algorithms, criteria, and principles can be
Knowledge when user work independently gives an Agent reason to retrieve them.
The same forms are Skill references when their only route is a Skill step or
universal working-charter routing rather than subject understanding. A list of
Knowledge links becomes a Handbook only when it owns a coherent reading scene
and executable selection obligations; topic similarity alone does not create
that responsibility.

Apply four tests to each distinct part:

1. **Reading origin:** Does the user's work, subject, or current material expose
   a need for the understanding without first entering a Workflow Skill?
2. **Workflow removal:** If every Workflow Skill disappeared, would a concrete
   reason to retrieve the understanding remain?
3. **Owned behavior:** Does the part explain a subject, execute a user task,
   select required reading for a coherent scene, route to installed Workflow
   Skills, or support a selected step or a universal Agent working charter?
4. **Lifecycle:** Does the part become stale when the subject changes, the user
   task procedure changes, the reading scene or routing changes, or a
   selecting step or the universal working charter changes?

Knowledge passes the first two tests, owns subject explanation in the third,
and follows the subject lifecycle in the fourth. A Workflow owns task execution.
A Handbook owns the reading scene and route (exposed directly as a Handbook
Skill or routed through a Plugin entrypoint's or multi-domain Handbook Skill's
Handbook directory); a Plugin entrypoint additionally routes its plugin's
installed Workflow Skills through a script-synced Workflow directory without
owning those tasks' execution. A Skill reference either lacks an independent reading origin and follows a
selecting step, or supplies universal cross-domain Agent working-charter rules
routed by the universal working foundation rather than subject understanding.
Keep subject understanding in Knowledge rather than placing domain guidance in
a foundation reference. Rewriting a Workflow step as `Read when ...` does not
make the material Knowledge, and combining several Knowledge links does not
make their subjects one Handbook responsibility.

## Classifying material

1. Start from the user's work, the decisions the user or Agent must make, and
   the understanding required before those decisions. Separate parts with
   distinct responsibilities instead of assigning one category to the whole
   source.
2. For each part, identify its consumers, reading or invocation origin, owned
   behavior, and maintenance lifecycle, then apply the four boundary tests.
3. Classify independently retrievable subject understanding as Knowledge and
   preserve one authoritative Knowledge owner for each responsibility.
4. Classify task decisions, actions, failure behavior, outputs, and completion
   as a Workflow Skill.
5. Classify selection and mandatory reading obligations as a Handbook (exposed
   directly as a Handbook Skill or packaged under a Plugin entrypoint's or
   multi-domain Handbook Skill's Handbook directory) only when a universal
   working foundation, user task family, technical domain, or stable platform
   context forms a coherent reading scene. First compare existing Handbooks; add
   another only for a distinct, independently useful scene—never as a narrow
   wrapper for one leaf's specific practice or condition. A distinct,
   self-contained domain or platform may begin sparsely with a single curated
   Knowledge leaf even when a broader language or general engineering Handbook
   also co-selects on that work.
6. Classify selection of installed Workflow Skills as
   [Plugin-entrypoint routing](#handbook-skill-and-plugin-entrypoint).
7. Classify step-selected supporting material and universal Agent
   working-charter rules routed by the universal working foundation as in-file
   or disclosed Skill references. Keep canonical Knowledge direct rather than
   copying it into a Workflow, Handbook, or reference.
8. Treat material containing several responsibilities as mixed and separate the
   authoritative subject explanation, task execution, reading or Workflow
   routing, and step-local support before choosing artifacts.
9. Keep material matching none of these responsibilities in the artifact type
   that actually owns it rather than forcing it into Knowledge or a Skill.

## Examples

| Knowledge                                                                                     | Handbook Skill                                                                                                  | Workflow Skill or Skill reference                                                     |
| --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Test effectiveness and trustworthy execution, maintained as separate subject responsibilities | Automated-testing reading that requires both for ordinary test work and adds cost guidance for performance work | A workflow that writes or reviews tests and the criteria selected by one of its steps |
| Chromium iOS architecture                                                                     | A Chromium platform entry with a conditional iOS interface package                                              | A procedure that implements and validates a Chromium UI change                        |
| Filesystem identity semantics                                                                 | A filesystem entry that bundles general pathname understanding and adds Node.js material when applicable        | A migration procedure and its step-specific compatibility checklist                   |

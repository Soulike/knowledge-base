# Maintain a Skill

1. Use the
   [repository architecture](../../../../AGENTS.md#repository-architecture)
   to choose between an installed Skill and a
   [repository-maintenance workflow](../../../../GLOSSARY.md#repository-maintenance-workflow).
2. For general Skill craft, follow
   [Agent Skill authoring](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md)
   and, for descriptions and internal routing conditions,
   [Design selection triggers](../../../../knowledge-base/plugins/knowledge-base/references/agents/selection-triggers.md).
3. For installed Skills, inspect the owning plugin's Catalog and Knowledge tree
   (such as the base plugin's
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
4. Apply the parent-selected operation to each affected responsibility:
   - For installed Skills, follow
     [Skills and references](../../../../knowledge-base/AGENTS.md#skills-and-references)
     for the role under change and step 1 for its package boundary. For Plugin
     entrypoint changes, apply [Model a Plugin entrypoint](#model-a-plugin-entrypoint).
     For standalone or packaged Handbook changes, apply
     [Model a Handbook Skill](#model-a-handbook-skill). For description or
     selection changes, apply
     [Handbook and Workflow selection triggers](#handbook-and-workflow-selection-triggers).
   - For repository-maintenance workflows under [`.agents/skills/`](../..),
     use a task-appropriate verb-led directory and frontmatter `name`.
5. Reconcile affected repository consumers: invocation pointers,
   [marketplace](../../../../.claude-plugin/marketplace.json) and plugin manifest
   routes, verification workflows, prompts, and docs. Remove obsolete routes
   and wrappers. Pass reference-owned repairs to the Skill-reference branch.
6. Check the affected Skill's layout and package isolation under steps 1 and 4.
   Trace changed selection and reference routes whose repairs are complete against the
   [installed reachability contract](../../../../knowledge-base/AGENTS.md#knowledge).
7. Return to [maintain-knowledge-base](../SKILL.md) with the Skill
   responsibility kind, boundary, owner comparison, reconciled consumers,
   any route or reference checks that need later repairs (and their
   prerequisites), and any trigger or behavior probe inputs. The parent owns
   final validation, probes, and delivery.

Complete this branch when its edits, consumer repairs, and checks with
available prerequisites are done, and the parent has the remaining handoffs.

## Choose the Skill responsibility

Classify proposed Knowledge-plugin material into its owning responsibility using
[Classifying Knowledge and Skill material](../../../../knowledge-base/plugins/knowledge-base/references/agents/knowledge-and-skills.md)
and
[Skills and references](../../../../knowledge-base/AGENTS.md#skills-and-references).
When proposed material mixes responsibilities, stabilize its Knowledge owners
before finalizing its installed routes. Delegate generic Skill-responsibility
and boundary craft one-way to
[Model the Skill and its boundaries](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#model-the-skill-and-its-boundaries).

## Model a Plugin entrypoint

Apply the Plugin entrypoint's directory and activation contracts in
[Skills and references](../../../../knowledge-base/AGENTS.md#skills-and-references).
For changes to its Handbook directory or packaged Handbooks, also apply
[Model a Handbook Skill](#model-a-handbook-skill).

## Model a Handbook Skill

Inventory canonical Knowledge owners before choosing the Handbook routes. Use
[Skills and references](../../../../knowledge-base/AGENTS.md#skills-and-references)
for the applicable standalone or packaged Handbook's reading protocol,
placement, and direct canonical links. For changes to Handbook applicability
or package conditions, apply
[Handbook and Workflow selection triggers](#handbook-and-workflow-selection-triggers).

## Assign Knowledge, references, and bundle ownership

Complete missing independently retrievable understanding as canonical Knowledge
and register it in the owning plugin's `knowledge/index.md` (such as the base
plugin's
[knowledge/index.md](../../../../knowledge-base/plugins/knowledge-base/knowledge/index.md))
before finalizing a dependent Plugin entrypoint, Workflow Skill, or Handbook
Skill. Apply the package-local reading contract in
[Skills and references](../../../../knowledge-base/AGENTS.md#skills-and-references)
and delegate general bundle decisions to
[Organize the bundle and ownership](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#organize-the-bundle-and-ownership).

## Handbook and Workflow selection triggers

For installed Skill descriptions and Handbook directory or package conditions,
follow
[Design selection triggers](../../../../knowledge-base/plugins/knowledge-base/references/agents/selection-triggers.md)
and the applicable role in
[Skills and references](../../../../knowledge-base/AGENTS.md#skills-and-references).
Keep registered Knowledge-plugin Skill names out of Plugin entrypoint and
Handbook Skill descriptions. Apply
[Foundation and conditional routing](../../../../knowledge-base/AGENTS.md#foundation-and-conditional-routing)
when modeling or reviewing domain Foundations and multi-file conditional
packages; evaluate admission and representative routine-task forced reading for
every addition or expansion.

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

- **Product routing and reading separation:** Trace only the affected routes
  from [Skills and references](../../../../knowledge-base/AGENTS.md#skills-and-references).
  Keep native selection, directory routing, Handbook package choices, direct
  Knowledge reading, and Knowledge application distinct where they occur.
  Trace later-stage reassessment and reuse at the shared reading-lifecycle owner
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

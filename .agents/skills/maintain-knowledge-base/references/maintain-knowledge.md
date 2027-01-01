# Maintain Knowledge

All content paths in this workflow are relative to the owning plugin under
`knowledge-base/plugins/<plugin-name>/` (such as the base
[knowledge-base plugin](../../../../knowledge-base/plugins/knowledge-base/)),
except commands explicitly run from the repository root.

1. Read the owning plugin's `knowledge/index.md` (such as the base plugin's
   [`knowledge/index.md`](../../../../knowledge-base/plugins/knowledge-base/knowledge/index.md)),
   [Design selection triggers](../../../../knowledge-base/plugins/knowledge-base/references/agents/selection-triggers.md),
   and the installed Plugin entrypoints, Workflow Skills, and Handbook Skills
   (including any packaged domain Handbooks under
   `skills/<entrypoint>/references/`) in
   [`knowledge-base/plugins/knowledge-base/skills/`](../../../../knowledge-base/plugins/knowledge-base/skills/)
   (or the owning plugin's `skills/`) that can route the affected user work. When assessing or maintaining Knowledge
   about user interfaces, also read [Maintain UI Knowledge](ui-knowledge.md).
   Search the `knowledge/` tree across plugins and compare affected responsibilities
   with existing document Scopes, actual Handbook and Workflow reading routes
   and consumers, and reading scenes without treating those bundles as
   Knowledge ownership.
2. Work only from the Knowledge parts identified during classification; return
   remaining material to the parent workflow.
3. Reapply the boundary tests in
   [Classifying Knowledge and Skill material](../../../../knowledge-base/plugins/knowledge-base/references/agents/knowledge-and-skills.md)
   and the downstream-project-independence gate in
   [`AGENTS.md`](../../../../AGENTS.md#repository-architecture) before editing
   `knowledge/`. Return material that belongs in a Plugin entrypoint, Workflow,
   Handbook, or Skill reference, or whose meaning depends on a source project,
   to the parent workflow.
4. Apply
   [Assess contribution scope](../../../../knowledge-base/plugins/knowledge-base/references/agents/contribution-scope-assessment.md)
   and complete the
   [ownership and retrieval assessment](#ownership-and-generalization) and the
   [frontier-model default admission gate](../../../../knowledge-base/AGENTS.md#frontier-model-default-admission-gate)
   for every proposed or existing leaf before selecting a destination or
   operation. When a contribution, maintenance proposal, or review finding
   would change an existing leaf from `evergreen` to `time-sensitive`
   (including correcting an existing label), complete
   [Review an evergreen-to-time-sensitive transition](review-knowledge-type-transition.md)
   within that assessment. Return evidence and proposed disposition to the
   parent for assessment-only work; resume below only when edits are
   authorized.
5. Apply the parent-selected disposition to each affected responsibility unit in
   `knowledge/`, delegating information-density calibration, selective
   on-demand external linking, authoring-provenance separation, in-place
   revision coherence, and reader-facing clarity one-way to
   [Calibrate information density](../../../../knowledge-base/plugins/knowledge-base/knowledge/documentation/maintained-document-quality.md#calibrate-information-density),
   [Establish authority and evidence](../../../../knowledge-base/plugins/knowledge-base/knowledge/documentation/maintained-document-quality.md#establish-authority-and-evidence),
   and
   [Keep revisions coherent](../../../../knowledge-base/plugins/knowledge-base/knowledge/documentation/maintained-document-quality.md#keep-revisions-coherent),
   and applying
   [plugin Knowledge authoring rules](../../../../knowledge-base/AGENTS.md#knowledge)
   and the
   [frontier-model default admission gate](../../../../knowledge-base/AGENTS.md#frontier-model-default-admission-gate)
   for Tier 2 reminder form, Tier 3 empirical/protocol precision, and
   non-procedural Knowledge boundaries.
6. Give every Markdown document under `knowledge/`, including
   `knowledge/index.md`,
   the preface defined in [Knowledge document preface](#knowledge-document-preface).
7. Keep the plugin's `knowledge/index.md`
   as its complete maintenance inventory in domain subdirectories without
   nested catalogs or leaf-level `Related Knowledge` / `See also` appendices
   ([Knowledge](../../../../knowledge-base/AGENTS.md#knowledge)). Before adding
   or retaining an inline link between Knowledge leaves, pass the
   [inline-dependency test](#admit-inline-knowledge-dependencies).
8. Apply [Catalog fields](#catalog-fields) and
   [Handbook routes](#handbook-routes). Evaluate Skill descriptions and package
   selections against natural requests using
   [Design selection triggers](../../../../knowledge-base/plugins/knowledge-base/references/agents/selection-triggers.md#check-selection-from-requests)
   and
   [Handbook and Workflow selection triggers](maintain-skill.md#handbook-and-workflow-selection-triggers).
   Repair affected Catalog links, inline dependencies, and routes that do not
   need another branch. Pass repairs that do, such as a justified new Handbook,
   to the owning branch.
9. Check that the owning plugin's Catalog lists each remaining leaf once with
   a valid Knowledge Type, removed leaves and their Catalog entries are gone,
   and affected inline links pass
   [Admit inline Knowledge dependencies](#admit-inline-knowledge-dependencies).
10. If a later branch still needs to create or repair a route (such as a new
    leaf's first Handbook route), hand back the deferred checks and the
    required repair to [maintain-knowledge-base](../SKILL.md) for step 11.
    For routes that are ready, check installed reachability through
    complete-file or context-sufficient-section routes, relative-link
    resolution, and removal of obsolete routes under the
    [Knowledge contract](../../../../knowledge-base/AGENTS.md#knowledge).
    Return the branch results to the parent.

## Admit inline Knowledge dependencies

An inline link between Knowledge leaves records that a source claim depends on
the target's canonical responsibility; it does not make the target prerequisite
reading or replace a Handbook's direct route. The source supplies a brief local
premise for its independent responsibility. Apply this deletion test before
adding or retaining a link:

First fix the comparison boundary for both leaves. For an existing leaf, use
its trusted pre-edit Scope, responsibility, installed reading routes, and
consumers. For a new leaf, use the responsibility, reading need, consumers, and
maintenance lifecycle established by classification before its content or
links are drafted; its proposed Scope must express rather than widen that
boundary.

1. Remove the link and its asserted dependency while preserving the source's
   local explanation. Name the exact claim whose correctness, authority, or
   application would change. If no source claim depends on the target, omit the
   link.
2. Confirm that the target's comparison boundary owns the premise, decision,
   or mapping on which that source claim relies. State the relied-upon
   conclusion as a brief local premise with an inline link where the claim is
   applied, including the condition that determines the specialized choice.
   Keep the premise in the source leaf when a Handbook co-selects the target;
   the target owns its full rule, rationale, taxonomy, decision gate, and
   examples.
3. Confirm that the dependency belongs to the source's comparison boundary. A
   sentence or branch whose only contribution is related reading, an optional
   technique, or an independently retrievable language-, platform-, product-,
   or implementation-specific specialization fails this check and should rely
   on the target's independent Handbook or Workflow route.

Keep the link only when all three checks establish a dependency within the
source responsibility. Related reading, optional techniques, and independently
retrievable specializations remain separate Knowledge routes.

## Ownership and generalization

Use the supported claim scopes, applicability conditions, and reader needs
established by
[Assess contribution scope](../../../../knowledge-base/plugins/knowledge-base/references/agents/contribution-scope-assessment.md)
to determine canonical Knowledge ownership in `knowledge/` separately from
installed Handbook and Workflow reading routes:

1. State the concrete reader tasks, subject-specific decisions, and explanatory
   model the material must support, together with the context available before
   reading it, and locate candidate owners in `knowledge/`. Compare each
   candidate's existing question with the question the proposed material must
   answer, framed around the choice the reader must make and its conditions.
2. Read each candidate's pre-edit content alongside its `Scope`, `When to update`
   trigger, and installed Handbook/Workflow routes and consumers. Confirm they
   express one coherent subject responsibility, then map each required reader
   decision or explanation to its pre-edit location: already satisfied, needs a
   correction or clarification within the same responsibility, or introduces an
   independently needed responsibility (for example, assessing access control as
   a backend-selection cost vs explaining how to grant, expire, and revoke
   permissions after a backend is chosen). Do not infer ownership from shared
   vocabulary, broad `Scope` labels, or shared Handbook/Workflow bundles.
3. Form natural requests and evaluate Skill descriptions and Handbook package
   coverage. Run blind selection probes when placement, new responsibilities,
   or revised route boundaries create selection risk per
   [Check selection from requests](../../../../knowledge-base/plugins/knowledge-base/references/agents/selection-triggers.md#check-selection-from-requests)
   and
   [Handbook and Workflow selection triggers](maintain-skill.md#handbook-and-workflow-selection-triggers).
   Distinguish a route defect (retain the Knowledge owner and fix the route)
   from a distinct subject responsibility (separate Knowledge owner when
   independent reading and maintenance needs justify it).

Keep a reviewable ownership and retrieval account in the work record: reader
questions, candidate coverage and gaps with pre-edit source locations, rationale
for retaining or separating responsibilities, expected Workflow, Handbook, and
package selections (plus observed probe results when selection risk warranted a
blind check), and resulting ownership and route dispositions. Unexamined
required decisions—or missing blind-selection observations when placement or
route boundaries are genuinely ambiguous—leave fit unresolved (supporting at
most an explicitly provisional proposal, not a settled owner or no-route-change
conclusion). Keep this account complete in your internal assessment; for
assessment-only replies, surface only decision-relevant conclusions, exceptions,
and unresolved fit per [Assessment report](assess-and-design.md#assessment-report),
expanding the full candidate comparison when placement or routing is non-obvious
or the maintainer asks.

Use trusted pre-edit `Scope`, reading routes, and body as the comparison
baseline (reassessing per
[Maintained document quality](../../../../knowledge-base/plugins/knowledge-base/knowledge/documentation/maintained-document-quality.md#keep-revisions-coherent)
when requirements change):

- Split a general principle from a domain-, product-, or platform-specific
  mapping only when each has a distinct canonical responsibility, an
  independently useful reading need, an independent `When to update` trigger,
  and enough substance to stand alone. When the specialized leaf relies on the
  general owner, give it a brief local premise and inline link; the general
  owner holds the principle.
- Merge Knowledge documents when their pre-edit `Scope`s and reading needs
  express the same responsibility and keeping both preserves competing
  authority; preserve separate documents when responsibilities, reading needs, or
  maintenance lifecycles remain distinct even when co-selected by one Handbook.

## Knowledge document preface

Begin every `knowledge/**/*.md` file with this structure:

```markdown
# Descriptive title

## Scope

One cohesive prose paragraph.

## When to update

One cohesive prose paragraph.
```

**Scope.** Define the document's ownership boundary, purpose, and intended
level of detail through a positive statement of the responsibility it owns.
Add only the smallest qualification needed to resolve a real ownership
ambiguity that the positive boundary cannot resolve. Write one cohesive
paragraph; do not inventory neighboring documents, headings, topics, or
table-of-contents entries.

**When to update.** Name observable changes that would make the document stale
or incomplete, such as changes to its source material, supported behavior,
policy, or coverage boundary. These are maintenance triggers, distinct from the
tasks and decisions that cause an Agent to read the document. Write one
cohesive paragraph; avoid vague phrases such as “update as needed” and avoid
lists of editing steps.

## Catalog fields

The Catalog owns file identity and Knowledge Type as maintenance metadata. It
does not own runtime selection or reading conditions.

**File Path.** Use the plugin-root-relative path as the link text and a
relative Markdown link from the plugin's `knowledge/index.md` (such as
[`knowledge/index.md`](../../../../knowledge-base/plugins/knowledge-base/knowledge/index.md)) as its target. Point
directly to a leaf Knowledge document, list it exactly once, and confirm that
the target exists.

**Knowledge Type.** Classify each leaf document as `time-sensitive` or
`evergreen` according to the correctness of its substantive claims within its
declared Scope:

- **Time-sensitive Knowledge** depends on external state that is expected to
  evolve, so changes outside the document can make its substantive claims
  incorrect. External state includes implementations, rules, policies,
  standards, data, capabilities, environments, and professional consensus.
- **Evergreen Knowledge** remains correct across ordinary changes to external
  state within its declared Scope. It may still require revision when its
  underlying principles, mechanisms, evidence, or Scope change.

Ask: while the declared Scope stays fixed, could ordinary evolution of the
external state make the document's substantive claims incorrect even
if the document itself does not change? Classify `time-sensitive` when the
answer is yes and `evergreen` when the answer is no. Classify the claims the
document makes, not the subject it discusses: a method for finding a current
version can be evergreen even though version availability changes frequently.

For a source index, treat each question-to-source mapping, including its link,
as a substantive claim. Classify the index as `time-sensitive` when ordinary
external changes can move, replace, or invalidate those sources, even if the
method of consulting current authoritative sources is durable. Naming canonical
concepts or citing selective on-demand authoritative links inside an
`evergreen` leaf keeps it `evergreen` whenever its own substantive claims
remain durable across ordinary external change; classify as a `time-sensitive`
source index only when question-to-source mapping is itself a substantive claim
of the leaf.

## Handbook routes

After choosing the Knowledge owner, reconcile repository reading routes
separately from subject ownership by applying
[Model a Handbook Skill](maintain-skill.md#model-a-handbook-skill)
and
[Skills and references](../../../../knowledge-base/AGENTS.md#skills-and-references)
for Handbook modeling, package structure, sparse-domain admission, and direct
canonical links.

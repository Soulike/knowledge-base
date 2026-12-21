# Assess placement, design revisions, and report findings

Step-specific checklists for [maintain-knowledge-base](../SKILL.md).

## Placement and trigger coverage

Use this checklist during step 5 when inventorying existing artifacts and
evaluating placement or selection conditions:

1. Start from the user's work, concrete reader decisions, and required
   understanding. Keep Knowledge ownership separate from the reading bundles
   that need several documents together, then compare candidates' pre-edit
   responsibilities, consumers, reading or invocation triggers, and maintenance
   lifecycles.
2. **Knowledge placement:** apply the
   [ownership and retrieval assessment](maintain-knowledge.md#ownership-and-generalization)
   before concluding that an existing owner fits.
3. **Skill placement and product-taxonomy modeling:** follow
   [Agent Skill authoring](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md)
   for generic Skill craft alongside
   [Choose the Skill responsibility](maintain-skill.md#choose-the-skill-responsibility),
   [Model a Plugin entrypoint](maintain-skill.md#model-a-plugin-entrypoint),
   [Model a Handbook Skill](maintain-skill.md#model-a-handbook-skill), and
   [Skills and references](../../../../knowledge-base/AGENTS.md#skills-and-references);
   prefer an existing owner when it already owns the responsibility and report
   why no existing owner fits every new artifact.
4. **Affected reading or invocation conditions:** complete
   [Establish coverage before drafting](../../../../knowledge-base/plugins/knowledge-base/references/agents/selection-triggers.md#establish-coverage-before-drafting)
   before proposing wording or rewriting the target, applying
   [Handbook and Workflow selection triggers](maintain-skill.md#handbook-and-workflow-selection-triggers)
   for Knowledge-plugin Plugin entrypoint, Workflow, and Handbook Skill
   descriptions, Handbook directory triggers, and Handbook package conditions.
   Carry its coverage boundaries and request cases into the artifact-specific
   workflows.

## Design and select operations

Use this checklist during step 8 after completing step 7's artifact-specific
analysis:

1. Assemble the complete proposed artifact set across the classified
   repository responsibilities from steps 4–7 (Knowledge owners, Plugin
   entrypoints, Workflow and Handbook Skills, Skill references, and other
   affected repository artifacts).
2. When proposing a substantive revision, establish the structural judgment
   using
   [Keep revisions coherent](../../../../knowledge-base/plugins/knowledge-base/knowledge/documentation/maintained-document-quality.md#keep-revisions-coherent)
   (state it briefly in a work update before authorized edits; for
   assessment-only work, surface it per [Assessment report](#assessment-report)).
   For purely mechanical edits, confirm that meaning and structure are
   unchanged without a full structural assessment.
3. For each substantive proposal, compare the repository maintenance
   operations—making no change, deleting, rewriting, adding, merging,
   splitting, and moving—before editing, delegating general design craft
   one-way to its authoritative owners:
   - [Judge changes by the resulting unit, not diff size](../../../../knowledge-base/plugins/knowledge-base/references/foundation/maintained-artifact-coherence.md#judge-changes-by-the-resulting-unit-not-diff-size),
     [Assign single authoritative ownership by shared reason to change](../../../../knowledge-base/plugins/knowledge-base/references/foundation/maintained-artifact-coherence.md#assign-single-authoritative-ownership-by-shared-reason-to-change),
     [Organize by independently changing semantic owners](../../../../knowledge-base/plugins/knowledge-base/references/foundation/maintained-artifact-coherence.md#organize-by-independently-changing-semantic-owners),
     and
     [Bound restructuring to authorized scope](../../../../knowledge-base/plugins/knowledge-base/references/foundation/maintained-artifact-coherence.md#bound-restructuring-to-authorized-scope)
     in Maintained artifact coherence;
   - [Organize the bundle and ownership](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#organize-the-bundle-and-ownership)
     and
     [Write Skill instructions](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#write-skill-instructions)
     for Skill bundle organization and step-selected progressive disclosure;
     and
   - [Keep revisions coherent](../../../../knowledge-base/plugins/knowledge-base/knowledge/documentation/maintained-document-quality.md#keep-revisions-coherent)
     for in-place document revision and restructuring.

## Assessment report

Keep internal analytical rigor separate from user-facing verbosity. For
assessment-only work (step 9), still complete every required check in steps 1–8
internally—including step 2's architecture gates (dependency-boundary,
symmetric downstream-project independence and domain-model neutrality,
product-interface isolation, and one-way delegation), classification,
structural judgment, and the
[ownership and retrieval assessment](maintain-knowledge.md#ownership-and-generalization)
for Knowledge placement. An unsupported fit conclusion leaves the assessment
incomplete.

Do not dump the full internal reasoning trace or work record by default;
excessive routine detail buries the choices the maintainer needs to make.
Present a concise, decision-first report in this order, then stop without
editing or claiming remediation:

1. **Recommendation and summary:** Give a clear disposition (adopt, adopt with
   adjustments, defer/needs info, or reject—plus the suggested
   [triage label](../../../../docs/agents/triage-labels.md) when triaging an
   issue) and 1–2 sentences on the core value and any scope or framing
   correction relative to the proposal.
2. **Decisions needed from the maintainer:** Place open policy, scope,
   splitting, or coupling choices up front as numbered options with a
   recommended choice and brief tradeoff. If none remain, state explicitly that
   no maintainer decisions are pending.
3. **Proposed destinations and changes:** List only the artifacts to add, edit,
   move, split, merge, or remove, with each target's role/classification and
   concise change intent (not paragraph-level rewrite drafts). Add brief
   rationale **only where non-obvious**: why no existing owner fits a proposed
   new artifact, a structural constraint shaping the plan (such as a size
   ceiling, split/merge, or relocation), a changed trigger or Handbook route, a
   rejected alternative that leaves a notable coverage gap, or a non-trivial
   Knowledge Type transition.
4. **Material risks, evidence gaps, and gate exceptions (omit when none):**
   Surface only issues that constrain acceptance, claim scope, or safety—such
   as unverified claims or single-source limits requiring tighter qualifiers,
   architecture-gate exceptions needing generalization or boundary changes,
   unresolved fit, real inspection gaps limiting confidence in the assessment
   (such as an unavailable primary source, untested external behavior, or an
   ambiguous boundary not yet blind-probed), or conflicts with related issues
   or historical dispositions.

**Keep internal by default** (omit from the default reply unless an exception
above applies or the maintainer asks, while retaining the basis to answer
follow-up questions immediately):

- passing architecture gates that require no adjustment;
- exhaustive candidate inventories, unchanged neighboring files, pre-edit
  section walkthroughs, full consumer rosters, and simulated natural requests
  when an existing owner clearly fits and routes/triggers stay unchanged;
- routine four-test classification rubrics or no-change tables for unaffected
  artifacts;
- premature paragraph-level rewrite drafts or routine structural justifications
  when an existing file accommodates the edit cleanly; and
- self-evident read-only boilerplate (stating files were untouched,
  `pnpm check` was not run, `plugin.json` versions were not changed, or
  post-edit probes have not run yet).

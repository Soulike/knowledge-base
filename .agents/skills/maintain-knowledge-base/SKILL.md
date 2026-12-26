---
name: maintain-knowledge-base
description: Assess contribution classification, ownership, and placement, or maintain content in this knowledge-base repository. Use for read-only contribution triage and authorized changes to its Knowledge, Plugin entrypoints, Workflow Skills, Handbook Skills, Skill references, or maintained Agent instructions and prompts.
---

# Maintain the knowledge base

Classify every affected responsibility before choosing its final artifact or
operation.

An **affected responsibility unit** is the smallest complete block of meaning,
reading-route behavior, or task execution owned by one responsibility that an
authorized change can make stale or incoherent. Required route and consumer
repairs are part of the change effect, not authorization for independent
behavior.

## Workflow

1. Resolve paths relative to this `SKILL.md` (`../../..` is repository root).
   Keep assessment-only requests read-only; treat authorized changes as the
   **mutation boundary**. Read affected plugin rules and surrounding context to
   judge full effect; request expanded scope before altering an independent
   responsibility, public trigger, or unrelated consumer.
2. Apply
   [Assess contribution scope](../../../knowledge-base/plugins/knowledge-base/references/agents/contribution-scope-assessment.md)
   to new and existing content before fixing consumers, classification, or
   ownership (distinct from step 1's mutation boundary). Enforce
   [`AGENTS.md`](../../../AGENTS.md#repository-architecture) gates
   (dependency-boundary, symmetric downstream-project independence and
   domain-model neutrality, product-interface isolation, and one-way
   delegation): route generalizable guidance to
   `knowledge-base/plugins/<plugin-name>/`, repository-coupled or
   product-architecture rules to
   [repository-maintenance workflows](../../../GLOSSARY.md#repository-maintenance-workflow)
   under `.agents/`, and source-project-only material outside installed
   plugins.
3. Read
   [`knowledge-and-skills.md`](../../../knowledge-base/plugins/knowledge-base/references/agents/knowledge-and-skills.md)
   and the [plugin glossary](../../../knowledge-base/GLOSSARY.md#language), and
   identify each part's consumers, maintenance lifecycle, and retrieval source
   using its boundary tests.
4. Classify every affected responsibility unit into its canonical product role
   per step 3—or, outside product roles, as a repository-maintenance
   workflow/reference (only when repository-coupled or
   product-architecture-specific per step 2), mixed, or another repository
   artifact for non-owning material.
5. Inventory existing owners from user work and reader decisions (separating
   Knowledge ownership from reading bundles), prefer an existing fit, justify
   any new artifact, and complete
   [placement and trigger coverage](references/assess-and-design.md#placement-and-trigger-coverage)
   before drafting.
6. For maintained factual, explanatory, or instructional docs, read
   [Maintained document quality](../../../knowledge-base/plugins/knowledge-base/knowledge/documentation/maintained-document-quality.md);
   when covering or invalidated by software behavior, interfaces, operation, or
   decisions, also read
   [Software-development documentation](../../../knowledge-base/plugins/knowledge-base/knowledge/documentation/software-development-documentation.md).
7. Read each affected artifact whole with needed routes and consumers, plus
   applicable branch workflows through analysis only:
   [`maintain-knowledge.md`](references/maintain-knowledge.md) (Knowledge),
   [`maintain-skill.md`](references/maintain-skill.md) (Skills: Plugin
   entrypoints—including universal foundation, Handbook-directory, and
   Workflow-directory responsibilities—Workflow Skills, Handbook Skills, and
   repository-maintenance workflows), and
   [`maintain-skill-reference.md`](references/maintain-skill-reference.md)
   (Skill and repository-maintenance references). Reclassify returned material;
   for mixed work, analyze Knowledge, then Skills, then references.
8. Design the complete proposed result and select operations per the
   [design and operation checklist](references/assess-and-design.md#design-and-select-operations)
   (including structural judgment per step 6 for substantive revisions).
9. **Assessment-only stop:** after completing steps 1–8 internally, present a
   concise, decision-first
   [assessment report](references/assess-and-design.md#assessment-report) and
   stop without editing or claiming remediation; for authorized edits, continue
   to step 10.
10. Apply step 7's operations and consumer repairs (mixed order: Knowledge,
    Skills, then references). After changing a Workflow Skill, sync its
    plugin's Workflow directory if present. Run each semantic check in its
    branch when its inputs are ready. Hand back checks that need later repairs,
    naming those repairs. Run `pnpm knowledge:check` and
    `pnpm workflow-directory:check` only as part of step 13's `pnpm check`.
    Maintain other artifacts under step 6. Separate authoring evidence from
    reader-facing content per
    [Establish authority and evidence](../../../knowledge-base/plugins/knowledge-base/knowledge/documentation/maintained-document-quality.md#establish-authority-and-evidence),
    and use
    [`workflow-manage-automated-tests`](../../../knowledge-base/plugins/knowledge-base/skills/workflow-manage-automated-tests/SKILL.md)
    before editing tests.
11. After all repairs, complete deferred checks and apply
    [suitability review](../../../knowledge-base/plugins/knowledge-base/knowledge/documentation/maintained-document-quality.md#validate-the-result)
    and, for Skill changes,
    [composed-bundle review](references/maintain-skill.md#prove-handbook-and-workflow-behavior)
    to the composed result. Return to steps 7–9 if invalidated.
12. Leave existing plugins' `plugin.json` `version` unchanged in PRs
    (post-merge automation on `main` bumps versions); set `"0.0.0"` only for a
    newly added plugin in
    [marketplace.json](../../../.claude-plugin/marketplace.json).
13. **Final validation:** Run `pnpm check` and `git diff --check`. Assess probe
    risk per
    [Verify reader understanding](../../../knowledge-base/plugins/knowledge-base/references/agents/reader-understanding.md#assess-probe-risk);
    for Skill changes, also apply
    [Prove Handbook and Workflow behavior](references/maintain-skill.md#prove-handbook-and-workflow-behavior).
    Run warranted probes, fix blind spots in the authoritative text, and repeat
    probes and checks after repairs.
14. Assemble a concise PR or handoff summary per
    [`AGENTS.md`](../../../AGENTS.md#behavioral-and-documentation-change-summary)
    and step 13 (classification, affected units, structural rationale,
    routes/consumers, new `"0.0.0"` plugins, checks, and probe decision).

## Completion criteria

- **Assessment-only:** completes steps 1–8 internally—including step 2's gates
  and Knowledge ownership/retrieval checks (unsupported fit leaves assessment
  incomplete)—and reports per step 9 without editing or claiming remediation,
  surfacing open decisions and evidence.
- **Authorized delivery:**
  - Every affected part has one authoritative home passing step 2's
    architecture and one-way delegation gates.
  - Plugin content meets
    [`knowledge-base/AGENTS.md`](../../../knowledge-base/AGENTS.md), changed
    routes resolve, and step 13's global validation (`pnpm check`,
    `git diff --check`) passes; other artifacts follow step 6 and project
    standards.
  - Step 11 confirms no suitability defects, step 13's warranted probes
    repaired and re-probed blind spots, step 12 governs PR plugin versions, and
    the PR or handoff includes step 14's summary.

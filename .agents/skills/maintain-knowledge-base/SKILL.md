---
name: maintain-knowledge-base
description: Assess contribution classification, ownership, and placement, or maintain content in this knowledge-base repository. Use for read-only contribution triage and authorized changes to its Knowledge, Plugin entrypoints, Workflow Skills, Handbook Skills, Skill references, or maintained Agent instructions and prompts.
---

# Maintain the knowledge base

Classify every affected responsibility before choosing artifacts or operations.
An **affected responsibility unit** is the smallest complete block of meaning,
reading-route behavior, or task execution owned by one responsibility that an
authorized change can make stale or incoherent; required route and consumer
repairs are change effects, not authorization for independent behavior. Resolve
paths relative to this `SKILL.md` (`../../..` is repo root).

## Phase 1: Scope and Classify

1. **Mutation boundary:** Keep assessment-only requests read-only; treat
   authorized edits as the mutation boundary. Read affected rules and context
   to judge full effect; request expanded scope before altering an independent
   responsibility, public trigger, or unrelated consumer.
2. **Scope and architecture gates:** Run
   [Assess contribution scope](../../../knowledge-base/plugins/knowledge-base/references/agents/contribution-scope-assessment.md)
   on new and existing material before fixing consumers, classification, or
   ownership. Enforce
   [repository architecture](../../../AGENTS.md#repository-architecture) gates
   across installed plugins (`knowledge-base/plugins/<plugin-name>/`),
   [repository-maintenance workflows](../../../GLOSSARY.md#repository-maintenance-workflow),
   and source-project-only material.
3. **Classification:** Read
   [Classifying Knowledge and Skill material](../../../knowledge-base/plugins/knowledge-base/references/agents/knowledge-and-skills.md)
   and the [plugin glossary](../../../knowledge-base/GLOSSARY.md#language), and
   classify each unit via its boundary tests into a canonical product role,
   repository-maintenance workflow/reference, mixed, or another repository
   artifact.

## Phase 2: Branch Analysis and Design

1. **Placement and doc standards:** Complete
   [placement and trigger coverage](references/assess-and-design.md#placement-and-trigger-coverage)
   before drafting. Read
   [Maintained document quality](../../../knowledge-base/plugins/knowledge-base/knowledge/documentation/maintained-document-quality.md)
   for maintained docs, plus
   [Software-development documentation](../../../knowledge-base/plugins/knowledge-base/knowledge/documentation/software-development-documentation.md)
   when covering or invalidated by software behavior, interfaces, operation, or
   decisions.
2. **Branch analysis:** Read affected artifacts whole with routes and
   consumers, then run applicable branch analyses (reclassifying returned
   parts; mixed order: **Knowledge → Skills → references**):
   [`maintain-knowledge.md`](references/maintain-knowledge.md) (Knowledge, UI
   placement, `evergreen`→`time-sensitive` transitions),
   [`maintain-skill.md`](references/maintain-skill.md) (Skills, Plugin
   entrypoints, Handbooks, Workflow directories), and
   [`maintain-skill-reference.md`](references/maintain-skill-reference.md)
   (Skill and maintenance references, code-review checklists).
3. **Design and assessment-only stop:** Select operations and state a brief
   structural judgment for substantive revisions via
   [Design and select operations](references/assess-and-design.md#design-and-select-operations).
   For assessment-only work, once Phases 1–2 finish internally (gates and
   Knowledge fit complete—unsupported fit leaves assessment incomplete),
   deliver a decision-first
   [assessment report](references/assess-and-design.md#assessment-report) and
   stop without editing or claiming remediation.

## Phase 3: Authorized Execution

1. **Ordered edits and sync:** Apply operations and consumer repairs in strict
   mixed order: **Knowledge → Skills → references**. After Workflow Skill
   edits, run `pnpm workflow-directory:sync` for plugins shipping a Workflow
   directory. Run branch semantic checks once ready, deferring cross-branch
   checks until repairs finish; leave `pnpm knowledge:check` and
   `pnpm workflow-directory:check` to Phase 4's `pnpm check`.
2. **Other artifacts, tests, and versions:** Maintain non-plugin docs under
   Phase 2 standards (separating authoring provenance from reader prose);
   follow
   [`workflow-manage-automated-tests`](../../../knowledge-base/plugins/knowledge-base/skills/workflow-manage-automated-tests/SKILL.md)
   before editing tests. Keep existing plugins' `plugin.json` `version` untouched in PRs
   ([ADR 0009](../../../docs/adr/0009-automate-plugin-version-bumps-on-main.md));
   set `plugin.json` `version` to `"0.0.0"` only for a plugin newly added to
   [marketplace.json](../../../.claude-plugin/marketplace.json).
3. **Composed review:** Complete deferred checks, then run
   [suitability review](../../../knowledge-base/plugins/knowledge-base/knowledge/documentation/maintained-document-quality.md#validate-the-result)
   and (for Skills)
   [composed-bundle review](references/maintain-skill.md#prove-handbook-and-workflow-behavior);
   return to Phase 2 if invalidated.

## Phase 4: Validation and Handoff

1. **Checks:** Run `pnpm check` and `git diff --check` (links, prompt-links,
   Knowledge, Workflow-directory, tests, and
   [byte ceilings](../../../AGENTS.md#agent-document-size-limits)).
2. **Probes:** Assess probe risk per
   [Verify reader understanding](../../../knowledge-base/plugins/knowledge-base/references/agents/reader-understanding.md#assess-probe-risk)
   (plus
   [Prove Handbook and Workflow behavior](references/maintain-skill.md#prove-handbook-and-workflow-behavior)
   for Skills). Run warranted blind probes, repair surfaced blind spots in
   authoritative text, and re-run affected probes and checks.
3. **Summary:** Deliver a concise PR or handoff summary per
   [`AGENTS.md`](../../../AGENTS.md#behavioral-and-documentation-change-summary)
   (classification, affected units, structural rationale, routes/consumers).

## Completion criteria

- **Assessment-only:** Phases 1–2 finished internally with architecture gates
  and Knowledge ownership/retrieval fit supported (unsupported fit stays
  incomplete/provisional) and a decision-first report delivered with zero
  edits, surfacing any open maintainer decisions and evidence.
- **Authorized delivery:** Single authoritative home per unit passing
  architecture and package-isolation rules
  ([`knowledge-base/AGENTS.md`](../../../knowledge-base/AGENTS.md)); routes
  resolve; PR plugin versions follow Phase 3; composed review, warranted
  probes, `pnpm check`, and `git diff --check` pass; Phase 4 summary included.

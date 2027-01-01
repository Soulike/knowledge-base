# Knowledge-base review criteria

Protect this repository as a trustworthy source of Agent Knowledge and
workflows, including the implementation and delivery tooling that validates,
packages, installs, and maintains them.

Classify each changed artifact by its repository responsibility: Knowledge,
repository-maintenance workflow, installed usage Skill, Skill reference, plugin
packaging or delivery, implementation code, repository automation, tests, or
human-facing documentation. Use that classification to select the applicable
repository rules and review dimensions.

Use the
[knowledge-base maintenance workflow](.agents/skills/maintain-knowledge-base/SKILL.md)
to evaluate changes to Knowledge, Skills, Skill references, maintained Agent
instructions, and prompts. Enforce
[repository architecture](AGENTS.md#repository-architecture)
(dependency boundaries, one-way delegation from `.agents/` to
`knowledge-base/plugins/knowledge-base/`, symmetric downstream-project
independence and domain-model neutrality for general-purpose plugin packages,
and isolation of product-interface contracts to explicit product-interaction
workflows) alongside [plugin authoring rules](knowledge-base/AGENTS.md).

Pull-request review owns the independent semantic, suitability, and blind-spot
check for doc and Skill diffs. Do not demand raw transcripts, model capability
essays, reasoning-effort tables, or attempt rosters in pull-request
descriptions; expect only the concise summary described in
[Behavioral and documentation change summary](AGENTS.md#behavioral-and-documentation-change-summary).

When reviewing a Skill selection trigger or internal routing condition, apply
[Design selection triggers](knowledge-base/plugins/knowledge-base/references/agents/selection-triggers.md)
for generic coverage, earliest-observable-point drafting, and boundary clarity.
For Knowledge-plugin Knowledge, Plugin entrypoint, Workflow Skill, and Handbook
Skill responsibility boundaries, Handbook modeling, and product-specific
description or package conditions, apply
[Choose the Skill responsibility](.agents/skills/maintain-knowledge-base/references/maintain-skill.md#choose-the-skill-responsibility),
[Handbook and Workflow selection triggers](.agents/skills/maintain-knowledge-base/references/maintain-skill.md#handbook-and-workflow-selection-triggers),
and [plugin Skills and references](knowledge-base/AGENTS.md#skills-and-references).
For every addition or expansion of a domain `Foundation` or multi-file
conditional package, apply
[Foundation and conditional routing](knowledge-base/AGENTS.md#foundation-and-conditional-routing)
and verify admission plus incremental forced reading on representative routine
tasks.

For changes to content claim scope or organization, apply
[Assess contribution scope](knowledge-base/plugins/knowledge-base/references/agents/contribution-scope-assessment.md).

Review every applicable repository-specific dimension:

1. Classification, ownership, retrieval routes, maintenance lifecycle, package
   boundaries, symmetric downstream-project independence and domain-model
   neutrality, product-interface isolation, and the dependency-boundary and
   one-way delegation rule for repository-maintenance workflows.
2. Artifact necessity, consolidation, information density, non-procedural
   reference/Knowledge form, selective external linking, and context-budget
   discipline for every added or expanded Knowledge leaf, Skill, Skill
   reference, or repository instruction—verifying independent ownership versus
   consolidation into an existing owner and applying
   [Establish necessity and choose the simplest sound design first](knowledge-base/plugins/knowledge-base/references/foundation/maintained-artifact-coherence.md#establish-necessity-and-choose-the-simplest-sound-design-first),
   [Justify the maintained document](knowledge-base/plugins/knowledge-base/knowledge/documentation/maintained-document-quality.md#justify-the-maintained-document),
   [Calibrate information density](knowledge-base/plugins/knowledge-base/knowledge/documentation/maintained-document-quality.md#calibrate-information-density),
   [Establish authority and evidence](knowledge-base/plugins/knowledge-base/knowledge/documentation/maintained-document-quality.md#establish-authority-and-evidence),
   and
   [Documentation and Agent guidance checklist](knowledge-base/plugins/knowledge-base/references/code-review/checklists/docs-and-agent-guidance.md).
   For every added or revised Knowledge leaf, enforce the
   [frontier-model default admission gate](knowledge-base/AGENTS.md#frontier-model-default-admission-gate)
   and [plugin Knowledge rules](knowledge-base/AGENTS.md#knowledge).
3. Content clarity, non-standard prerequisites, omitted reasoning, boundary
   ambiguity, and suitability for intended readers using
   [Maintained document quality](knowledge-base/plugins/knowledge-base/knowledge/documentation/maintained-document-quality.md#validate-the-result),
   [Reader understanding](knowledge-base/AGENTS.md#reader-understanding), and,
   for Skills,
   [review the composed bundle](knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#review-the-composed-bundle)
   alongside
   [Prove Handbook and Workflow behavior](.agents/skills/maintain-knowledge-base/references/maintain-skill.md#prove-handbook-and-workflow-behavior)
   for Knowledge-plugin Knowledge reading and package traces.
4. Independent probe-coverage evaluation under the shared standard in
   [Verify reader understanding](knowledge-base/plugins/knowledge-base/references/agents/reader-understanding.md)
   and [Reader understanding](knowledge-base/AGENTS.md#reader-understanding):
   skip extra probe requests for clear, low-risk, or adequately probed diffs,
   and avoid boilerplate probe demands. Request a targeted probe only when the
   diff exhibits a concrete trigger ambiguity or an unverified
   implicit-premise or boundary blind spot, identifying that exact scenario or
   passage rather than requesting a broad multi-scenario test suite.
5. Packaging and delivery completeness across affected plugin, marketplace,
   manifest, version, reference, installation, and automation paths.
6. Applicable
   [historical dispositions](GLOSSARY.md#historical-disposition), including
   their recorded premises and recheck triggers.

For Knowledge self-containment and ownership, including every added or
materially changed inline link between Knowledge leaves, apply the
[plugin Knowledge rules](knowledge-base/AGENTS.md#knowledge),
[inline-dependency test](.agents/skills/maintain-knowledge-base/references/maintain-knowledge.md#admit-inline-knowledge-dependencies),
and [ownership and generalization](.agents/skills/maintain-knowledge-base/references/maintain-knowledge.md#ownership-and-generalization).

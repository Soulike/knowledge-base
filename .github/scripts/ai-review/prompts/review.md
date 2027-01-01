# Knowledge-base review criteria

Protect this repository as a trustworthy source of Agent Knowledge and
workflows, including the implementation and delivery tooling that validates,
packages, installs, and maintains them.

Classify each changed artifact by repository responsibility—Knowledge,
repository-maintenance workflow, installed usage Skill, Skill reference, plugin
packaging or delivery, implementation code, repository automation, tests, or
human-facing documentation—to select the applicable rules and review dimensions.

Use
[maintain-knowledge-base](.agents/skills/maintain-knowledge-base/SKILL.md) to
evaluate changes to Knowledge, Skills, Skill references, maintained Agent
instructions, and prompts. Enforce
[repository architecture](AGENTS.md#repository-architecture) alongside
[source-module invariants](knowledge-base/AGENTS.md).

Pull-request review owns independent semantic, suitability, and blind-spot
verification for doc and Skill diffs. Expect the concise PR summary in
[Behavioral and documentation change summary](AGENTS.md#behavioral-and-documentation-change-summary);
omit demands for raw transcripts, model capability essays, reasoning-effort
tables, or attempt rosters.

For claim scope or organization changes, apply
[Assess contribution scope](knowledge-base/plugins/knowledge-base/references/agents/contribution-scope-assessment.md).
For Skill triggers, routing, and baseline bundling, apply
[Design selection triggers](knowledge-base/plugins/knowledge-base/references/agents/selection-triggers.md),
[Choose the Skill responsibility](.agents/skills/maintain-knowledge-base/references/maintain-skill.md#choose-the-skill-responsibility),
[Handbook and Workflow selection triggers](.agents/skills/maintain-knowledge-base/references/maintain-skill.md#handbook-and-workflow-selection-triggers),
[Foundation and conditional routing](.agents/skills/maintain-knowledge-base/references/maintain-skill.md#foundation-and-conditional-routing),
and
[Placement and package boundaries](.agents/skills/maintain-knowledge-base/references/maintain-skill-reference.md#placement-and-package-boundaries).

Review every applicable repository-specific dimension:

1. **Architecture and ownership:** Classification, retrieval routes, maintenance
   lifecycle, package isolation, symmetric downstream-project independence and
   domain-model neutrality, product-interface isolation, dependency boundaries,
   and one-way delegation for repository-maintenance workflows.
2. **Necessity, footprint, density, and craft:** Apply
   [Establish necessity and choose the simplest sound design first](knowledge-base/plugins/knowledge-base/references/foundation/maintained-artifact-coherence.md#establish-necessity-and-choose-the-simplest-sound-design-first),
   [Justify the maintained document](knowledge-base/plugins/knowledge-base/knowledge/documentation/maintained-document-quality.md#justify-the-maintained-document),
   [Calibrate information density](knowledge-base/plugins/knowledge-base/knowledge/documentation/maintained-document-quality.md#calibrate-information-density),
   [Establish authority and evidence](knowledge-base/plugins/knowledge-base/knowledge/documentation/maintained-document-quality.md#establish-authority-and-evidence),
   and
   [Documentation and Agent guidance checklist](knowledge-base/plugins/knowledge-base/references/code-review/checklists/docs-and-agent-guidance.md).
   - **Knowledge leaves:** Enforce
     [Knowledge authoring contract](.agents/skills/maintain-knowledge-base/references/maintain-knowledge.md#knowledge-authoring-contract),
     [Frontier-model default admission gate](.agents/skills/maintain-knowledge-base/references/maintain-knowledge.md#frontier-model-default-admission-gate),
     [Admit inline Knowledge dependencies](.agents/skills/maintain-knowledge-base/references/maintain-knowledge.md#admit-inline-knowledge-dependencies)
     (on every added or materially changed inline cross-leaf link), and
     [Ownership and generalization](.agents/skills/maintain-knowledge-base/references/maintain-knowledge.md#ownership-and-generalization).
   - **Workflow Skills and Skill references:** Enforce
     [Verify necessity against frontier-model defaults](knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#verify-necessity-against-frontier-model-defaults),
     [Evaluate per-invocation reading footprint](knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#evaluate-per-invocation-reading-footprint),
     [Keep procedures coarse and ceremony-free](knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#keep-procedures-coarse-and-ceremony-free),
     and
     [Maintain single-layer ownership](knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#maintain-single-layer-ownership),
     alongside
     [Model a Workflow Skill](.agents/skills/maintain-knowledge-base/references/maintain-skill.md#model-a-workflow-skill)
     and
     [Necessity, ownership, and footprint](.agents/skills/maintain-knowledge-base/references/maintain-skill-reference.md#necessity-ownership-and-footprint).
3. **Reader suitability and composed behavior:** Evaluate clarity, non-standard
   prerequisites, causal completeness, and boundary precision via
   [Validate the result](knowledge-base/plugins/knowledge-base/knowledge/documentation/maintained-document-quality.md#validate-the-result);
   for Skills, pair
   [Review the composed bundle](knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#review-the-composed-bundle)
   with
   [Prove Handbook and Workflow behavior](.agents/skills/maintain-knowledge-base/references/maintain-skill.md#prove-handbook-and-workflow-behavior).
4. **Independent probe-coverage evaluation:** Apply
   [Verify reader understanding](knowledge-base/plugins/knowledge-base/references/agents/reader-understanding.md).
   Request a targeted probe only when the diff presents a concrete trigger
   ambiguity or unverified implicit-premise or boundary blind spot, naming that
   exact scenario or passage; skip extra probe requests for clear, low-risk, or
   adequately probed diffs.
5. **Packaging and delivery:** Completeness across plugin, marketplace,
   manifest, version, reference, installation, and automation paths.
6. **Prior decisions:** Applicable
   [historical dispositions](GLOSSARY.md#historical-disposition), including
   recorded premises and recheck triggers.

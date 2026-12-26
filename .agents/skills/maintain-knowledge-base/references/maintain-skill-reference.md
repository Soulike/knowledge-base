# Maintain a Skill reference

1. Work only from the Skill-reference parts identified during classification.
   Return independently retrievable understanding, Plugin-entrypoint routing
   (including packaged domain Handbooks and script-synced Workflow
   directories), Handbook reading routes, or task execution to the parent as
   Knowledge or Skill content.
2. Identify the complete repository consumer set, the exact Skill step that
   selects the material for each consumer, its maintenance lifecycle, and the
   package boundary shared by those consumers. Read the entire reference and
   every consumer needed to judge those relationships.
3. Read
   [Agent Skill authoring](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md)
   and
   [Design selection triggers](../../../../knowledge-base/plugins/knowledge-base/references/agents/selection-triggers.md),
   and delegate all general bundle-organization, cohesive-support,
   selection-timing, progressive-disclosure, and split-or-merge decisions to
   those authorities without restating them here. When assessing or maintaining
   built-in code-review checklists under
   [references/code-review/checklists/](../../../../knowledge-base/plugins/knowledge-base/references/code-review/checklists/),
   also read [Maintain code-review checklists](code-review-checklists.md). Apply
   [Assign Knowledge, references, and bundle ownership](maintain-skill.md#assign-knowledge-references-and-bundle-ownership)
   for Knowledge-plugin Knowledge, Plugin entrypoint, Workflow Skill, Handbook
   Skill, and reference boundary separation.
4. Apply the dependency-boundary, domain-model-neutrality,
   product-interface-isolation, and package-placement rules in
   [`AGENTS.md`](../../../../AGENTS.md#repository-architecture):
   - Keep generalizable Skill references in `knowledge-base/plugins/<plugin-name>/`
     (using `knowledge-base/plugins/knowledge-base/` for cross-domain shared
     references), inside the owning Skill's `references/`
     directory when used by one Skill or `references/<domain>/` when shared
     across Skills in the same plugin, preserving symmetric
     downstream-project independence and domain-model neutrality and avoiding
     dependencies on or routes to product-interface contracts.
   - Keep only repository-coupled or product-architecture-specific references
     under `.agents/` (inside the consuming workflow's `references/` directory
     or `.agents/references/` when shared across repository-maintenance
     workflows), delegating one-way to `knowledge-base/plugins/knowledge-base/`.
   - Record the complete consumer set and chosen boundary; reconsider package
     ownership instead of creating cross-package or repository-global routing.
5. Apply the parent-selected disposition to each affected responsibility unit.
   For references under `knowledge-base/plugins/*/`, verify package isolation
   ([knowledge-base/AGENTS.md](../../../../knowledge-base/AGENTS.md)).
6. After adding, rewriting, splitting, merging, moving, or removing a
   reference, reconcile every affected repository consumer—Skills, manifests,
   `.github/` prompts and workflows, and documentation—and delete obsolete
   routes, files, and unreferenced copies. For references under
   `knowledge-base/plugins/*/`, verify Knowledge Catalog reachability and
   Skill-local reference hygiene (`pnpm knowledge:check`), noting that only
   step-selected or Handbook-directory-routed eligible packaged references
   participate in reachability and that `pnpm knowledge:check` rejects unlinked
   eligible Markdown files and nested `SKILL.md` entrypoints inside
   `skills/*/references/`.
7. Return to [maintain-knowledge-base](../SKILL.md) with the chosen package
   boundary, reconciled consumer set, and any probe-risk inputs so the parent
   workflow owns the single final composed-bundle suitability review, global
   validation stage, risk-based probes, and PR or handoff summary after all
   dependent branches complete.

Complete this branch only when the reference has one authoritative home at the
smallest valid package boundary, satisfies branch-specific package-isolation
and Catalog-reachability contracts, has a complete and reconciled repository
consumer set with obsolete routes and copies removed, and returns to
[maintain-knowledge-base](../SKILL.md) for parent-owned final validation and
delivery.

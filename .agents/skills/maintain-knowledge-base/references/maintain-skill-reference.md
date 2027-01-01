# Maintain a Skill reference

## Branch flow

1. **Analysis:** Work only from classified Skill-reference parts; return
   subject understanding, Plugin-entrypoint routing (packaged Handbooks,
   Workflow directories), Handbook routes, or task execution to the parent. Map
   all consumers, selecting steps, lifecycle, and shared package boundary; read
   the reference and needed consumers whole. For built-in checklists under
   [`references/code-review/checklists/`](../../../../knowledge-base/plugins/knowledge-base/references/code-review/checklists/),
   also read [Maintain code-review checklists](code-review-checklists.md).
2. **Execution and handoff:** Apply the sections below and
   [Assign Knowledge, references, and bundle ownership](maintain-skill.md#assign-knowledge-references-and-bundle-ownership).
   Reconcile consumers (Skills, manifests, prompts, workflows, docs) and delete
   obsolete routes, files, and copies. Verify package isolation
   ([`knowledge-base/AGENTS.md`](../../../../knowledge-base/AGENTS.md)) and
   [installed reachability](maintain-knowledge.md#knowledge-authoring-contract)
   (eligible step-selected/Handbook-routed references only; `pnpm knowledge:check`
   rejects unlinked Markdown and nested `SKILL.md` in `skills/*/references/`).
   Return package boundary, consumers, and probe inputs to
   [maintain-knowledge-base](../SKILL.md).

## Placement and package boundaries

Enforce [`AGENTS.md`](../../../../AGENTS.md#repository-architecture):

- **Skill-local (`skills/<skill>/references/`):** Single-Skill step-selected
  support (packaged Handbooks and Workflow directories also sit here under
  their Skill-branch role).
- **Plugin-shared (`references/<domain>/`):** Non-indexed support shared across
  Skills in one plugin (including base references read one-way by
  repository-maintenance workflows). Sharing never creates Knowledge; route
  directly from consuming steps without reference indexes, and reconsider
  package ownership over cross-plugin or repository-global routes.
- **Universal working charter
  ([`references/foundation/`](../../../../knowledge-base/plugins/knowledge-base/references/foundation/)):**
  Cross-domain working-charter rules (collaboration, reading lifecycle,
  maintained-artifact coherence) in the base plugin routed by `ask-kb`—kept out
  of `knowledge/` and never copied into optional sibling plugins.
- **Broad domain foundations (`knowledge/`):** Subject baselines (e.g.,
  [`knowledge/code-foundation/`](../../../../knowledge-base/plugins/knowledge-base/knowledge/code-foundation/))
  stay canonical `knowledge/` leaves routed via cumulative or independent
  co-selection—never copied into narrow Handbooks or chained via
  Knowledge-to-Knowledge links.
- **Repository-maintenance (`.agents/skills/<workflow>/references/` or
  `.agents/references/`):** Strictly repository-coupled or
  product-architecture-specific support, delegating one-way to the
  [base plugin](../../../../knowledge-base/plugins/knowledge-base/).

## Necessity, ownership, and footprint

Product overlays (one-way delegation):

- **[Necessity](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#verify-necessity-against-frontier-model-defaults):**
  Step-selected decision or working-charter need beyond frontier defaults
  without duplicating an owner.
- **[Single-layer ownership](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#maintain-single-layer-ownership):**
  Link foundation, canonical Knowledge, or upstream references via a brief
  local premise; keep full doctrine at the owner.
- **[Invocation footprint](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#evaluate-per-invocation-reading-footprint)
  and
  [baseline bundling](../../../../knowledge-base/plugins/knowledge-base/references/agents/selection-triggers.md#choose-baseline-and-bundled-resources):**
  Count unconditional references in every consuming Skill's routine budget,
  disclose situational branches conditionally, and justify any floor increase.
- **[Ceremony-free prose](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#keep-procedures-coarse-and-ceremony-free):**
  Crisp criteria, observable gates, and compact contracts; omit sprawling
  templates and prose-only status taxonomies.

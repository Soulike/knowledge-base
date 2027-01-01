# Maintain Knowledge

Paths are relative to `knowledge-base/plugins/<plugin-name>/` (e.g., base
[knowledge-base](../../../../knowledge-base/plugins/knowledge-base/)); commands
run at repo root.

## Branch flow

1. **Analysis:** Read the owning plugin's `knowledge/index.md` (base
   [`knowledge/index.md`](../../../../knowledge-base/plugins/knowledge-base/knowledge/index.md))
   and routing Skills/packaged Handbooks; search `knowledge/` across plugins to
   compare `Scope`s, routes, and scenes (never treating bundles as ownership).
   Reapply
   [boundary tests](../../../../knowledge-base/plugins/knowledge-base/references/agents/knowledge-and-skills.md#boundary)
   and [`AGENTS.md`](../../../../AGENTS.md#repository-architecture)
   downstream-project independence, returning non-Knowledge or
   source-project-only parts to the parent. Run
   [Ownership and generalization](#ownership-and-generalization),
   [Frontier-model default admission gate](#frontier-model-default-admission-gate),
   and—for any `evergreen`→`time-sensitive` change or mislabel fix—[Review an evergreen-to-time-sensitive transition](review-knowledge-type-transition.md).
   Return evidence and disposition for assessment-only work.
2. **Execution and checks:** Apply the contracts below (delegating density,
   selective linking, provenance, and in-place coherence one-way to
   [Maintained document quality](../../../../knowledge-base/plugins/knowledge-base/knowledge/documentation/maintained-document-quality.md)).
   Reconcile Catalog entries, inline links, and same-branch routes; reconcile
   Handbook routes separately via
   [Model a Handbook Skill](maintain-skill.md#model-a-handbook-skill) (passing
   Skill-branch repairs such as new Handbooks to the parent). Verify Catalog
   uniqueness/types, deleted-leaf cleanup, inline-dependency compliance, and
   ready reachability/links/obsolete-route removal; hand deferred checks to
   [maintain-knowledge-base](../SKILL.md).

## Knowledge authoring contract

- **Non-procedural understanding and independent reading reason:**
  Domain-organized `knowledge/` leaves own non-procedural understanding—judgment
  criteria, invariants, applicability boundaries, hard gates (safety, security,
  trust-boundary, explicit-user-approval), and failure modes—whose reading need
  arises from user work, subject, or material before any Workflow decides and
  survives removing every Workflow and Handbook (leaving step-by-step execution
  to Workflows and Agent judgment). Calibrate exposition density and keep
  external links selective for on-demand lookup or required provenance per
  [Calibrate information density](../../../../knowledge-base/plugins/knowledge-base/knowledge/documentation/maintained-document-quality.md#calibrate-information-density)
  and
  [Establish authority and evidence](../../../../knowledge-base/plugins/knowledge-base/knowledge/documentation/maintained-document-quality.md#establish-authority-and-evidence).
- **Knowledge Catalog (`knowledge/index.md`):** Complete inventory listing each
  leaf directly once with its `time-sensitive` or `evergreen` type in domain
  subdirectories without nested catalogs ([Catalog fields](#catalog-fields)).
  Skill-only plugins shipping no Knowledge (e.g.,
  [`utilities`](../../../../knowledge-base/plugins/utilities/README.md)) may
  omit `knowledge/` and its catalog.
- **Installed reachability (`pnpm knowledge:check`):** Every leaf must be
  reachable from a same-plugin Plugin entrypoint, Workflow Skill, or Handbook
  Skill via package-local links and eligible packaged references (including
  packaged domain Handbooks in `skills/<entrypoint>/references/`). Traversal
  stops at Knowledge: Catalogs, repository-maintenance content, tests,
  research, READMEs, sibling plugins, and Knowledge-to-Knowledge links
  establish no route. `pnpm knowledge:check` enforces this across marketplace
  plugins and rejects unlinked Markdown files and nested `SKILL.md` files in
  `skills/*/references/`.
- **Self-containment:** Supply enough context for the leaf's independent
  responsibility and every complete-file or context-sufficient-section route.
  Omit `Related Knowledge`, `See also`, and leaf indexes; express cross-leaf
  reliance strictly via
  [Admit inline Knowledge dependencies](#admit-inline-knowledge-dependencies).
- **UI Knowledge placement:** Place cross-platform UI understanding under
  [`knowledge/user-interface/`](../../../../knowledge-base/plugins/knowledge-base/knowledge/user-interface/)
  (e.g.,
  [`layout-resilience.md`](../../../../knowledge-base/plugins/knowledge-base/knowledge/user-interface/layout-resilience.md)
  owns adaptation to valid content, available space, and supported text
  presentation); place platform APIs, rendering semantics, standards, and
  verification mappings in the owning platform or product domain. Evaluate
  other UI topics via
  [Ownership and generalization](#ownership-and-generalization), preserving
  distinct subject boundaries within a shared UI setting.

## Frontier-model default admission gate

Apply alongside independent reading reason and semantic ownership to every
proposed or existing leaf:

1. **Reject or retire:** Frontier coding Agents apply it reliably unprompted,
   the subject sits outside target Agent work (e.g., offline human-operator
   work), or an existing semantic owner covers it.
2. **Tier 2 — reminder form (known on quiz, often missed in execution):**
   High-density reminder at its semantic owner—decision heuristics,
   applicability boundaries, execution traps, and failure modes naming
   canonical concepts with selective on-demand links replacing exposition.
3. **Tier 3 — empirical/protocol form (non-obvious empirical, platform,
   runtime, protocol, version, or post-cutoff fact):** Full-precision coverage
   keeping every quirk, threshold, error distinction, version caveat, and
   evidence boundary in tight prose, with selective primary-source links for
   lookup or provenance.

Mixed leaves pair reminder density in principle sections with full precision in
empirical/protocol sections. Judge borderline cases from real-execution
evidence; quiz recall never proves unprompted application.

## Admit inline Knowledge dependencies

An inline link records that a source claim relies on the target's canonical
responsibility—never prerequisite reading or a Handbook route substitute. Fix
comparison boundaries first (trusted pre-edit `Scope`/routes/consumers for
existing leaves; classification-established responsibility/need/lifecycle for
new leaves, with proposed `Scope` expressing that boundary), then pass all
three checks:

1. **Deletion test:** Remove the link and dependency while keeping local
   explanation; omit unless an exact source claim loses correctness, authority,
   or valid application.
2. **Target ownership and local premise:** Confirm the target owns the
   relied-upon premise, decision, or mapping. State the relied-upon conclusion
   and specialized-choice condition as a brief local premise with an inline
   link where applied (target owns full rule, rationale, taxonomy, gate, and
   examples), retaining it even when co-selected by a Handbook and in every
   context-sufficient section applying it.
3. **Source boundary fit:** Confirm the dependency fits the source boundary;
   keep related reading, optional techniques, and independently retrievable
   language-, platform-, product-, or implementation-specific specializations
   on separate Handbook/Workflow routes.

## Ownership and generalization

Determine canonical Knowledge ownership separately from reading routes using
[Assess contribution scope](../../../../knowledge-base/plugins/knowledge-base/references/agents/contribution-scope-assessment.md):

1. **Reader questions:** State reader tasks, subject decisions, explanatory
   model, and pre-reading context; compare each candidate's decision question
   against the proposed one.
2. **Pre-edit baseline:** Read candidates' trusted pre-edit body, `Scope`,
   `When to update`, and routes/consumers. Map each decision—covered, fix
   within that responsibility, or independent responsibility (e.g., access
   control as backend-selection cost vs. granting, expiring, and revoking
   permissions). Never infer ownership from shared vocabulary, broad `Scope`
   labels, or shared reading bundles.
3. **Retrieval check:** Test natural requests against Skill descriptions and
   Handbook packages, running blind probes on risky placement/route boundaries
   per
   [Check selection from requests](../../../../knowledge-base/plugins/knowledge-base/references/agents/selection-triggers.md#check-selection-from-requests)
   and
   [Handbook and Workflow selection triggers](maintain-skill.md#handbook-and-workflow-selection-triggers).
   Distinguish route defects (keep owner, fix route) from separate subjects.

Record a reviewable ownership/retrieval account (questions, candidate
coverage/gaps with pre-edit locations, rationale, expected/probed picks,
dispositions). Unexamined required decisions—or missing blind probes on genuine
ambiguity—leave fit unresolved (at most provisional). Surface only
decision-relevant conclusions and unresolved fit in assessment-only replies
([Assessment report](assess-and-design.md#assessment-report)).

Split a general principle from a domain-, product-, or platform-specific
mapping only when each has distinct canonical responsibility, independent
reading need, independent `When to update` trigger, and standalone substance
(specialized leaf carries brief local premise + inline link). Merge when
pre-edit `Scope`s and needs share one responsibility with competing authority;
keep distinct responsibilities or lifecycles separate even when co-selected.

## Knowledge document preface

Start every `knowledge/**/*.md` file (including `knowledge/index.md`) with:

```markdown
# Descriptive title

## Scope

One cohesive prose paragraph.

## When to update

One cohesive prose paragraph.
```

- **Scope:** One cohesive paragraph positively stating ownership boundary,
  purpose, and detail level, with minimal qualification only for real
  ambiguity; omit neighbor, heading, topic, or TOC inventories.
- **When to update:** One cohesive paragraph naming observable maintenance
  triggers (source, behavior, policy, or coverage changes), distinct from
  reading tasks; omit vague phrases ("update as needed") and editing steps.

## Catalog fields

Maintenance metadata only, never runtime selection.

- **File Path:** Plugin-root-relative link text, catalog-relative target from
  `knowledge/index.md`, pointing directly to one existing leaf listed once.
- **Knowledge Type:** Classify `time-sensitive` vs. `evergreen` by whether
  ordinary external-state evolution (implementations, rules, policies,
  standards, data, capabilities, environments, consensus) could invalidate
  substantive claims while `Scope` stays fixed (`yes` → `time-sensitive`, `no`
  → `evergreen`; evergreen still updates when principles, mechanisms, evidence,
  or `Scope` change). Classify claims, not subjects (a version-lookup method
  can be `evergreen`). Source-index question-to-source mappings and links are
  substantive claims (`time-sensitive` when sources can move or expire);
  canonical concept names or selective on-demand links inside an `evergreen`
  leaf keep it `evergreen` when its own claims stay durable.

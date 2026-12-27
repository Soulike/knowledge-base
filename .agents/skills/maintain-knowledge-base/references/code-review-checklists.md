# Maintain code-review checklists

Use this reference when authoring, updating, or reviewing the built-in
Implementation domain checklists under
[references/code-review/checklists/](../../../../knowledge-base/plugins/knowledge-base/references/code-review/checklists/).

Delegate general diagnostic-cue authoring craft one-way to
[Write Skill instructions](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#write-skill-instructions),
and delegate the runtime Discovery/Verification three-section consumption
contract one-way to
[Implementation: Checklist selection](../../../../knowledge-base/plugins/knowledge-base/references/code-review/stages/implementation.md#checklist-selection-paths)
without restating either here.

## Keep the three-section boundary non-overlapping

Preserve each checklist's three sections—`What to inspect`, `Defect signals`,
and `Severity calibration`—so every section owns only review-specific work that
authoritative Knowledge, Handbooks, and Workflow Skills routed through `ask-kb`
do not own:

- **`What to inspect`:** State review baselines, evidence lookups, and
  comparison actions required before judging a surface (such as target
  platform, builder, or base-image defaults; comparison-base contracts and
  ADRs; sibling or downstream test suites and static gates; or diff-level
  cross-checks). Keep domain mechanism and syntax catalogs in canonical
  Knowledge rather than listing them here.
- **`Defect signals`:** For domains already covered by canonical Knowledge, a
  Handbook, or a Workflow Skill routed through `ask-kb`, keep each checklist
  entry to a brief symptom or red-flag cue—do not restate rule prose,
  multi-step decision matrices, parameter lists, or exemption tables owned
  there, and do not build a parallel Knowledge link directory inside
  checklists. For a domain not yet covered by canonical Knowledge, keep concise
  self-contained cues and slim them down once canonical Knowledge is added
  (routing newly discovered durable domain invariants through the back-port
  rule below).
- **`Severity calibration`:** Define review-exclusive `High`, `Medium`, and
  `Low` blocking floors, explicit zero-finding exemptions, and review
  remediation-evidence or finding-aggregation rules.

## Back-port orphaned domain facts to Knowledge

When a review case exposes a durable domain invariant or failure mode that
belongs to subject understanding rather than review-only inspection or grading,
add it to its canonical Knowledge owner first via
[Maintain Knowledge](maintain-knowledge.md) and retain only the concise
red-flag cue and severity boundary in the checklist.

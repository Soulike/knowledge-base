# Maintain code-review checklists

Applies to built-in checklists under
[`references/code-review/checklists/`](../../../../knowledge-base/plugins/knowledge-base/references/code-review/checklists/).
Delegate cue craft one-way to
[Write Skill instructions](../../../../knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md#write-skill-instructions)
and runtime Discovery/Verification rules one-way to
[Semantic domain checklist selection](../../../../knowledge-base/plugins/knowledge-base/references/code-review/checklist-selection.md#selection-and-application-rules).

## Keep the three-section boundary non-overlapping

Restrict each checklist's three sections to review-only work outside Knowledge,
Handbooks, and Workflow Skills routed through `ask-kb`:

- **`What to inspect`:** Review baselines, evidence lookups, and diff
  cross-checks needed before judging a surface (platform/builder/base-image
  defaults, comparison-base contracts/ADRs, sibling/downstream test suites and
  static gates); keep mechanism and syntax catalogs in Knowledge.
- **`Defect signals`:** Brief symptom/red-flag cues where Knowledge, Handbooks,
  or Workflows cover the domain—omitting rule prose, decision matrices,
  parameter/exemption tables, and parallel Knowledge link directories. Keep
  concise self-contained cues for uncovered domains and slim once canonical
  Knowledge lands.
- **`Severity calibration`:** Review-exclusive `High`/`Medium`/`Low` blocking
  floors, explicit zero-finding exemptions, and remediation-evidence or
  finding-aggregation rules.

## Back-port orphaned domain facts to Knowledge

When review exposes a durable domain invariant or failure mode belonging to
subject understanding rather than review-only inspection or grading, add it to
its canonical Knowledge owner first via
[Maintain Knowledge](maintain-knowledge.md) and keep only the concise red-flag
cue and severity boundary here.

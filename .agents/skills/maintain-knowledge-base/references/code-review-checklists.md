# Maintain code-review checklists

Use this reference when authoring, updating, or reviewing the built-in Pass 3
domain checklists under
[references/code-review/checklists/](../../../../knowledge-base/plugins/knowledge-base/references/code-review/checklists/).

## Keep the three-section boundary non-overlapping

Preserve each checklist's three sections—`What to inspect`, `Defect signals`,
and `Severity calibration`—so every section owns only review-specific work that
authoritative Knowledge, Handbooks, and Workflow Skills do not own:

- **`What to inspect`:** State review baselines, evidence lookups, and
  comparison actions required before judging a surface (such as target
  platform, builder, or base-image defaults; comparison-base contracts and
  ADRs; sibling or downstream test suites and static gates; or diff-level
  cross-checks). Keep domain mechanism and syntax catalogs in authoritative
  Knowledge rather than listing them here.
- **`Defect signals`:** Use concise, concrete failure-mode cues to aid Pass 3a
  recall, judged against authoritative positive standards loaded through
  `ask-kb` and applicable Skills rather than making the cues an exhaustive
  definition of quality. When authoritative Knowledge, a Handbook, or a
  Workflow Skill already owns a domain rule, keep the checklist entry to a
  brief symptom or red-flag cue—do not restate rule prose, multi-step decision
  matrices, parameter lists, or exemption tables owned elsewhere, and do not
  build a parallel Knowledge link directory inside checklists. For a domain not
  yet covered by canonical Knowledge, keep concise self-contained cues and slim
  them down once canonical Knowledge is added (for new durable domain
  invariants or failure modes, follow the back-port rule below).
- **`Severity calibration`:** Define review-exclusive `High`, `Medium`, and
  `Low` blocking floors, explicit zero-finding exemptions, and review
  remediation-evidence or finding-aggregation rules.

## Back-port orphaned domain facts to Knowledge

When a review case exposes a durable domain invariant or failure mode that
belongs to subject understanding rather than review-only inspection or grading,
add it to its canonical Knowledge owner first via
[Maintain Knowledge](maintain-knowledge.md) and retain only the concise
red-flag cue and severity boundary in the checklist.

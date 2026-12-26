# Audit and refactor Agent guidance

Use this procedure when selected by
[Model the artifact and select the path](../SKILL.md#model-the-artifact-and-select-the-path)
to audit or refactor existing Agent guidance.

## Inspect the full consumption graph

1. Read the complete target rather than isolated sections, together with every
   coupled artifact:
   - For **Skills**, inspect `SKILL.md`, all Skill-local and shared references,
     sub-agents or prompt manifests if present, and descriptions of sibling
     Skills that could compete on selection.
   - For **`AGENTS.md` / `CLAUDE.md` and prompts**, inspect the entire
     instruction chain from repository root to deepest working directory, all
     pointed-at references, and any observed routing misses or Agent failure
     reports.
   - For **disclosed Agent references**, check whether each consuming Skill
     step or instruction pointer supplies the necessary context and selects the
     reference before readers need it.
2. Measure actual UTF-8 byte sizes (`wc -c` or equivalent) for every Skill
   entrypoint, referenced file, and cumulative `AGENTS.md` chain against
   [Client limits overview](../../../knowledge/agents/client-document-size-limits.md#client-limits-overview).
3. Establish whether the request is assessment-only (read-only findings) or an
   authorized revision within agreed findings.

## Diagnose defects in priority order

Evaluate the target across four axes—deletion first, then correctness, then
triggers and behavioral reliability, then size and disclosure:

1. **Delete stale sediment, no-ops, and redundant caches.**
   - Identify obsolete rules, edit-history patches, duplicated authority across
     files, and unnecessary hardcoding—such as self-describing runtime input
     fields or internal limits, private implementation paths, concrete host or
     engine tool/subagent names, or facts cheaply inspected from `package.json`,
     configs, directory layout, or CLI `--help`—retaining concrete specifics
     only when omitting them leaves the Agent without enough information to
     perform the work or avoid a recurring pitfall.
   - Remove references no current step or pointer selects.
2. **Correct factual claims and authority boundaries.**
   - Verify every command, path, schema constraint, environment assumption, and
     precedence rule against its current workspace or runtime authority,
     classifying each as **Keep**, **Correct**, **Delete**, or **Unverified**
     per
     [Establish authority and evidence](../../../knowledge/documentation/maintained-document-quality.md#establish-authority-and-evidence).
   - Test every hardcoded peer name, external Skill or plugin, host-specific
     tool or subagent name, and schema assumption for necessity: remove any
     coupling not required to execute this artifact's own contract.
3. **Diagnose triggers, hierarchy, and behavioral traps.**
   - Audit Skill descriptions, internal conditions, and context pointers against
     [Design selection triggers](../../../references/agents/selection-triggers.md)
     for vague `"when relevant"` phrasing, late-discovered conditions,
     false-positive overlap with adjacent Skills, and missed triggers on
     natural user requests.
   - Audit execution instructions—including project instructions and Agent
     prompts—by reading (if not already loaded) and applying
     [Write Skill instructions](../../../references/agents/skill-authoring.md#write-skill-instructions)
     and
     [Keep revisions coherent](../../../knowledge/documentation/maintained-document-quality.md#keep-revisions-coherent)
     for unstated prerequisites, scattered conditions that force assembly across
     sections, consequential actions lacking observable postcondition checks,
     fuzzy completion gates that tempt premature skipping, bare prohibitions or
     named deprecated behaviors that prime unwanted patterns, and
     revision-contrast residue carried over from prior edits or reviews.
   - Explicitly audit procedural executability and failure/recovery
     proportionality across Skills, project instructions, and Agent prompts
     using that canonical
     [Write Skill instructions](../../../references/agents/skill-authoring.md#write-skill-instructions)
     rubric: flag over-specified prose workflows or disproportionate recovery
     complexity that exceed reliable cross-turn Agent execution or step stakes,
     and plan simplification or executable enforcement while preserving
     required invariants.
4. **Resolve size pressure and split by responsibility.**
   - Flag any Skill entrypoint, reference, or cumulative `AGENTS.md` chain
     approaching or exceeding the thresholds in
     [Client limits overview](../../../knowledge/agents/client-document-size-limits.md#client-limits-overview)
     (including fallback-model output caps when relevant).
   - Plan progressive disclosure or responsibility splits (by branch, sequence
     with distinct completion boundaries, or independent topic) rather than
     silently deleting edge cases, failure rules, or completion gates to fit.

## Plan structural refactoring and apply

1. Establish the structural judgment for the complete resulting bundle or
   instruction chain using
   [Keep revisions coherent](../../../knowledge/documentation/maintained-document-quality.md#keep-revisions-coherent)
   before editing (state it briefly in a work update for authorized revisions;
   for assessment-only work, surface it when a structural defect or constraint
   shapes the plan).
2. Branch by task authority:
   - For **assessment-only** requests, finish the four-axis diagnosis
     internally and stop with a concise, decision-first report per
     [Verify and complete](../SKILL.md#verify-and-complete)—leading with
     verdict, decisions needed, and material findings with evidence and
     proposed actions, and including byte measurements, trigger/structural
     details, or inspection limits only where they expose a defect, constraint,
     non-obvious choice, or confidence gap.
   - For **authorized revisions**, resolve required project choices first, then
     apply deletions, corrections, trigger refinements, progressive disclosure,
     and splits coherently across the affected bundle/chain and reconcile every
     pointer, link, manifest, and consumer.
3. Return to [Verify and complete](../SKILL.md#verify-and-complete) to verify
   original-to-final preservation (no lost invariants or weakened edge cases),
   final byte sizes, composed suitability, warranted probes, and deterministic
   checks.

# Documentation and Agent guidance checklist

Review maintained docs, specs, domain records, commentary, and Agent
instructions.

## What to inspect

- **Authorities, routes, and budgets:** Cross-check commands, flags, paths,
  schemas, defaults, tool contracts, examples, and API/runtime/protocol/OS/
  platform claims against code, config, glossaries, ADRs, and primary sources;
  verify links, anchors, routes, and single-source owners. For Agent guidance
  (Skills, `AGENTS.md`/`CLAUDE.md`, checklists, `*.agent.md`, prompts,
  references), check per-file UTF-8 ceilings and **aggregate routine mandatory
  reading footprint** (entrypoint + unconditional local/shared references and
  subject docs).
- **Necessity, continuity, density, and ownership:** Read scoped sections
  fresh; compare `-`/`+` lines for revision-contrast echoes, stacked
  qualifications, and additive restatements. Verify frontier-model necessity,
  prerequisite-calibrated density, coarse ceremony-free workflow structure, and
  [layered single ownership](../../../knowledge/documentation/maintained-document-quality.md#layered-single-ownership-and-concise-premises).

## Defect signals

- **Guardrail inversion:** Quality framed via prohibitions/closed exemptions,
  or sweeping negative carve-outs discouraging primary duties.
- **Factual, platform, link, and record drift:** Contradictions with code,
  config, glossaries, or ADRs; stale/over-generalized API/runtime/protocol/OS/
  platform claims; stale docs after interface changes; broken links/anchors/
  routes; drifting copies; rollout/history notes in live docs.
- **Revision-contrast residue and priming negations:** Contrastive/temporal
  echoes (`instead of`, `previously`/`formerly`, `"不是…而是…"`, `"不再…"`,
  `"此前/改为…"`) of superseded prose or review defenses; contradictory late
  caveats; bare prohibitions or deprecated-behavior names priming unwanted
  patterns without a justified guardrail.
- **Unnecessary artifacts, cross-layer duplication, caches, and filler:**
  Skills, references, docs, or sections lacking value beyond frontier-model
  defaults; single-consumer references in shared dirs; paraphrased upstream or
  co-selected rules lacking a brief premise + inline link; volatile caches
  (trees, scripts, defaults, path/step lists, symbols); snapshots as fixed
  rules; textbook/official-doc paraphrase; research bibliographies lacking
  lookup/traceability value; additive restatements or filler.
- **Footprint, trigger, budget, and hardcoding traps:** Bloated routine
  mandatory reading (unconditional platform, fallback, multi-target, or
  publication branches); UTF-8 ceiling breaches; overlapping, synonym-padded,
  or vague (`"when relevant"`) triggers; missing, unverifiable, or conflicting
  stopping/completion gates; no-op instructions; scattered prerequisites;
  unnecessary runtime hardcoding (peer/external Skill names, live-catalog
  tool/subagent names, self-describing fields, internal limits, private paths
  outside hard contracts).
- **Procedural ceremony and over-specification:** Workflows with micro-stepped
  waterfalls, repeated completion echoes, sprawling templates, prose-only state
  taxonomies, cross-file invented status labels, nested branch matrices,
  cross-turn bookkeeping, or elaborate partial-salvage recovery on low-stakes
  paths; reference/subject docs with rigid recipes, approval choreography, or
  checklists where applicability, invariants, hard gates, and failure modes
  belong.
- **Low-value commentary:** Source comments merely restating syntax.

## Severity calibration

- **`High` (blocking):** Unsafe/security-compromising guidance, broken/bypassed
  mandatory safety/verification/enforcement gates, or unauthorized breaks to
  published doc or Agent-interface contracts.
- **`Medium` (blocking):** Every confirmed **Defect signals** item above
  (except non-misleading syntax comments), with concrete remediation:
  misrouting case (triggers); current text, `-` lines if present, and
  present-state rewrite (revision-contrast); routine footprint + conditional
  split (footprint); authoritative owner + brief premise and inline link
  (duplication); one aggregated `Medium` with deletion/tightening/selective
  link/consolidation (filler, textbook paraphrase, bibliographies); decoupled
  rewrite (hardcoding); simpler coarse-phase/observable-gate/fail-closed/
  tool-backed flow or applicability/invariant/gate/failure-mode form
  (ceremony/over-specification).
- **`Low` (optional):** Isolated minor wording/formatting polish on accurate,
  coherent, concise, decoupled, within-budget prose, or non-misleading syntax
  comments; all confirmed signals above stay at least `Medium`.

# Documentation and Agent guidance checklist

Evaluate maintained docs, knowledge articles, domain records, specs, source
commentary, and Agent-facing instructions for factual accuracy, current-state
clarity, trigger precision, and sustainable maintenance boundaries.

## What to inspect

- **Authoritative sources, routes, and budgets:** Cross-check documented
  commands, flags, inputs, paths, schemas, defaults, tool contracts, examples,
  and stated API/language/runtime/protocol/OS/platform semantics against the
  candidate revision, comparison-base code/config, glossaries (`GLOSSARY.md`),
  accepted ADRs (`docs/adr/`), and authoritative external primary sources
  (specs, official docs, changelogs). Verify relative links, anchors, reading
  routes, and single-source owners. For Skills (`SKILL.md`), repo instructions
  (`AGENTS.md`/`CLAUDE.md`), checklists, `*.agent.md`, and prompts, measure
  UTF-8 byte lengths directly against repository and target-client ceilings
  rather than estimating from line count.
- **Fresh-reader continuity:** Read complete modified sections and commentary
  without edit history, comparing `-` against `+` diff lines for
  superseded-concept echoes.

## Defect signals

- **Factual, platform, link, and domain-record drift:** Contradictions with
  code/config/glossaries/ADRs; outdated, wrong, or over-generalized external
  API, runtime, protocol, OS, or platform semantics; behavioral/interface
  changes leaving docs stale; broken relative links, anchors, or routes;
  drifting copies; or rollout/history notes leaking into reference docs.
- **Revision-contrast residue and priming negations (two-step check):**
  1. **Triggers (non-exhaustive cues, never mechanical bans):** Scrutinize
     added/edited maintained docs, commentary, and Agent instructions with
     contrastive or temporal phrasing—English `not X, but/rather Y`,
     `X, not Y`, `instead of`, `rather than`, `no longer`,
     `previously`/`formerly`, or language equivalents (e.g., Chinese
     `"不是…而是…"`, `"不要…而要…"`, `"不再…"`, `"此前/改为…"`)—or new
     negations, caveats, or disclaimers echoing `-` diff lines or review-thread
     defenses.
  2. **Fresh-reader semantic check** per
     [Design for reader use](../../../knowledge/documentation/maintained-document-quality.md#design-for-reader-use),
     [Keep revisions coherent](../../../knowledge/documentation/maintained-document-quality.md#keep-revisions-coherent),
     and
     [Write Skill instructions](../../agents/skill-authoring.md#write-skill-instructions):
     - **Defect** when the negated item exists only in superseded text, prior
       drafts, or review history; late caveats contradict or dilute earlier
       prose; or a bare prohibition/deprecated-behavior mention primes unwanted
       patterns without a justified hard guardrail and positive alternative.
     - **Pass with zero comments** when the contrast protects a hard safety,
       correctness, or irreversible-effect guardrail; counters a widespread
       external misconception or default assumption; pairs matching and
       non-matching examples for a real boundary ambiguity; or belongs to a
       change-oriented form (changelogs, release notes, migration guides,
       deprecation notices, ADRs).
- **Agent trigger, disclosure, budget, and hardcoding traps:** Overlapping,
  synonym-padded, or vague (`"when relevant"`) selection triggers with a
  concrete misrouting scenario; missing, unverifiable, or contradictory
  completion criteria, stopping rules, or guardrail prose; measured UTF-8
  byte-budget violations; scattered interdependent prerequisites; or hardcoded
  runtime specifics failing the **necessity test**—retain a concrete peer name,
  external Skill/plugin, host/engine built-in tool or subagent name, input
  schema field, internal limit, or private implementation path only when
  omitting it leaves the Agent unable to perform the task or satisfy a hard
  contract (explicit routing/handoff target, required contract entrypoint,
  owning tool/interface contract definition where schema syntax cannot express
  the constraint mechanically, or non-obvious pitfall); flag peer names in
  exclusion prose, optional ambient Skills/plugins, live-catalog host/engine
  tool or subagent names, and secondary prose restating self-describing inputs,
  internal limits, or private paths outside the owning contract definition.
- **Low-value commentary:** Comments merely restating syntax instead of
  non-obvious invariants.

## Severity calibration

- **`High` (blocking):** Confirmed defects directing unsafe or
  security-compromising actions, breaking or bypassing a mandatory safety/
  verification/enforcement gate, or breaking published external doc or
  Agent-interface contracts without authorization.
- **`Medium` (blocking):**
  - Verified factual errors, outdated or over-generalized API/runtime/platform
    semantics, misleading technical advice, stale docs after behavioral or
    interface changes, or code/config/glossary/ADR contradictions.
  - Broken relative links, heading anchors, or reading/selection routes.
  - Concrete selection-trigger blind spots/overlaps (name the misrouting
    scenario), missing or contradictory completion/stopping rules, measured
    UTF-8 byte-budget violations, or scattered prerequisites.
  - Confirmed revision-contrast residue, leaked edit/review context,
    contradictory late caveats, or priming negations (cite the passage, echoed
    `-` lines, and a current-state rewrite).
  - Confirmed unnecessary hardcoding or coupling failing the necessity test
    outside the owning contract definition (cite the passage and a
    principle-first decoupled rewrite; a design spec or issue describing peer
    division of labor, runtime setup, or payload layout for human reviewers
    does not authorize hardcoding those details into runtime instructions).
- **`Low` (optional):** Phrasing, formatting, or readability polish on already
  accurate, coherent, decoupled, within-budget prose, or non-misleading
  syntax-restating comments. Confirmed factual inaccuracies, revision-contrast
  residue, priming negations, and guidance coupling or drift traps remain at
  least `Medium`.

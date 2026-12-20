# Documentation and Agent guidance checklist

Evaluate maintained human documentation, domain records, source commentary, and
Agent-facing instructions for factual accuracy against authoritative workspace
sources, current-state prose clarity, trigger precision, and sustainable
maintenance boundaries.

## Focus areas

- **Factual accuracy and contract alignment:** Cross-check documented
  commands, flags, inputs, file paths, schemas, defaults, tool contracts, and
  examples directly against the proposed revision. Flag stale docs, missing
  updates owed by behavioral or interface changes, broken relative links or
  heading anchors, and hand-maintained copies that drift from their single
  source of truth.
- **Domain language and ADR coherence:** Check consistency with canonical
  glossary terms (such as `GLOSSARY.md`) and accepted architectural decision
  records (such as `docs/adr/`). Surface undocumented conflicts with accepted
  ADRs, silent redefinitions of domain terms, or historical/rollout notes
  leaking into current-state reference docs.
- **Current-state prose and revision-contrast hygiene:** Apply this two-step
  check equally across all maintained documentation, source commentary, and
  Agent-facing instructions:
  1. **Inspection triggers (non-exhaustive cues, never mechanical bans):**
     Inspect added or edited passages closely when they contain contrastive or
     temporal phrasing—such as English `not X, but/rather Y`, `X, not Y`,
     `instead of`, `rather than`, `no longer`, or `previously`/`formerly`, and
     equivalent constructions in the document's language (such as Chinese
     `"不是…而是…"`, `"不要…而要…"`, `"不再…"`, or `"此前/改为…"`)—or when a
     diff `-`/`+` check shows newly added negations, caveats, or disclaimers
     echoing superseded concepts just removed in `-` lines or restating
     review-thread defenses.
  2. **Fresh-reader semantic verification:** Test each triggered passage
     against a fresh reader without edit history per
     [Design for reader use](../../../knowledge/documentation/maintained-document-quality.md#design-for-reader-use),
     [Keep revisions coherent](../../../knowledge/documentation/maintained-document-quality.md#keep-revisions-coherent),
     and
     [Write Skill instructions](../../agents/skill-authoring.md#write-skill-instructions):
     - **Pass with zero comments** when the contrast or prohibition protects a
       hard safety, correctness, or irreversible-effect guardrail; counters a
       widespread external misconception or default assumption; pairs matching
       and non-matching examples to resolve a real boundary ambiguity; or
       belongs to a change-oriented document form (changelogs, release notes,
       migration guides, deprecation notices, architectural decision records).
     - **Flag as a defect** when the negated item exists only in superseded
       text, prior drafts, or conversation/review history; when late caveats
       contradict or dilute unchanged earlier prose; or when an instruction
       relies on a bare prohibition or names deprecated behavior in a way that
       primes unwanted patterns without a justified hard guardrail and positive
       alternative.
- **Agent Skills, repository instructions, and prompts:** Evaluate Skill
  bundles (`SKILL.md`), repository instructions (`AGENTS.md`/`CLAUDE.md`),
  review checklists, custom agent profiles (`*.agent.md`), and workflow/system
  prompts for:
  - Crisp, non-overlapping selection triggers (`description` and internal
    routing conditions) anchored on earliest observable cues rather than
    synonym lists or vague "when relevant" wording.
  - Clean information hierarchy and progressive disclosure without sprawl,
    duplication, or no-ops.
  - Appropriate length and context-window discipline (avoiding bloated Skill
    files, references, or instruction chains relative to repository or client
    budgets).
  - Verifiable completion criteria, stopping rules, and synchronization with
    enforced runtime guardrails or hooks.
  - **Principle-first guidance and anti-hardcoding:** Prefer goals, principles,
    and hard contract invariants that let the executing Agent adapt to its live
    environment and inputs over hardcoded runtime specifics. Apply one
    necessity test to every hardcoded peer name, external Skill or plugin, host
    or engine built-in tool or subagent name, input schema field or internal
    limit, and private implementation path: flag it unless omitting it would
    leave the Agent without enough information to perform the task or satisfy a
    hard contract (such as an explicit routing or handoff target, a required
    contract entrypoint, an owning tool or interface contract definition whose
    schema syntax cannot express a constraint mechanically, or a non-obvious
    pitfall).
- **Reader suitability and commentary value:** Spot scattered rules readers
  must assemble from multiple locations, or code comments that merely restate
  syntax instead of clarifying non-obvious invariants or constraints.

## Evidence and verification bar

- Cite both the documentation/guidance passage and the authoritative code,
  config, ADR, or glossary source it contradicts (or the changed public
  behavior whose corresponding maintained document was left outdated).
- Apply the same blocking bar across all maintained documentation, source
  commentary, and Agent-facing instructions: grade confirmed revision-contrast
  residue, leaked edit or review context, contradictory late caveats, or
  priming negations uniformly as **`Medium` (blocking)**, citing the passage
  (and any echoed `-` diff lines or review phrasing) together with a direct
  current-state rewrite.
- Grade unnecessary hardcoding and coupling in Agent instructions, Skills, and
  workflow prompts—concrete peer names in exclusion text, optional ambient
  Skills or plugins, concrete host or engine built-in tool or subagent names
  when the Agent can choose from its live runtime catalog, or secondary prose
  restating self-describing runtime inputs, internal limits, or private
  implementation paths—uniformly as **`Medium` (blocking)**, citing the passage
  together with a principle-first decoupled rewrite. Before flagging, confirm
  the hardcoded detail is neither strictly necessary to perform the task nor
  the owning tool or interface contract definition itself. A system-level design
  specification or issue describing peer division of labor, runtime setup, or
  payload layout for human reviewers does not authorize hardcoding those details
  into one component's runtime instructions.
- Measure document size or budget violations directly when raising size
  findings, and specify the concrete misrouting scenario when flagging
  overlapping or weak selection triggers.
- Avoid nitpicking prose style when meaning, accuracy, discoverability, and
  current-state presentation are sound; confirmed revision-contrast residue,
  leaked review context, priming negations, and guidance decoupling or drift
  traps are maintainability and comprehension defects rather than prose-style
  nitpicks.

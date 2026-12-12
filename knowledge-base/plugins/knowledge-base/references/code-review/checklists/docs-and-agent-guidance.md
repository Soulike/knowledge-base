# Documentation and Agent guidance checklist

Evaluate maintained human documentation, domain records, and Agent-facing
instructions for factual accuracy against authoritative workspace sources,
structural clarity, trigger precision, and sustainable maintenance boundaries.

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
- **Agent Skills, repository instructions, and prompts:** Evaluate Skill
  bundles (`SKILL.md`), repository instructions (`AGENTS.md`/`CLAUDE.md`),
  review checklists, custom agent profiles (`*.agent.md`), and workflow/system
  prompts for:
  - Crisp, non-overlapping selection triggers (`description` and internal
    routing conditions) anchored on earliest observable cues rather than
    synonym lists or vague "when relevant" wording.
  - Clean information hierarchy and progressive disclosure without sprawl,
    duplication, no-ops, or bare negations lacking positive target behavior.
  - Appropriate length and context-window discipline (avoiding bloated Skill
    files, references, or instruction chains relative to repository or client
    budgets).
  - Verifiable completion criteria, stopping rules, and synchronization with
    enforced runtime guardrails or hooks.
- **Reader suitability and commentary value:** Spot scattered rules readers
  must assemble from multiple locations, contradictory qualifications added at
  the end of a file, or code comments that merely restate syntax instead of
  clarifying non-obvious invariants or constraints.

## Evidence and verification bar

- Cite both the documentation/guidance passage and the authoritative code,
  config, ADR, or glossary source it contradicts (or the changed public
  behavior whose corresponding maintained document was left outdated).
- Measure document size or budget violations directly when raising size
  findings, and specify the concrete misrouting scenario when flagging
  overlapping or weak selection triggers.
- Avoid nitpicking prose style when meaning, accuracy, and discoverability
  are sound.

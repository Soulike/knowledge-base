# Documentation and Agent guidance checklist

Evaluate maintained human documentation, knowledge articles, domain records,
specifications, source commentary, and Agent-facing instructions for factual
accuracy against authoritative sources, current-state clarity, trigger
precision, and sustainable maintenance boundaries.

## What to inspect

- **Workspace and external technical authorities:** Cross-check documented
  commands, flags, inputs, paths, schemas, defaults, tool contracts, code
  examples, and stated API, language, runtime, protocol, OS, or platform
  semantics directly against the proposed revision, comparison-base code and
  configuration, and authoritative external primary sources (specifications,
  official docs, changelogs). Inspect maintained docs, canonical glossaries
  (such as `GLOSSARY.md`), and accepted architectural decision records (such as
  `docs/adr/`) affected by behavioral or interface changes in the diff.
- **Links, routes, and single-source owners:** Verify relative Markdown links,
  heading anchors, reading and selection routes, and derived summaries against
  their authoritative source of truth.
- **Agent guidance bundles and UTF-8 byte budgets:** Inspect Agent Skills
  (`SKILL.md`), repository instructions (`AGENTS.md`/`CLAUDE.md`), review
  checklists, custom agent profiles (`*.agent.md`), and workflow or system
  prompts for selection triggers (`description` and internal routing
  conditions), progressive-disclosure hierarchy, completion criteria, stopping
  rules, and synchronization with enforced runtime guardrails or hooks. Measure
  UTF-8 byte lengths directly against repository and target-client ceilings
  (per-file read limits, Skill injection caps, and aggregate instruction-chain
  budgets) rather than estimating from line count.
- **Principle-first decoupling and necessity boundary:** Prefer goals,
  principles, and hard contract invariants that let executing Agents adapt to
  their live environment and inputs. Inspect every concrete peer name, external
  Skill or plugin, host or engine built-in tool or subagent name, input schema
  field, internal limit, or private implementation path named in Agent
  instructions, Skills, or workflow prompts against one necessity test: retain
  it only when omitting it leaves the Agent without enough information to
  perform the task or satisfy a hard contract (an explicit routing or handoff
  target, a required contract entrypoint, an owning tool or interface contract
  definition whose schema syntax cannot express a constraint mechanically, or a
  non-obvious pitfall).
- **Fresh-reader continuity and diff echo:** Read complete modified sections
  and source commentary as a fresh reader without edit or conversation history,
  comparing removed `-` diff lines against added `+` lines to catch
  superseded-concept echoes.

## Defect signals

- **Factual, platform, and contract inaccuracies:** Documented usage or
  examples contradicting code or configs; external API, protocol, runtime, OS,
  or platform semantics that are outdated, factually wrong, or over-generalized
  without real conditions or exceptions; stale docs omitted from behavioral or
  interface changes; broken relative links, heading anchors, or reading routes;
  and hand-maintained copies drifting from their authoritative owner.
- **Domain-language and ADR drift:** Undocumented conflicts with accepted ADRs,
  silent redefinitions of canonical glossary terms, or historical/rollout notes
  leaking into current-state reference docs.
- **Revision-contrast residue and priming negations (two-step check):**
  1. **Inspection triggers (non-exhaustive cues, never mechanical bans):**
     Scrutinize added or edited passages across maintained documentation,
     source commentary, and Agent-facing instructions containing contrastive or
     temporal phrasing—such as English `not X, but/rather Y`, `X, not Y`,
     `instead of`, `rather than`, `no longer`, or `previously`/`formerly`, and
     equivalent constructions in the document's language (such as Chinese
     `"不是…而是…"`, `"不要…而要…"`, `"不再…"`, or `"此前/改为…"`)—or newly
     added negations, caveats, or disclaimers echoing concepts removed in `-`
     diff lines or restating review-thread defenses.
  2. **Fresh-reader semantic verification:** Test each triggered passage
     against a fresh reader without edit history per
     [Design for reader use](../../../knowledge/documentation/maintained-document-quality.md#design-for-reader-use),
     [Keep revisions coherent](../../../knowledge/documentation/maintained-document-quality.md#keep-revisions-coherent),
     and
     [Write Skill instructions](../../agents/skill-authoring.md#write-skill-instructions):
     - **Record as a defect** when the negated item exists only in superseded
       text, prior drafts, or conversation/review history; when late caveats
       contradict or dilute unchanged earlier prose; or when an instruction
       relies on a bare prohibition or names deprecated behavior in a way that
       primes unwanted patterns without a justified hard guardrail and positive
       alternative.
     - **Pass with zero comments** when the contrast or prohibition protects a
       hard safety, correctness, or irreversible-effect guardrail; counters a
       widespread external misconception or default assumption; pairs matching
       and non-matching examples to resolve a real boundary ambiguity; or
       belongs to a change-oriented document form (changelogs, release notes,
       migration guides, deprecation notices, architectural decision records).
- **Agent trigger, disclosure, budget, and coupling traps:** Overlapping,
  synonym-padded, or vague (`"when relevant"`) selection triggers with a
  concrete misrouting scenario; missing, unverifiable, or bypassed completion
  criteria or stopping rules; runtime guardrails contradicted by prose;
  measured UTF-8 byte-ceiling violations; scattered interdependent rules
  readers must assemble from multiple locations; and hardcoded peer names in
  exclusion prose, optional ambient Skills or plugins, concrete host or engine
  built-in tool or subagent names choosable from the live catalog, or secondary
  prose restating self-describing inputs, internal limits, or private
  implementation paths that fail the necessity test outside the owning contract
  definition.
- **Low-value commentary:** Code comments that merely restate syntax instead of
  clarifying non-obvious invariants or constraints.

## Severity calibration

- **`High` (blocking):** Confirmed defects directing unsafe, destructive, or
  security-compromising actions; faulty routing or stopping rules breaking or
  bypassing a mandatory safety, verification, or enforcement gate; or
  unauthorized breaking changes to published external documentation or
  Agent-interface contracts.
- **`Medium` (blocking):**
  - Verified factual errors, outdated API, runtime, or platform semantics,
    misleading or over-generalized technical guidance, or contradictions with
    code, configuration, glossaries, or accepted ADRs (including behavioral or
    interface changes leaving maintained documentation stale).
  - Broken relative links, heading anchors, or reading and selection routes.
  - Concrete selection-trigger blind spots or overlaps (specify the realistic
    misrouting scenario), missing or contradictory completion criteria or
    stopping rules, measured UTF-8 byte-budget or instruction-chain ceiling
    violations, or scattered interdependent prerequisites.
  - Confirmed revision-contrast residue, leaked edit or review context,
    contradictory late caveats, or priming negations across any maintained
    documentation, source commentary, or Agent-facing instruction (cite the
    passage, any echoed `-` diff lines, and a direct current-state rewrite).
  - Confirmed unnecessary hardcoding and coupling in Agent instructions,
    Skills, or workflow prompts failing the necessity test outside the owning
    contract definition (cite the passage and a principle-first decoupled
    rewrite; a system-level design specification or issue describing peer
    division of labor, runtime setup, or payload layout for human reviewers
    does not authorize hardcoding those details into runtime instructions).
- **`Low` (optional):** Phrasing, formatting, or readability improvements on
  prose whose factual accuracy, platform semantics, discoverability,
  current-state coherence, decoupling, and byte budgets are already sound, or
  non-misleading code comments that merely restate syntax. Confirmed factual
  inaccuracies, revision-contrast residue, leaked review context, priming
  negations, and guidance decoupling or drift traps are maintainability and
  comprehension defects graded at least `Medium`.

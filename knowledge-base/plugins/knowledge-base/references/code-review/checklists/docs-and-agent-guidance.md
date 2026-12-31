# Documentation and Agent guidance checklist

Evaluate maintained docs, knowledge articles, domain records, specs, source
commentary, and Agent-facing instructions for factual accuracy, current-state
clarity, trigger precision, runtime executability, and sustainable maintenance
boundaries.

## What to inspect

- **Authoritative sources, routes, and budgets:** Cross-check commands, flags,
  inputs, paths, schemas, defaults, tool contracts, examples, and API/runtime/
  protocol/OS/platform semantics against the inspected revision and the active
  review mode's authoritative code, config, glossaries, ADRs, and external
  primary sources. Verify relative links, anchors, reading routes, and
  single-source owners. For Skills (`SKILL.md`), repo instructions
  (`AGENTS.md`/`CLAUDE.md`), checklists, `*.agent.md`, prompts, and disclosed
  references, measure UTF-8 byte lengths directly against repository and
  target-client ceilings.
- **Fresh-reader continuity and diff echoes:** Read complete scoped sections as
  a fresh reader without author or edit context; in change reviews, also
  compare `-` and `+` lines for revision-contrast echoes, stacked
  qualifications, and additive restatements. Verify independent reader
  justification for standalone docs/sections. For layered documentation, trace
  specialized claims to their concrete delta and any brief local premise with an
  inline link to the upstream owner; see
  [Layered single ownership and concise premises](../../../knowledge/documentation/maintained-document-quality.md#layered-single-ownership-and-concise-premises).

## Defect signals

- **Guardrail-over-principle inversion:** Authoring or principle guidance
  defining quality mainly through prohibitions or closed exemption lists, or
  sweeping negative carve-outs discouraging primary duties.
- **Factual, platform, link, and domain-record drift:** Contradictions with
  code, config, glossaries, or ADRs; outdated or over-generalized external API,
  runtime, protocol, OS, or platform semantics; behavioral/interface changes
  leaving docs stale; broken relative links, anchors, or reading routes;
  drifting copies; or rollout/history notes leaking into reference docs.
- **Revision-contrast residue and priming negations:** Contrastive or temporal
  phrasing (`instead of`, `previously`/`formerly`, or equivalents like
  `"不是…而是…"`, `"不再…"`, `"此前/改为…"`) echoing superseded prose or
  review-thread defenses, contradictory late caveats, or bare
  prohibitions/deprecated-behavior mentions priming unwanted patterns without a
  justified guardrail.
- **Unjustified docs, stale caches, snapshot specs, duplication, and filler:**
  Standalone docs or sections lacking independent reader value; unchecked prose
  caches of volatile directory trees, scripts, defaults, path/step lists, or
  symbol inventories owned in source/manifests; temporary snapshots prescribed
  as fixed requirements; restated rules owned elsewhere, including specialized
  layers copying co-selected or upstream general, cross-platform, or foundation
  invariants, decision gates, rationale, taxonomy, or examples; additive
  intra-document restatements or padded rewrites; or substantive/repeating
  low-signal filler.
- **Agent trigger, disclosure, budget, and hardcoding traps:** Overlapping,
  synonym-padded, or vague (`"when relevant"`) selection triggers; missing,
  unverifiable, or contradictory completion/stopping rules; verifiable no-op
  instructions; measured UTF-8 byte-budget violations; scattered prerequisites;
  or unnecessary runtime hardcoding (peer/external Skill names, live-catalog
  tool/subagent names, self-describing input fields, internal limits, or
  private paths not required by a hard contract).
- **Procedural over-specification in Agent workflows:** Multi-label prose-only
  state taxonomies, cross-file coupling to invented prose status names, deeply
  nested branch matrices, cross-turn prose bookkeeping, or elaborate
  partial-salvage/crash-recovery choreography on optional or low-stakes paths.
- **Low-value commentary:** Source comments merely restating syntax instead of
  non-obvious invariants.

## Severity calibration

- **`High` (blocking):** Confirmed defects directing unsafe or
  security-compromising actions, breaking or bypassing a mandatory safety/
  verification/enforcement gate, or breaking published external doc or
  Agent-interface contracts without authorization.
- **`Medium` (blocking):** Every confirmed defect under **Defect signals**
  above (except non-misleading syntax-restating comments). Ground each finding
  with its concrete remediation evidence: name the misrouting scenario for
  trigger overlaps; cite present text, corroborating `-` lines when applicable,
  and a current-state rewrite for revision-contrast residue; aggregate minor
  filler into one `Medium` finding with concrete deletion, linking, or
  consolidation; provide a principle-first decoupled rewrite for unnecessary
  hardcoding; and outline the simpler phase, invariant, observable-state,
  fail-closed, or tool-backed structure for procedural over-specification.
- **`Low` (optional):** Strictly reserved for a single isolated minor wording,
  formatting, or readability polish on already accurate, coherent, concise,
  decoupled, within-budget prose, or non-misleading syntax-restating comments.
  All confirmed defects in the categories above remain at least `Medium`.

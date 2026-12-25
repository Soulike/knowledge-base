# Documentation and Agent guidance checklist

Evaluate maintained docs, knowledge articles, domain records, specs, source
commentary, and Agent-facing instructions for factual accuracy, current-state
clarity, trigger precision, runtime executability, and sustainable maintenance
boundaries.

## What to inspect

- **Authoritative sources, routes, and budgets:** Cross-check commands, flags,
  inputs, paths, schemas, defaults, tool contracts, examples, and API/runtime/
  protocol/OS/platform semantics against the inspected revision and the
  entry flow's authoritative code/config, glossaries, ADRs, and authoritative
  external primary sources.
  Verify relative links, anchors, reading routes, and single-source owners. For
  Skills (`SKILL.md`), repo instructions (`AGENTS.md`/`CLAUDE.md`), checklists,
  `*.agent.md`, and prompts, measure UTF-8 byte lengths directly against
  repository and target-client ceilings.
- **Fresh-reader continuity and signal density:** Read complete scoped
  sections as a fresh reader; verify independent reader justification for
  standalone docs/sections and check for duplicated source caches or filler.

## Defect signals

- **Guardrail-over-principle inversion:** Guidance defines quality mainly by
  prohibitions or closed exemption lists, or a sweeping negative carve-out
  encourages silence or inaction over the primary duty. Check the positive
  standard and guardrail conditions against
  [Design for reader use](../../../knowledge/documentation/maintained-document-quality.md#design-for-reader-use)
  and [Write Skill instructions](../../agents/skill-authoring.md#write-skill-instructions);
  retain necessary hard safety boundaries and concise diagnostic cues.
- **Factual, platform, link, and domain-record drift:** Contradictions with
  code/config/glossaries/ADRs; outdated or over-generalized external API,
  runtime, protocol, OS, or platform semantics; behavioral/interface changes
  leaving docs stale; broken relative links, anchors, or routes; drifting
  copies; or rollout/history notes leaking into reference docs.
- **Revision-contrast residue and priming negations (two-step check):**
  1. **Triggers (cues, never mechanical bans):** Contrastive or temporal
     phrasing (`not X, but/rather Y`, `instead of`, `no longer`,
     `previously`/`formerly`, or equivalents like `"不是…而是…"`, `"不再…"`,
     `"此前/改为…"`) or negations/caveats reading like review-thread
     defenses. In change review, compare `-` and `+` lines for echoes. In
     present-state review, look for cues in the current prose; permitted local
     history may corroborate but is not required.
  2. **Semantic check** per
     [Maintained document quality](../../../knowledge/documentation/maintained-document-quality.md#keep-revisions-coherent)
     and
     [Write Skill instructions](../../agents/skill-authoring.md#write-skill-instructions):
     - **Defect** when the negated item exists only in superseded text or
       review history, late caveats contradict earlier prose, or a bare
       prohibition/deprecated-behavior mention primes unwanted patterns without
       a justified guardrail and positive alternative.
     - **Pass with zero comments** for hard safety/correctness/irreversible
       guardrails, widespread external misconceptions, boundary-clarifying
       paired examples, or change-oriented forms (changelogs, release notes,
       migration guides, deprecation notices, ADRs).
- **Unjustified docs, stale caches, snapshot specs, duplication, and filler
  (two-step check):**
  1. **Triggers:** In-scope standalone docs/sections; instructions or specs copying
     directory trees, package scripts, config defaults, file-path/step lists,
     or symbol inventories owned in source/manifests, or prescribing temporary
     snapshots as fixed requirements without naming the authority or discovery
     mechanism; restated rules owned elsewhere; intra-document additive
     restatements, stacked qualifications, or padded rewrites that lengthen an
     existing passage without distinct reader value; or low-density padding
     (generic overviews/wrap-ups, boilerplate caveats, examples of self-evident
     declarations).
  2. **Context-value check** per
     [Justify the maintained document](../../../knowledge/documentation/maintained-document-quality.md#justify-the-maintained-document),
     [Point to authorities instead of hand-copying volatile snapshots](../../../knowledge/documentation/software-development-documentation.md#point-to-authorities-instead-of-hand-copying-volatile-snapshots),
     and
     [Establish necessity and choose the simplest sound design first](../../foundation/maintained-artifact-coherence.md#establish-necessity-and-choose-the-simplest-sound-design-first):
     - **Defect** when a standalone doc lacks independent reader value, caches
       cheaply inspectable source facts or unchecked secondary copies without a
       justified unwritten pitfall, prescribes temporary snapshots as fixed
       requirements, duplicates an existing owner, repeats or pads existing
       prose without distinct reader value, or degrades discoverability/context
       budget with substantive or repeating filler.
     - **Pass with zero comments** for authoritative contract definitions,
       authority pointers, mechanically synchronized views, required contract
       entrypoints, non-obvious `why`/ordering/gotchas, or boundary-clarifying
       examples not cheaply recoverable from source/manifests.
- **Agent trigger, disclosure, budget, and hardcoding traps:** Overlapping,
  synonym-padded, or vague (`"when relevant"`) selection triggers with a
  concrete misrouting scenario; missing, unverifiable, or contradictory
  completion/stopping rules; verifiable no-op instructions (content-free
  exhortations, duplicates of already-loaded rules, or passive restatements of
  auto-enforced formatting/lint rules requiring no upfront design decision);
  measured UTF-8 byte-budget violations; scattered prerequisites; or runtime
  hardcoding failing the **necessity test**—retain a concrete peer name,
  external Skill/plugin, host/engine tool or subagent name, input schema field,
  internal limit, or private path only when omitting it prevents performing the
  task or satisfying a hard contract (explicit routing/handoff target, required
  entrypoint, owning contract definition where schema syntax cannot express the
  constraint, or non-obvious pitfall; flag exclusion-prose peer names, optional
  ambient Skills, live-catalog tool/subagent names, and secondary prose
  restating self-describing inputs, limits, or private paths—a human-facing
  design spec or issue does not authorize hardcoding them into runtime
  instructions).
- **Unexecutable procedural over-specification in Agent workflows (two-step
  check):**
  1. **Triggers:** Agent Skills, workflow references, or runtime prompts
     introducing multi-label prose-only state taxonomies, cross-file coupling
     to invented prose status names, deeply nested multi-variable branch
     matrices, prose-only bookkeeping across turns, or multi-step partial
     salvage/crash-recovery protocols on optional or low-stakes paths.
  2. **Executability and proportionality check** per
     [Write Skill instructions](../../agents/skill-authoring.md#write-skill-instructions):
     - **Defect** when reliable execution requires mentally simulating
       unenforced internal state tables or nested edge-case matrices across
       turns, or when an optional/cheap reversible path carries elaborate
       recovery choreography where coarse phases, observable external state,
       hard invariants, and a uniform fail-closed fallback (or executable
       tooling when deterministic enforcement is genuinely required) satisfy
       the contract.
     - **Pass with zero comments** when explicit postcondition checks,
       reconciliation, or stop rules protect a genuinely consequential,
       irreversible, or external-effect boundary and stay grounded in
       observable state.
- **Low-value commentary:** Comments merely restating syntax instead of
  non-obvious invariants.

## Severity calibration

- **`High` (blocking):** Confirmed defects directing unsafe or
  security-compromising actions, breaking or bypassing a mandatory safety/
  verification/enforcement gate, or breaking published external doc or
  Agent-interface contracts without authorization.
- **`Medium` (blocking):** Every confirmed defect under **Defect signals**
  above (except non-misleading syntax-restating comments)—including factual/
  platform/route drift, trigger blind spots or overlaps (name the misrouting
  scenario), missing/contradictory completion or stopping rules, measured byte-
  budget violations, scattered prerequisites, guardrail-over-principle inversion,
  revision-contrast residue or
  priming negations (cite present text, corroborating `-` lines when applicable,
  and a current-state rewrite),
  unjustified docs/stale caches/snapshot specs/duplication/no-ops/substantive
  or repeating filler (aggregate minor filler into one `Medium` finding with
  concrete deletion/linking/consolidation), unnecessary runtime hardcoding
  (provide a principle-first decoupled rewrite), and unexecutable procedural
  over-specification (outline the simpler phase, invariant, observable-state,
  fail-closed, or tool-backed structure).
- **`Low` (optional):** Strictly reserved for a single isolated minor wording,
  formatting, or readability polish on already accurate, coherent, concise,
  decoupled, within-budget prose, or non-misleading syntax-restating comments.
  All confirmed defects in the categories above remain at least `Medium`.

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
- **Artifact necessity and signal density:** Verify each new standalone
  document or section has an independent reader justification rather than
  belonging inside an existing owner, check whether maintained docs or Agent
  instructions duplicate cheaply inspectable source files, manifests, or
  directory layouts (or another authoritative document), and inspect for
  low-signal filler or no-op rules.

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
- **Unjustified docs, stale caches, snapshot specs, duplication, and low-signal
  filler (two-step check):**
  1. **Triggers:** Newly created standalone documents or sections; `AGENTS.md`,
     `CLAUDE.md`, Skill files, guides, or specs duplicating directory trees,
     package scripts, config defaults, file-path or step lists, or symbol
     inventories owned in source files or manifests (stale caches or unchecked
     secondary copies); specifications prescribing temporary snapshot layouts
     or step sequences as fixed implementation requirements without naming the
     authoritative source or discovery mechanism; rules or checklists restated
     across multiple documents instead of linking one authoritative owner; and
     low-density padding such as generic overview or wrap-up summaries,
     rhetorical puffery, boilerplate caveats, or examples illustrating
     self-evident declarations.
  2. **Fresh-reader and context-value check** per
     [Justify the maintained document](../../../knowledge/documentation/maintained-document-quality.md#justify-the-maintained-document),
     [Point to authorities instead of hand-copying volatile snapshots](../../../knowledge/documentation/software-development-documentation.md#point-to-authorities-instead-of-hand-copying-volatile-snapshots),
     and
     [Establish necessity and choose the simplest sound design first](../../foundation/maintained-artifact-coherence.md#establish-necessity-and-choose-the-simplest-sound-design-first):
     - **Defect** when a standalone document lacks an independent reader
       justification or belongs consolidated into an existing owner; when
       maintained docs, specs, or Agent instructions cache cheaply inspectable
       source facts or embed unchecked secondary path, step, or inventory
       copies without a justified unwritten convention or recurring pitfall;
       when specifications prescribe temporary snapshots as fixed
       implementation requirements without pointing to the authoritative source
       or discovery mechanism; when rules duplicate another authoritative
       owner; or when substantive filler or repeating low-signal padding
       degrades discoverability or Agent context budget.
     - **Pass with zero comments** when the passage is an authoritative
       contract definition, a pointer to the authoritative source, a
       mechanically synchronized view, a required contract entrypoint, or
       conveys non-obvious constraints, decision rationale (`why`), unwritten
       ordering or gotchas, or clearly illustrative boundary-clarifying
       examples that readers cannot recover reliably and cheaply from source
       files, manifests, or an existing authoritative doc.
- **Agent trigger, disclosure, budget, and hardcoding traps:** Overlapping,
  synonym-padded, or vague (`"when relevant"`) selection triggers with a
  concrete misrouting scenario; missing, unverifiable, or contradictory
  completion criteria, stopping rules, or guardrail prose; verifiable no-op
  instructions—content-free exhortations defining no checkable decision or
  action constraint, rules duplicating an already-loaded governing instruction,
  or passive restatements of automatically enforced formatting or lint rules
  that require no upfront design decision (retain both non-obvious upfront
  design constraints validated by downstream gates and executable steps that
  run required validation and verify its result); measured UTF-8 byte-budget
  violations; scattered interdependent prerequisites; or hardcoded runtime
  specifics in Skills, repo instructions, workflow prompts, or dual-audience
  documents executed directly by Agents at runtime failing the **necessity
  test**—retain a concrete peer name, external Skill/plugin, host/engine
  built-in tool or subagent name, input schema field, internal limit, or
  private implementation path only when omitting it leaves the Agent unable to
  perform the task or satisfy a hard contract (explicit routing/handoff target,
  required contract entrypoint, owning tool/interface contract definition where
  schema syntax cannot express the constraint mechanically, or non-obvious
  pitfall); flag peer names in exclusion prose, optional ambient
  Skills/plugins, live-catalog host/engine tool or subagent names, and
  secondary prose restating self-describing inputs, internal limits, or private
  paths outside the owning contract definition.
- **Unexecutable procedural over-specification in Agent workflows (two-step
  check):**
  1. **Triggers:** Agent Skills, workflow references, or runtime prompts
     introducing multi-label prose-only state taxonomies, cross-file coupling
     to invented prose status names, deeply nested multi-variable branch
     matrices, prose-only bookkeeping across turns, or multi-step partial
     salvage and crash-recovery protocols on optional or low-stakes paths.
  2. **Executability and proportionality check** per
     [Write Skill instructions](../../agents/skill-authoring.md#write-skill-instructions)
     and
     [Establish necessity and choose the simplest sound design first](../../foundation/maintained-artifact-coherence.md#establish-necessity-and-choose-the-simplest-sound-design-first):
     - **Defect** when reliable execution depends on the Agent mentally
       simulating unenforced internal state tables or nested edge-case matrices
       across turns, or when an optional or cheap reversible path carries
       elaborate recovery/salvage choreography where coarse phases, observable
       external state, hard invariants, and a uniform fail-closed fallback (or
       executable code/tooling if deterministic enforcement is genuinely
       required) satisfy the contract.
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
  - Confirmed unjustified standalone docs, stale caches, unchecked secondary
    path/step/inventory copies or snapshot-prescribing specifications lacking
    authority pointers or mechanical verification, duplicated rules, verifiable
    no-op instructions, or substantive/repeating low-signal filler (aggregate
    multiple minor filler blocks across the diff into one `Medium` finding;
    cite the existing authoritative owner, manifest, or source file and propose
    deletion, authority-pointer linking, mechanical verification, or structural
    consolidation rather than vague requests to "make it shorter").
  - Confirmed unnecessary hardcoding or coupling failing the necessity test in
    Agent instructions, Skills, workflow prompts, or dual-audience runtime
    documents outside the owning contract definition (cite the passage and a
    principle-first decoupled rewrite; a design spec or issue describing peer
    division of labor, runtime setup, or payload layout for human reviewers
    does not authorize hardcoding those details into runtime instructions).
  - Confirmed unexecutable procedural over-specification in Agent workflows
    (cite the over-specified prose states, nested matrix, or disproportionate
    low-stakes recovery path, and outline the simpler phase, invariant,
    observable-state, fail-closed, or tool-backed structure).
- **`Low` (optional):** Strictly reserved for a single isolated minor wording,
  formatting, or readability polish on already accurate, coherent, concise,
  decoupled, within-budget prose, or non-misleading syntax-restating comments.
  Confirmed factual inaccuracies, revision-contrast residue, priming negations,
  unjustified docs, stale caches, snapshot-prescribing specs, duplicated rules,
  verifiable no-ops, substantive filler, guidance coupling or drift traps, and
  unexecutable procedural over-specification remain at least `Medium`.

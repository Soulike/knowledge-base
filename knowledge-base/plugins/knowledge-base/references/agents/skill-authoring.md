# Agent Skill authoring

## Scope

Craft for reusable Agent Skills and supporting references.
[Design selection triggers](selection-triggers.md) owns trigger coverage,
wording, baseline bundling, and blind selection checks.

## When to update

Update when authoring or review cases change Skill modeling, necessity,
ownership, footprint, instruction craft, review, or probes.

## Model the Skill and its boundaries

Derive scope from user work and decisions across realistic inputs (minimal
requests to settled specs), never file types or initial phrasing. Establish
internally (never as a user questionnaire): user result or guidance scope;
practitioner investigation, judgment, actions, and quality checks; authority
split (Agent-verifiable facts, consequential user choices, low-risk defaults,
stopping conflicts/gaps); adjacent independent contracts; and observable
success, failure, and stopping states.

Reuse settled context and project decisions. Research unfamiliar, specialized,
evolving, or quality-sensitive domains from primary sources into executable
criteria; require a dimension only when omission causes an observable failure
tied to the promised result, and verify mechanical tasks from the model.

Scope each Skill to one independent task contract (distinct inputs, results,
completion states, privileged effects, or lifecycles) or cohesive guidance
scope. Keep same-contract variants (create/update, domain branches) internal,
mark read-only vs. mutation authority explicitly, keep guidance-only Skills
free of procedures and completion gates, and isolate scope via clear boundaries
and progressive disclosure without Skill-to-Skill orchestration.

### Verify necessity against frontier-model defaults

Admit or retain a Skill or reference only when it owns an independent task or
step-selected reading need without duplicating an owner and closes a gap
frontier coding Agents miss unprompted:

- recurring unprompted failure on a known principle (heuristics, boundaries,
  traps);
- non-obvious decision, tradeoff, or ordering trap;
- platform, runtime, tool, or protocol quirk, version caveat, or empirical
  threshold (full precision); or
- hard safety, authorization, privacy, publication, or stopping boundary.

When frontier Agents succeed unprompted or an owner already covers it, fold
only the delta into that owner or omit the artifact. Judge borderline cases
from real execution evidence; quiz recall leaves unprompted execution unproven.

## Organize the bundle and ownership

Keep Skills portable: resolve bundled links relative to the Skill, read
packaged files directly, discover workspace paths, policies, rules, and
authorities at runtime, exclude downstream layouts and private infrastructure,
treat packaged guidance as supplemental to conflicting workspace rules, and
cite other Skills by registered name. Split or merge references solely by
selection timing, consumers, responsibility, and lifecycle (never length or
count).

### Maintain single-layer ownership

Keep one owner per rule, invariant, gate, or principle across Skills,
local/shared references, foundation guidance, and subject docs. When relying on
another layer, state a **brief local premise** (conclusion + local condition)
with an **inline link** per
[Layered single ownership and concise premises](../../knowledge/documentation/maintained-document-quality.md#layered-single-ownership-and-concise-premises),
leaving rationale, taxonomy, gates, and examples at the owner. Keep
single-consumer references Skill-local; share only across multiple Skills with
the same responsibility.

### Evaluate per-invocation reading footprint

Alongside per-file UTF-8 ceilings
([Client limits overview](../../knowledge/agents/client-document-size-limits.md#client-limits-overview)),
evaluate the **aggregate mandatory reading footprint** of a representative
routine invocation: `SKILL.md` plus unconditionally read local/shared
references and subject docs.

Compliant files share one attention budget: defer platform/host quirks,
fallback/recovery, multi-target handling, publication/export, dense checklists,
and examples to conditional step-selected disclosure, and justify any floor
increase. See
[Choose baseline and bundled resources](selection-triggers.md#choose-baseline-and-bundled-resources)
for baseline vs. conditional bundling.

## Name and assemble the entrypoint

Follow package/client manifest, path, frontmatter, and naming rules with a
stable registered name clear without bundle internals. Keep entrypoint and
resources self-contained in their distribution boundary; on authorized rename,
replacement, or removal, update consumers, delete obsolete entrypoints, and
honor only explicit compatibility contracts.

## Write the description

Delegate coverage, wording, and request cases to
[Design selection triggers](selection-triggers.md). Frontmatter `description`
carries the full invocation boundary: execution Skills give the user-visible
result with `Use when` or `Use before` (when constraining an upcoming proposal
or action); guidance Skills give one concise semantic rule decidable without
internal terms or the registered name.

## Write Skill instructions

For execution Skills, write an ordered imperative main path keeping invocation
boundaries, primary phases, reference selectors, stopping rules, output
contract, and completion gate in `SKILL.md`, disclosing references at the
selecting step with timely retrieval context. For guidance-only Skills, state
supplemental precedence and work-plus-question scope once, link directly to
complete files or self-contained sections, and follow
[Write the condition](selection-triggers.md#write-the-condition).

**Positive framing and guardrails.** Write present-state rules with a positive
mental model and actionable criteria; omit sweeping negatives, zero-finding
directives, closed excuse menus, and unproven-risk escape hatches that induce
leniency or inaction. Tie guardrails to primary duty (boundary, observable risk
trigger, response); credible risk justifies preventive hard safety boundaries
or fail-closed handling of unknown state without observed harm. Use explicit
prohibitions only for hard boundaries or recurring failures positive prose
cannot guard, paired with the required alternative and reason—omitting bare
prohibitions and deprecated-behavior names that prime unwanted patterns.
Checklists may pair concise failure-mode cues with the positive standard.

**Owned decisions.** State who owns each consequential decision (investigate,
inspect, ask user, follow project decision, low-risk default, or stop), keeping
required dimensions explicit and conditional attention conditional.

### Keep procedures coarse and ceremony-free

Match granularity to a model reasoning with finite attention across turns: use
**coarse phases**, owned decisions, **observable preconditions and
postconditions**, and crisp **stopping and authorization gates** grounded in
observable external state (files, VCS, APIs, tool outputs).

Omit procedural ceremony: micro-stepped waterfalls, repeated
completion-criteria echoes, sprawling output templates (use concise structural
contracts), mental bookkeeping, nested branch matrices, and invented prose-only
status/label taxonomies coupled across files. Put strict multi-state
persistence, exact transition gating, or deterministic cross-restart
enforcement in code, scripts, or structured tool contracts.

**Postconditions and proportionate recovery.** Bind consequential,
irreversible, or external-effect actions whose silent omission/error leaves a
plausible state to a re-observed postcondition before advancing (target
object/revision, expected state, verifying observation, reconciliation or stop
on missing, partial, contradictory, or unknown results). Plans, assertions, and
artifact existence never prove completion; after interruption/resume,
re-observe from the last confirmed boundary. Keep recovery proportionate: use
one simple fail-closed fallback (skip, leave uncertain state untouched, omit
retry, or clean restart) for optional, cheap reversible, or low-stakes steps.

**Completion gate.** Define completion as the promised result with material
constraints and quality checks met, keeping outputs near the gate so branches
cannot bypass them.

## Review the composed bundle

Review proposed and finished bundles as one selection graph via
[Maintained document quality](../../knowledge/documentation/maintained-document-quality.md#validate-the-result).
Trace realistic requests through native selection, body instructions,
conditional reading/reference picks, actual reading/application, actions,
stopping, outputs, and completion as distinct events. Verify timely disclosure,
noise filtering, routine mandatory footprint, cross-turn executability
(observable state, coarse flow, proportionate recovery), removal of obsolete
routes/unselected references, and separate semantic vs. suitability judgments.

## Prove the behavior

Scale probes to risk via
[Verify reader understanding](reader-understanding.md#assess-probe-risk). When
warranted, run fresh-context probes per
[Agent behavioral evaluation](behavioral-evaluation.md): blind selection
([Check selection from requests](selection-triggers.md#check-selection-from-requests))
for new/changed triggers, and weak-model execution probes for complex
procedures, non-obvious preconditions, postconditions, or multi-state
stopping/recovery. Attribute findings via
[Attribute findings and repair](reader-understanding.md#attribute-findings-and-repair).

## Prepare pull-request and handoff evidence

Summarize concisely: affected responsibility, boundary/footprint changes,
checks, and probe decision per
[Summarize probe decisions](reader-understanding.md#summarize-probe-decisions).

# Maintained document quality

## Scope

Durable quality model for maintained factual, explanatory, and instructional
documents whose value depends on reliable information, understanding,
retrieval, or correct action: existence justification, authoritative ownership,
information density, reader-use design, revision coherence, and reader
validation (creative writing and pure persuasion have separate models).

## When to update

Update when evidence changes durable relationships among reader needs, document
purpose, authority and evidence, information density, information architecture,
maintenance lifecycle, or reader validation.

## Justify the maintained document

Justify a document by a recurring reader and use, information not reliably
recoverable from existing sources, and a concrete mistake, misunderstanding, or
blocked action prevented. Define readers by goal, prior knowledge, context, and
constraints beyond a role label, surfacing scope and supported outcomes early.

Skip creating a document when a current authority already meets the need;
otherwise choose the lightest reliable maintained form. Every section,
paragraph, and caveat earns its attention and maintenance cost by adding
decision or recall value beyond stated reader prerequisites. Match form to
purpose (Diátaxis: tutorial, how-to, reference, explanation); sections in
larger publications keep distinct reader purposes.

## Establish authority and evidence

Back every material fact, rule, decision, or explanation with an authority
(observation, controlled source, primary evidence, applicable rule, or
qualified judgment). Identify which source changes when a fact changes; own
claims only where authoritative, and link external authorities otherwise.

- **Generated views and source indexes:** Generated views project source facts
  when generation shares the update path—generation-time evidence, never
  independent authority for omitted semantics or unsuitable detail. Source
  indexes own question-to-source routing while linked sources own the answers.
- **Authoring provenance vs. reader-facing references:** Research notes, source
  logs, review threads, rejected alternatives, drafts, plans, rollout status,
  and task history justify authoring without belonging in maintained prose;
  promote only durable conclusions and constraints. Keep external links
  selective for direct reader utility: on-demand lookup replacing lengthy
  inline paraphrase of authoritative references, or traceability owned by the
  document's responsibility—excluding authoring-research bibliographies.
- **Fact vs. judgment:** Separate facts and requirements from interpretation,
  examples, uncertainty, and preference. Expose material evidence, assumptions,
  method, limitations, and uncertainty for analytical claims, scaling review to
  importance, volatility, and stakes.

## Layered single ownership and concise premises

General, cross-platform, and foundation documents own shared invariants,
decision gates, and rationale; specialized layers (platforms, runtimes,
protocols, frameworks, tools, media) own their concrete delta (primitives,
standards, thresholds, failure modes, exceptions, mappings).

When a specialized claim relies on an upstream invariant, state the relied-upon
conclusion and the condition determining the specialized choice as a **brief
local premise** with an **inline link** to the owner where applied. The linked
owner carries full explanation, taxonomy, gate, and examples. Keep the local
premise even when a reading route co-selects the upstream owner.

## Design for reader use

Front-load purpose and main message, group related material, assign headings
distinct jobs, order prerequisites before dependent material, and support
direct lookup without linear reading.

### Calibrate information density

Match exposition density to reader prior knowledge and execution stakes, guided
by reader value:

- **Mature principles and fundamentals:** Express established principles and
  heuristics as high-density, decision-oriented reminders centered on
  applicability boundaries, recurring execution traps, and failure modes. Name
  canonical concepts, patterns, and works—linking selectively to primary
  authorities for on-demand lookup—leaving textbook recaps and official-guide
  paraphrases to those authorities.
- **Non-obvious mechanisms, empirical facts, and boundaries:** Keep full
  precision for non-obvious causal mechanisms, empirical or
  platform/runtime/protocol quirks, version thresholds, error distinctions,
  edge-case exceptions, and evidence boundaries readers cannot reconstruct from
  general background knowledge.
- **Mixed documents:** Pair reminder density in conceptual principle sections
  with full precision in empirical, protocol, or edge-case sections.
- **Reference and conceptual guidance vs. procedures:** Focus reference and
  explanatory guidance on judgment criteria, invariants, hard safety or
  authority gates, applicability conditions, and failure modes so readers adapt
  cleanly to context; reserve ordered execution sequences for dedicated
  procedures and workflows.

Frame instructional guidance positively around desired outcomes, direction, and
generalizable criteria in the present tense through concrete subjects, actions,
and causal links so fresh readers without edit history can apply it directly.
Reserve explicit contrast or prohibition for fresh-reader needs: hard safety,
correctness, or irreversible-effect guardrails; widespread external
misconceptions or default assumptions; paired matching and non-matching
boundary examples; or change-oriented forms (changelogs, release notes,
migration guides, deprecation notices, ADRs).

Use familiar, consistent terms. Treat established discipline fundamentals and
widely recognized canonical concepts for the target audience as stated reader
prerequisites. Define unfamiliar, locally specialized, business, or
example-specific terms—identifying concrete objects and decisions—before
relying on them (at first use, or early when core terms recur) via familiar
concepts and context fitting the reader's entry path.

Use lists, tables, or diagrams when they improve lookup; no format is
mandatory. Add an example only to resolve real comprehension or boundary
ambiguity on a rule admitting multiple plausible interpretations: state the
general rule first, keep examples accurate, minimal, representative, and
explicit about the demonstrated choice, pair matching and non-matching cases
when contrast clarifies a boundary, and keep examples illustrative so they
preserve contract-permitted choices.

## Keep revisions coherent

Supersede obsolete prose in place at section and sentence level so the document
reads as one coherent current account. Tighten or replace passages directly,
omitting parallel restatements, stacked qualifications, recaps, revision notes,
addenda, edit-anchored temporal framing, contrastive negations of superseded
wording, and review-thread defenses; keep only contrasts justified for a fresh
reader per [Design for reader use](#design-for-reader-use).

Match structure to reader relationships across affected documents and routes
(ordered prerequisites for explanations; decision ownership, branches, and
completion for procedures; predictable lookup and claim ownership for
references). Keep fitting structure; restructure when it lowers comprehension,
lookup, or maintenance cost (scattered conditions, repeated rules,
contradicting late caveats) while preserving unchanged meaning outside the
accepted semantic change.

Record a brief pre-edit structural judgment in the work record for substantive
revisions (intended content and reader use, structural fit, rationale to retain
or reshape) and reassess if invalidated; mechanical edits confirm unchanged
meaning and structure. Give maintained documents an owner or update path,
observable change triggers, applicable versions or conditions, and a lifecycle
path (revise, consolidate, redirect, archive, retire).

## Validate the result

Judge semantic correctness and reader suitability separately, checking both the
proposal and delivered composed result against the pre-edit structural
hypothesis.

Trace final content from reader tasks and entry routes (concepts/prerequisites
for explanations; starting states/decisions/completion for procedures;
lookup/authority for references) to catch scattered conditions, unrelated
noise, revision-contrast residue or leaked review context, and contradicting
late caveats. In change reviews, compare against trusted pre-change content
and accepted requirements; repair unsuitable results and repeat affected
review.

Scale validation evidence to claims, usage frequency, volatility, and error
cost. Author and peer review catch low-risk defects without proving
unfamiliar-reader comprehension; higher-risk changes call for neutral,
uncoached evidence (fresh-reader paraphrase, find-and-use tasks, example
execution, or task observation). For Agent readers, a more knowledgeable model
can silently bridge gaps another model's background or comprehension misses:
evaluate against intended reader context and justified prerequisites via
restatement and boundary application beyond self-reported clarity, separating
missing explanation, misleading wording, and capability limits. Apply confirmed
repairs to the authoritative document (never only in review replies),
re-validate in a fresh context, and disclose validation limits when evidence is
unavailable.

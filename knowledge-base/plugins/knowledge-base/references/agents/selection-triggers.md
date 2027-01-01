# Design selection triggers

## Scope

Coverage analysis, earliest-observable-point wording, baseline/bundle
admission, and blind selection checks for Skill `description` fields, internal
Skill routing conditions, and context pointers.
[Agent Skill authoring](skill-authoring.md) owns Skill modeling, bundle
architecture, instruction craft, and aggregate per-invocation reading-footprint
review.

## When to update

Update when a selection or routing case reveals a missing or incorrect rule for
coverage, wording, baseline bundling, or blind selection checks.

## Establish coverage before drafting

1. Derive responsibility from user work and decisions. For existing triggers,
   record prior wording, pre-change coverage, accepted deltas, and preserved
   dimensions (move, rename, grouping, or body edit preserves coverage).
2. Draft natural request cases before wording—plain broad task (neither naming
   target concepts nor pre-diagnosing the concern), plus direct,
   focused-learning, overlap, phase-change, and nearby negative cases—with
   inclusion/exclusion reasons. One broad request may match multiple
   independent entries.
3. For every restriction, list excluded prior tasks and confirm responsibility
   removal or another owner (omitting a concern's name never justifies
   exclusion). Retain prior coverage and report unresolved restrictions
   separately.

## Write the condition

Start existing triggers from recorded wording, applying only justified deltas.
Trigger from the earliest observable cue (requested result, decision, material,
language, platform, production method, stage); when a resource uncovers a risk,
exception, or diagnosis, trigger from the preceding work or artifact. Reject
vague labels (`"when relevant"`).

Unify cases with one selection reason into one semantic condition; branch only
for a standalone need outside that condition. Omit technique/example/outcome/
file lists, action-verb chains, and `", or when learning or explaining ..."`
boilerplate.

- **Top-level descriptions:** State the complete applicability or task boundary
  (one sentence suffices), omitting internal steps, examples, or resource lists
  unless separating an adjacent sibling. Trigger from the preceding
  work/decision when constraining an upcoming proposal or action. For dual
  work/question guidance Skills, use one rule (`Use for work or questions about
...`), omitting `"or understanding"` padding and scoping product/tool entries
  to the product itself so ordinary usage does not mis-trigger.
- **Internal routing:** Trigger from observable work, materials, or stage—never
  passive `"when you want to learn..."` phrasing. When protocol states
  work/question equivalence once, write each entry as one concise boundary
  (`"API input contracts"`). Present splittable multi-file baselines as one
  unified list with per-file topic cues and one split rule. Keep orthogonal
  conditions independent so matches compose cumulatively without
  `"except when..."` carve-outs.

## Choose baseline and bundled resources

Default to independent single-resource conditional routes composed
cumulatively, each as one concise pre-mistake boundary. Admit a resource to an
unconditional baseline (guidance foundation or unconditionally read workflow
reference) only when it governs nearly every routine invocation—including
localized work—and the baseline is the cleanest pre-mistake trigger. Keep
guidance baselines topic-splittable for focused questions; control baseline
cost through concise authoring.

Bundle multiple resources only when they share one indivisible scene or one is
genuinely incomplete or unsafe without another. Give every baseline or bundle
addition/expansion heightened review of admission criteria and incremental
routine forced reading per
[Evaluate per-invocation reading footprint](skill-authoring.md#evaluate-per-invocation-reading-footprint).

## Check selection from requests

Scale blind probes to risk per
[Verify reader understanding](reader-understanding.md#assess-probe-risk): run
for new Skills, revised triggers with plausible overlap/false positives/misses,
uncertain placement, or substantive coverage shifts; skip when wording and
coverage stay unambiguously unchanged.

- **Top-level descriptions:** Give a fresh reader the natural request,
  artifacts, and real candidate metadata; record choices before revealing
  bodies or expected answers, then fix misses and false positives.
- **Internal routing:** Give a fresh reader the complete Skill body and task
  context; record selected and excluded conditions before revealing expected
  choices across cumulative matches, focused learning, valid no-match,
  overlaps, and stage shifts.

Track actual reading and application separately from selection; links or
metadata picks never prove reading or application.

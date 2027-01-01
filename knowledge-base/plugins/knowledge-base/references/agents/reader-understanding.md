# Verify reader understanding

## Scope

Risk-based standard for deciding when docs, Skills, or references warrant
weak-model or blind probes to surface author blind spots, plus execution and
attribution rules. Low-risk edits skip probes; established discipline
fundamentals and canonical concepts are stated reader prerequisites.

## When to update

Update when authoring or review evidence changes probe risk triggers, formats,
or attribution rules.

## Assess probe risk

Shared author and reviewer standard:

- **Blind selection/routing:** New Skill or substantive description/routing
  change with plausible overlap, false positives, or missed triggers among real
  candidates.
- **Weak-model reading (docs/references):** Adding, substantively revising, or
  heavily compressing content that introduces, reshapes, or condenses abstract
  distinctions, easily confused boundaries, non-obvious applicability
  conditions, exceptions, traps, dense causal reasoning, or implicit
  non-standard prerequisites.
- **Weak-model behavior (Skills):** Adding or substantively revising Skills
  with complex procedures, non-obvious preconditions, multi-state
  stopping/recovery paths, or subtle branching where weaker readers skip checks
  or guess preconditions.
- **Low risk (skip):** Mechanical/editorial cleanups, link/route repairs,
  version/metadata updates, pure deletions or straightforward simplifications
  without new concepts or boundary-compression risk, direct factual/API
  updates, and self-contained explicit rules.

## Run lightweight probes

Run probes fresh via [Agent behavioral evaluation](behavioral-evaluation.md),
withholding expected answers, author conclusions, and (for selection) which
candidate is under evaluation:

- **Selection/routing:** Apply
  [Check selection from requests](selection-triggers.md#check-selection-from-requests)
  with real candidate metadata or current body conditions.
- **Reading (single-turn preferred):** Give a fresh, materially weaker
  available model (with needed tools) the full target doc under stated
  prerequisites: (1) own-words paraphrase of core rules, boundaries,
  exceptions, traps, and non-standard prerequisites; (2) unclear local terms,
  causal jumps, missing prerequisites, or guessed exceptions; plus 1–2 brief
  boundary cases only for easily confused distinctions.
- **Skill behavior:** Run one targeted risky scenario (or blind selection +
  targeted execution) with a materially weaker model, reporting ambiguous,
  unstated, or inferred premises.

## Attribute findings and repair

Inspect misses against the authoritative text and reader path (for Skills,
[Review the composed bundle](skill-authoring.md#review-the-composed-bundle)):

- **Document blind spot (repair):** Fix missing, ambiguous, or late-disclosed
  boundaries, conditions, exceptions, traps, local terms, or prose-only state
  tracking at the authoritative owner and re-probe fresh. Naming canonical
  concepts (with selective on-demand links) satisfies stated prerequisites when
  local boundaries are clear. Avoid hardcoding runtime-discoverable schemas,
  tool/subagent names, constants, or unrelated peers; prefer one simple
  fail-closed fallback on optional, reversible, or low-stakes paths per
  [Write Skill instructions](skill-authoring.md#write-skill-instructions).
- **Model capability boundary (stop):** Attribute to capability only when
  guidance was explicit, unambiguous, timely, and proportionately executable;
  stop without repeating probes on unchanged text.

## Summarize probe decisions

State concisely in the PR or handoff either why low risk skipped probing, or
which risky boundary/scenario was probed, what surfaced, and what changed. Omit
raw transcripts, model essays, reasoning tables, and failed-attempt rosters
unless examining a disputed finding.

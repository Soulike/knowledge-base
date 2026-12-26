# Verify reader understanding

## Scope

Use this reference as the shared risk-based standard for deciding when
maintained documentation, Skills, or supporting references need a weak-model
or blind reader probe to expose author blind spots—implicit prerequisites,
silent reasoning jumps, ambiguous boundaries, or confusing selection
triggers—and how to run and interpret that probe.

Low-risk edits need no probe. Probes test whether the text supplies enough
context for an unfamiliar or weaker reader; they do not turn every edit into an
end-to-end compliance exam or require weaker models to overcome genuine
capability limits.

## When to update

Update this reference when authoring or review experience shows that a probe
trigger criterion, lightweight probe format, or blind-spot attribution rule
needs adjustment.

## Assess probe risk

Both authors and reviewers apply the same standard to decide whether a probe is
warranted:

- **Blind selection or routing probe:** Warranted when adding a Skill, or
  substantively changing a Skill `description` or internal conditional routing
  rule where overlap, false positives, or missed triggers among real candidates
  are plausible.
- **Weak-model reading probe (maintained documentation and non-trigger
  references):** Warranted when adding or substantively revising maintained
  documentation or supporting references that introduce or reshape abstract
  distinctions, easily confused boundaries, dense causal reasoning, or implicit
  domain prerequisites where a strong author may silently bridge unstated
  steps.
- **Weak-model behavior probe (Skills):** Warranted when adding or substantively
  revising Workflow or guidance Skills with complex procedures, non-obvious
  preconditions, multi-state stopping or recovery paths, or subtle branching
  rules where weaker readers tend to skip checks or guess missing preconditions.
- **Low risk (skip probing by default):** Mechanical or editorial cleanups,
  link or route repairs, version or metadata updates, pure deletions or
  simplifications that introduce no new concepts or boundaries, direct factual
  or API updates, and self-contained rules whose conditions, actions, and
  exceptions are already explicit.

## Run lightweight probes

Follow [Agent behavioral evaluation](behavioral-evaluation.md) to run each
probe in a fresh context without leaking expected answers, target names (for
selection), or author conclusions.

- **Selection or routing probe:** Apply
  [Check selection from requests](selection-triggers.md#check-selection-from-requests)
  using real candidate metadata or current body conditions in a fresh context.
- **Maintained documentation or reference reading probe (single-turn
  preferred):** Give a fresh, materially weaker model (such as a fast or
  lightweight tier model available in the environment that still supports any
  needed tools, rather than merely rewording with the authoring model) the
  complete target document and ask it to:
  1. paraphrase the core rules, applicability boundaries, and prerequisites in
     its own words (catches silent misinterpretation when a model feels
     confident yet misreads the boundary); and
  2. report any unexplained terms, causal jumps, missing prerequisites, or
     exceptions it had to guess.
     Include 1–2 brief, realistic boundary cases only when the edit specifically
     distinguishes two easily confused cases and paraphrase alone may not show
     whether that distinction landed. Do not force open-ended engineering tasks on
     documentation reading probes.
- **Skill behavior probe:** Run a targeted risky scenario (or blind selection
  plus targeted execution) in a fresh context with a materially weaker model,
  and ask what felt ambiguous, unstated, or inferred.

## Attribute findings and repair

Inspect any probe confusion, misstated boundary, or skipped step against the
authoritative guidance and the reader's actual path before deciding how to act.
For Skills, use
[Review the composed bundle](skill-authoring.md#review-the-composed-bundle)
to check disclosure timing and procedural executability.

- **Document blind spot (repair the guidance):** If the probe failed or
  guessed because guidance was missing, ambiguous, disclosed too late, or
  depended on an unreliable procedure such as prose-only state tracking, fix
  the premise, route, or procedure at its authoritative owner. Re-probe the
  affected passage or scenario in a fresh context. Repair the guidance
  directly rather than hardcoding runtime-discoverable schemas, tool or
  subagent names, internal constants, or unrelated peer lists to pass a
  particular probe. For an optional, reversible, or low-stakes path, prefer
  tightening a simple fail-closed boundary per
  [Write Skill instructions](skill-authoring.md#write-skill-instructions).
- **Model capability boundary (stop):** Attribute a reasoning miss to model
  capability only if the needed guidance was explicit, unambiguous, available
  before the decision it governed, and reliably executable with complexity
  proportionate to the task. Stop without repeating probes on unchanged
  guidance to chase a pass.

## Summarize probe decisions

In the pull request or work summary, state concisely either why the change was
low risk and needed no probe, or which high-risk boundary or scenario was
probed, what blind spot or trigger ambiguity surfaced (if any), and what
changed in the document. Omit raw transcripts, model capability essays,
reasoning-effort tables, and failed-attempt rosters unless specifically needed
to examine a disputed finding.

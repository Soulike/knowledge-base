# Verify reader understanding

## Scope

Shared risk-based standard for deciding when maintained documentation, Skills,
or supporting references warrant a weak-model or blind reader probe to expose
author blind spots—non-obvious applicability conditions, silent reasoning
jumps, ambiguous boundaries, traps, implicit non-standard prerequisites, or
confusing selection triggers—and how to run and interpret that probe.

Low-risk edits need no probe. Probes verify whether the text supplies enough
context for non-obvious boundaries, applicability conditions, and exceptions
beyond the audience's stated prerequisites (established discipline fundamentals
and widely recognized canonical concepts).

## When to update

Update when authoring or review experience shows that a probe trigger
criterion, lightweight probe format, or blind-spot attribution rule needs
adjustment.

## Assess probe risk

Both authors and reviewers apply the same standard:

- **Blind selection or routing probe:** Warranted when adding a Skill or
  substantively changing a Skill `description` or internal conditional routing
  rule where overlap, false positives, or missed triggers among real candidates
  are plausible.
- **Weak-model reading probe (maintained documentation and non-trigger
  references):** Warranted when adding, substantively revising, or heavily
  compressing documentation or supporting references that introduce, reshape,
  or condense abstract distinctions, easily confused boundaries, non-obvious
  applicability conditions, exceptions, traps, dense causal reasoning, or
  implicit non-standard prerequisites where a strong author may silently bridge
  unstated steps.
- **Weak-model behavior probe (Skills):** Warranted when adding or substantively
  revising Workflow or guidance Skills with complex procedures, non-obvious
  preconditions, multi-state stopping or recovery paths, or subtle branching
  rules where weaker readers tend to skip checks or guess missing preconditions.
- **Low risk (skip probing by default):** Mechanical or light editorial
  cleanups, link or route repairs, version or metadata updates, pure deletions
  or straightforward simplifications introducing no new concepts or boundary
  compression risk, direct factual or API updates, and self-contained rules
  whose conditions, actions, and exceptions remain explicit.

## Run lightweight probes

Follow [Agent behavioral evaluation](behavioral-evaluation.md) to run each
probe in a fresh context without leaking expected answers, target names (for
selection), or author conclusions.

- **Selection or routing probe:** Apply
  [Check selection from requests](selection-triggers.md#check-selection-from-requests)
  using real candidate metadata or current body conditions in a fresh context.
- **Maintained documentation or reference reading probe (single-turn
  preferred):** Treat established discipline fundamentals and widely recognized
  canonical concepts for the document's domain as stated reader prerequisites.
  Give a fresh, materially weaker model (a fast or lightweight tier model
  available in the environment supporting any needed tools) the complete target
  document and ask it to:
  1. paraphrase the core rules, non-obvious applicability boundaries,
     exceptions, traps, and required non-standard prerequisites in its own
     words (catching silent misinterpretation when a model feels confident yet
     misreads a boundary); and
  2. report any locally specialized or ambiguous terms, causal jumps, missing
     prerequisites, or exceptions it had to guess.
     Include 1–2 brief, realistic boundary cases only when the edit specifically
     distinguishes easily confused cases and paraphrase alone may not show
     whether that distinction landed. Focus reading probes strictly on boundary
     and exception comprehension.
- **Skill behavior probe:** Run a targeted risky scenario (or blind selection
  plus targeted execution) in a fresh context with a materially weaker model,
  asking what felt ambiguous, unstated, or inferred.

## Attribute findings and repair

Inspect probe confusion, misstated boundaries, or skipped steps against the
authoritative guidance and reader path before acting. For Skills, apply
[Review the composed bundle](skill-authoring.md#review-the-composed-bundle)
to check disclosure timing and procedural executability.

- **Document blind spot (repair the guidance):** When the probe failed or
  guessed because a non-obvious boundary, applicability condition, exception,
  trap, or locally specialized term was missing, ambiguous, disclosed too late,
  or relied on prose-only state tracking, fix the premise, route, or procedure
  at its authoritative owner and re-probe the affected passage or scenario in a
  fresh context. Naming widely recognized canonical discipline concepts (with
  optional selective on-demand authoritative links) satisfies stated reader
  prerequisites when the document's own boundary and exception rules are clear.
  Repair the guidance directly without hardcoding runtime-discoverable schemas,
  tool or subagent names, internal constants, or unrelated peer lists. For
  optional, reversible, or low-stakes paths, prefer a simple fail-closed
  boundary per
  [Write Skill instructions](skill-authoring.md#write-skill-instructions).
- **Model capability boundary (stop):** Attribute a miss to model capability
  only when the needed guidance was explicit, unambiguous, available before the
  decision it governed, and reliably executable with complexity proportionate
  to the task. Stop without repeating probes on unchanged guidance.

## Summarize probe decisions

In the pull request or work summary, state concisely either why the change was
low risk and needed no probe, or which high-risk boundary or scenario was
probed, what blind spot or trigger ambiguity surfaced (if any), and what
changed in the document. Omit raw transcripts, model capability essays,
reasoning-effort tables, and failed-attempt rosters unless specifically needed
to examine a disputed finding.

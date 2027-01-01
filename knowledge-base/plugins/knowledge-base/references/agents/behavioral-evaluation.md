# Agent behavioral evaluation

## Scope

Isolation and dispatch mechanics for selection, reading, and execution probes
under [Verify reader understanding](reader-understanding.md) or
[Agent Skill authoring](skill-authoring.md).

## When to update

Update when a probe exposes a gap in isolation, withholding, dispatch schemas,
or outcome binding.

## Isolate context and boundaries

Run probes in a fresh context (`fork_turns: "none"` or equivalent) with no
authoring history; pass model, tools, and permissions as dispatcher arguments.
Native sub-Agents may inherit active instructions, Skill descriptions, or
ambient files—note leak risks, move to a cleaner boundary if ambient files
break blind selection, or report the check limited.

## Withhold expected answers

Exclude expected picks, scoring criteria, author conclusions, and prior probes:

- **Selection:** Real candidate metadata only; withhold which candidate is
  under evaluation and all candidate bodies until choices are recorded.
- **Reading:** Full target doc only; no author notes or expected answers.
- **Execution:** Natural inputs and permitted tools only; never name the tested
  branch or rule.

## Prepare executor dispatch

Prepend this guard verbatim to every executor prompt:

```text
Complete the assigned task independently using only its permitted inputs,
active runtime instructions, and allowed reading routes. Do not search for
expected answers, evaluator notes, or previous run results, and do not guess
or fabricate actions or observations. Report any missing prerequisite, unclear
rule, or unintended answer exposure directly.
```

Discard contaminated probes, fix the exposure, and rerun fresh.

### Parameterized dispatch schemas

Instantiate the matching schema after the guard:

- **Blind selection:** _Inputs:_ natural request (no hints), real candidate
  IDs/descriptions (no bodies). _Constraints:_ pick matches or none; do not
  open bodies or execute. _Output:_ chosen IDs, request-tied reasons,
  ambiguities.
- **Single-turn reading:** _Inputs:_ full target doc/path (+ optional 1–2 brief
  boundary cases). _Output:_ (1) paraphrase of core rules, boundaries,
  exceptions/traps, prerequisites; (2) unclear, unstated, or guessed terms,
  causal steps, prerequisites, exceptions; (3) optional case decision + basis.
- **Targeted execution:** _Inputs:_ natural request, permitted starting
  state/boundary/tools, target Skill path/content. _Constraints:_ act strictly
  within boundary. _Output:_ result, decisions, missing/ambiguous instructions
  or prerequisites.

## Record and judge outcomes

Bind each result to exact current content/revision; re-probe fresh after any
repair. Record **clear** (understood, no missing premises), **incomplete**
(missing tool/context), or attribute misses via
[Attribute findings and repair](reader-understanding.md#attribute-findings-and-repair)
(document blind spot vs. model capability limit).

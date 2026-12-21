# Author or update Agent guidance

Use this procedure when selected by
[Model the artifact and select the path](../SKILL.md#model-the-artifact-and-select-the-path)
to design a new Skill, Agent instruction file, or Agent prompt, or to update an
existing one for a settled requirement.

## Model the task, audience, and boundaries

1. Establish the starting inputs, decisions, tool and authority boundaries,
   failure/stopping states, and observable completion conditions from real work
   rather than from a file template.
   - For **Skills**, apply
     [Model the Skill and its boundaries](../../../references/agents/skill-authoring.md#model-the-skill-and-its-boundaries):
     separate tasks or scopes with different inputs, results, completion states,
     privileged side effects, or maintenance lifecycles, and keep reading-only
     guidance free of invented execution gates.
   - For **project or system Agent instructions (`AGENTS.md`, `CLAUDE.md`,
     prompts)**, identify target clients, instruction hierarchy precedence, and
     every existing file in the chain from repository root to deepest working
     directory so new rules do not duplicate, override unexpectedly, or push the
     combined chain past its client budget.
2. Write from the consuming Agent's runtime perspective per
   [Write Skill instructions](../../../references/agents/skill-authoring.md#write-skill-instructions):
   guide through coarse phases, goals, hard contract invariants, observable
   external state, and risk-proportioned fail-closed boundaries so the Agent
   can adapt to its live workspace, inputs, and tools—keeping strict
   multi-state or deterministic enforcement in code or tool contracts rather
   than unenforced prose choreography, and avoiding copies of system-wide
   design specifications. Treat concrete hardcoding as a last resort: name a
   specific peer, external Skill or plugin, host or engine built-in tool or
   subagent, path, schema field, or constant only when omitting it leaves the
   Agent without enough information to do the work or satisfy a hard contract.
3. Verify any workspace commands, paths, schemas, or contracts that pass that
   necessity test directly against the workspace. Keep non-obvious invariants,
   required entrypoints, ordering constraints, and recurring failure pitfalls
   explicit; omit details the Agent can reliably inspect or choose at runtime
   from self-describing inputs, its live tool and subagent catalog, project
   manifests, configs, or `--help` output.
4. For updates to existing guidance, inspect the complete bundle or instruction
   chain and state the structural judgment in a work update using
   [Keep revisions coherent](../../../knowledge/documentation/maintained-document-quality.md#keep-revisions-coherent)
   before picking insertion points. Resolve project-owned design tradeoffs with
   the user before drafting.

## Design triggers, pointers, and disclosure

1. Apply
   [Establish coverage before drafting](../../../references/agents/selection-triggers.md#establish-coverage-before-drafting)
   and
   [Write the condition](../../../references/agents/selection-triggers.md#write-the-condition)
   to every Skill `description`, internal routing condition, and `AGENTS.md`
   context pointer:
   - Draft from the earliest observable cue in the user's request or artifact,
     front-loading discriminating terms and omitting synonym padding or
     internal step lists.
   - Keep independent conditions cumulative without `"except when..."`
     carve-outs, and check adjacent siblings for false-positive overlap.
2. Organize the information hierarchy using
   [Organize the bundle and ownership](../../../references/agents/skill-authoring.md#organize-the-bundle-and-ownership)
   and
   [Practical sizing implications](../../../knowledge/agents/client-document-size-limits.md#practical-sizing-implications-for-portable-documentation-and-skills):
   - Keep invocation boundaries, core sequence, explicit reference/pointer
     selectors, failure/stopping rules, output contracts, and completion gates in
     `SKILL.md` comfortably within the client Skill-injection cap so tail gates
     are never silently truncated.
   - Push branch-only procedures, dense checklists, templates, and worked
     examples into Skill-local or pointer-reached references within the
     single-file read cap, with clear selection conditions at the point of need.
   - Keep cumulative `AGENTS.md` chains comfortably within the aggregate
     project-instruction budget by linking out domain- or directory-specific
     details rather than piling always-loaded prose into root instructions.

## Draft and bind postconditions

1. Write direct, positive, present-state instructions using
   [Write Skill instructions](../../../references/agents/skill-authoring.md#write-skill-instructions),
   [Design for reader use](../../../knowledge/documentation/maintained-document-quality.md#design-for-reader-use),
   and
   [Keep revisions coherent](../../../knowledge/documentation/maintained-document-quality.md#keep-revisions-coherent)—avoiding
   bare prohibitions, named deprecated behaviors that prime unwanted patterns,
   and revision-contrast patches carried over from prior drafts.
2. Bind consequential, irreversible, or external-effect actions whose silent
   omission or partial failure could still appear plausible to an observable
   postcondition (acted-on object, expected state, verification step, and
   recovery/stop rule), while keeping optional or cheap reversible sub-flows on
   simple fail-closed fallbacks. Keep completion criteria checkable, exhaustive,
   and close to the end of `SKILL.md` so later branches cannot bypass them.
3. Reconcile affected manifests, invocation pointers, navigation links, and
   sibling descriptions, then return to
   [Verify and complete](../SKILL.md#verify-and-complete) to verify sizes,
   routes, composed suitability, warranted probes, and deterministic checks.

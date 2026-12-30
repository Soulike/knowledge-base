# Maintained artifact coherence

## Scope

This reference supplies cross-artifact necessity, simplicity, structural, and
maintenance principles for creating, modifying, planning, refactoring, or
reviewing maintained artifacts: code, tests, documentation, Skills, prompts,
workflows, configuration, and other authored assets. Active-project
instructions and consuming workflows own scope, mutation authority, domain
rules, and completion.

## When to update

Update this reference when authoring, iterative revision, refactoring, or review
evidence changes how necessity, simplicity, structural coherence, single
ownership, semantic organization, or point-of-use clarity should be maintained.

## Establish necessity and choose the simplest sound design first

Treat each added line, branch, section, rule, abstraction, file, or test as
ongoing maintenance and reader-attention liability. Start from authorized
requirements and existing contracts; choose the smallest direct design whose
carrying cost is proportionate to the actual deployment context and
operational stakes. Ask whether the goal genuinely requires adding this much
content at all. Favor a cleaner data/type model, better-fitting semantic
owner, existing utility, or host/standard-library primitive over custom glue,
pass-through wrappers, speculative flags, or standalone artifacts. If a need is
already satisfied or restructuring yields negative net value, zero edits and a
clear finding are valid.

Keep domain decisions at their semantic owner. Prefer existing utilities,
built-in primitives, directly declared dependencies, or established external
solutions for general-purpose capabilities; custom non-trivial implementation
needs explicit justified constraints, while narrow trivial helpers remain
ceremony-free. Evaluate this before freezing packaging, zero-dependency, or
automation-install boundaries, and reopen it when incremental fixes turn a
local helper into infrastructure.

Justify new files, modules, exports, parameters, configuration, dependencies,
standalone documents, or test blocks with a current requirement, concrete
consumer, or explicitly approved stage. Retain reachable external trust-boundary
validation, thin adapters isolating volatile external contracts, and rationale
explaining non-obvious `why`; omit speculative future hooks and cached facts
cheap to read from their authority. Replace superseded paths cleanly rather
than stacking workarounds or unrequested compatibility layers. If evidence
suggests a plausible external consumer, dynamic reference, or unresolved
compatibility obligation outside local verification, preserve the uncertain
path and report it rather than deleting by guesswork.

Surface ambiguity that blocks correctness, security, or an owned choice to the
decision owner. For a minor, non-blocking ambiguity with a direct valid
interpretation, implement that simplest interpretation and state the
assumption rather than encoding parallel hedges. Report unrelated defects or
cleanup separately.

Before delivery, inspect the full resulting diff and net additions versus
deletions against the goal, especially when a simplification still grows.
Remove abandoned branches, flags or helpers left wired, debug scaffolding,
change-verification tests tied only to pre-change state, unrequested edits,
redundant prose, and intermediate layers. Verify contract equivalence,
reachability, and test-coverage blind spots directly; green checks alone miss
uncovered paths.

### Audit the whole-system footprint

Across multi-step, multi-ticket, and multi-round changes, assess the aggregate
resulting footprint across **production code, tests, and test harnesses
together** against the target deployment model and operational stakes. Include
unchanged supporting artifacts and the cumulative effect of locally defensible
increments: custom mocks, duplicated setup, wiring, state, branches, and
coordination can compound into disproportionate maintenance. Compare with the
simplest coherent design that meets current requirements and live contracts;
accepted issue criteria or passing tests do not justify aggregate bloat.
When optional additions are proposed, disclose their cumulative implementation
and maintenance cost. Revisit the design when that audit shows a simpler
contract-preserving alternative or a speculative subsystem to collapse.

## Judge changes by the resulting unit, not diff size

Evaluate every addition, fix, or multi-round revision by the clarity, cohesion,
and maintainability of the complete affected unit, not by diff size. A locally
accurate patch can still degrade a unit through conditional layers, copied
setup, or qualifications contradicting earlier statements. Reorganize,
consolidate, refactor, or split when repetition or fragmentation makes it
difficult to follow; retain an organization that already supports the revised
behavior. A focused task limits which behaviors may change, not preservation of
an unsuitable internal structure.

## Assign single authoritative ownership by shared reason to change

Keep one authoritative home for each rule, invariant, calculation, baseline
setup, or explanation that must change together. Reference or invoke that owner
rather than maintaining hand-copied duplicates. Consolidate by **shared reason
to change**, not textual or syntactic similarity: two paths enforcing one
billing rounding rule share an owner; a request timeout and a cache lifetime
can both equal 30 seconds yet obey independent policies and must stay separate.
Likewise, a reusable policy shared by workflows belongs at one linked owner,
while distinct procedures with independent stopping contracts stay separate.

## Organize by independently changing semantic owners

Place content with the module, suite, document, workflow, or configuration
whose contract owns it and changes for the same reasons—not by ticket, release
wave, change event, or catch-all topic. A shared cross-cutting mechanism or
representative integration boundary can have its own semantic owner; no
arbitrary consumer count determines placement.

Keep process and change history (review discussions, superseded designs,
temporary rollout status, task checklists, ticket context) in event records
such as commits, PRs, issues, or decision records. Express live artifacts in
their current state without old-versus-new contrasts, negated superseded
wording, or review-thread defenses.

## Make intent, prerequisites, and boundaries explicit at the point of use

State intent, prerequisites, applicability, invariants, side effects, and
boundaries where readers use or modify an artifact; they did not participate
in authoring. Do not scatter interdependent conditions or bury a late caveat
that overturns an earlier statement. Distinguish what the artifact guarantees
from what callers, upstream contracts, or configuration own.

Define artifacts from their own contracts and non-obvious invariants. Keep
volatile paths, layouts, steps, keys, schema fields, peer names, tool names,
and inventories at their authoritative owner; prefer static bindings,
synchronization checks, or runtime discovery. Hardcode external or runtime
details only when omission prevents fulfilling the contract, at the narrowest
owning boundary.

## Bound restructuring to authorized scope

Structural coherence does not authorize expanding semantic scope or mutating
unrelated artifacts. Bound reorganization, consolidation, rename, or split to
the authorized responsibilities. Preserve external contracts—public
interfaces, formats, CLI options, routes, exported symbols, compatibility
guarantees, and observable behavior outside the accepted change—unless changing
them is explicitly authorized. If coherence requires crossing an independent
owner or changing an external contract, preserve the authorized work and report
the broader finding and options to the decision owner.

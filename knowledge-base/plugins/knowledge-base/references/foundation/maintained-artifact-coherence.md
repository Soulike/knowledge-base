# Maintained artifact coherence

## Scope

Cross-artifact necessity, simplicity, structural, and maintenance principles
for maintained artifacts (code, tests, docs, Skills, prompts, workflows,
config); active-project instructions and consuming workflows own scope,
mutation authority, domain rules, and completion.

## When to update

Update when authoring, revision, refactoring, or review evidence changes these
cross-artifact coherence rules.

## Establish necessity and choose the simplest sound design first

Every added line, branch, rule, abstraction, file, or test incurs ongoing
maintenance and reader-attention cost. Pick the smallest direct design fitting
authorized requirements, live contracts, deployment context, and stakes; zero
edits with a clear finding is valid when needs are met or restructuring has
negative net value.

- **Reuse first:** Prefer cleaner data/type models, existing utilities,
  host/stdlib primitives, declared dependencies, or established libraries over
  custom glue, pass-through wrappers, speculative flags, or standalone
  artifacts. Justify non-trivial custom code explicitly; keep narrow trivial
  helpers ceremony-free.
- **Justify new surfaces and protect compatibility:** Require a current
  requirement, concrete consumer, or approved stage for new files, exports,
  parameters, config, dependencies, docs, or tests. Retain reachable external
  trust-boundary validation, thin adapters isolating volatile external
  contracts, and non-obvious `why` rationale. Replace superseded paths cleanly;
  omit speculative hooks and facts cheap to read from authority. Preserve and
  report paths with evidence of external consumers, dynamic references, or
  unresolved compatibility outside local verification.
- **Ambiguity:** Escalate ambiguity blocking correctness, security, or an owned
  choice. For minor non-blocking ambiguity with a direct valid interpretation,
  implement the simplest one and state the assumption (no parallel hedges).
  Report unrelated defects separately.
- **Full-diff audit:** Check net additions vs. deletions against the goal;
  strip dead wiring, debug scaffolding, unrequested edits, redundant prose, and
  intermediate layers; verify contract equivalence, reachability, and coverage
  gaps directly.

### Audit the whole-system footprint

Across multi-step, multi-ticket, or multi-round work, evaluate aggregate
footprint across **production code, tests, and test harnesses together**—
including unchanged support files and compounding setup, wiring, or
coordination—against deployment model and stakes. Judge independently of
accepted criteria or passing tests; revisit the design when a simpler
contract-preserving alternative meets current requirements and live contracts.

## Judge changes by the resulting unit, not diff size

Evaluate additions, fixes, and multi-round edits by clarity, cohesion, and
maintainability of the complete affected unit, not diff size. Locally accurate
patches degrade units through layered conditionals, copied setup, or
contradicting caveats. Reorganize, consolidate, refactor, or split when
repetition or fragmentation hurts clarity; keep fitting structure. A focused
task limits which behaviors change, not preservation of unsuitable internal
structure.

## Assign single authoritative ownership by shared reason to change

Keep one authoritative home per rule, invariant, calculation, baseline setup,
or explanation that changes together; reference or invoke it without
hand-copied duplicates. Consolidate strictly by **shared reason to change**
(billing rounding paths share an owner; request timeout and cache lifetime obey
independent policies). Share reusable workflow policies at one linked owner;
keep procedures with independent stopping contracts separate.

## Organize by independently changing semantic owners

Co-locate content with the artifact whose contract owns it and changes for the
same reasons; shared cross-cutting mechanisms or integration boundaries may own
their own home.

Record process and change history (review threads, superseded designs, rollout
status, checklists, ticket context) in event records (commits, PRs, issues,
ADRs). Keep live artifacts strictly present-state, free of old-vs-new
contrasts, negated superseded wording, and review-thread defenses.

## Make intent, prerequisites, and boundaries explicit at the point of use

State intent, prerequisites, applicability, invariants, side effects, and
boundaries where readers use or modify the artifact. Keep interdependent
conditions together without contradicting late caveats, and distinguish
artifact guarantees from caller, upstream, or config ownership.

Define artifacts from their own contracts and non-obvious invariants. Keep
volatile details at their owner via static bindings, sync checks, or runtime
discovery; hardcode external or runtime details only when omission prevents
fulfilling the contract, at the narrowest owning boundary.

## Bound restructuring to authorized scope

Structural coherence never expands semantic scope or mutates unrelated
artifacts; bound reorganization, consolidation, rename, or split to authorized
responsibilities. Preserve external contracts (public APIs, formats, CLI
options, routes, exports, compatibility, unchanged observable behavior) unless
explicitly authorized. When coherence requires crossing an independent owner or
external contract, preserve authorized work and report the broader finding and
options to the decision owner.

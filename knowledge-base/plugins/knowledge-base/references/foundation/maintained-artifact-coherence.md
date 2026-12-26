# Maintained artifact coherence

## Scope

This reference supplies cross-artifact necessity, simplicity, structural, and
maintenance principles for creating, modifying, planning changes to,
refactoring, or reviewing any maintained artifact—such as code, tests,
documentation, Skills, prompts, workflows, configuration, or other authored
assets expected to be read, executed, or maintained over time. Active-project
instructions and consuming workflows own task scope, mutation authority, domain
rules, and completion.

## When to update

Update this reference when recurring authoring, iterative revision,
refactoring, or review outcomes reveal a missing or misstated principle,
boundary, or scope guardrail for establishing necessity and design simplicity,
preserving structural coherence, assigning single authoritative ownership,
organizing by semantic owner, or maintaining point-of-use clarity across
maintained artifacts.

## Establish necessity and choose the simplest sound design first

Treat every newly added line, branch, section, rule, abstraction, file, or test
as ongoing maintenance and reader-attention liability. Before writing or
expanding code, tests, documentation, instructions, or configuration, start from
the authorized requirement and existing contracts to select the smallest, most
direct design whose ongoing carrying cost is proportionate to the problem—asking
whether the goal genuinely requires adding this much new content at all. Favor a
cleaner data or type model, a better-fitting semantic owner, an existing
repository utility, or a host-runtime or standard-library primitive over
layering custom glue, pass-through wrappers, speculative configuration flags, or
new standalone artifacts. When investigation shows the target requirement is
already satisfied or a proposed restructuring yields negative net value,
completing with zero edits and reporting that finding is a valid outcome.

Separate domain-owned decisions from general-purpose technical capabilities:
keep domain rules at their semantic owner, and prefer existing utilities,
built-in host or standard-library primitives, directly declared dependencies, or
established external solutions over custom ownership—accepting custom
implementation of non-trivial capabilities only under explicit, justified
constraints while keeping narrow, self-contained trivial helpers ceremony-free.
Evaluate that choice before freezing packaging, zero-dependency, or
automation-install boundaries, and reopen it independent of sunk effort whenever
incremental fixes turn a small local helper into growing infrastructure.

Justify every newly introduced file, module, export, parameter, configuration
option, dependency, standalone document, or test block by a current
requirement, concrete consumer, or explicitly approved delivery stage. Retain
reachable external trust-boundary validation, legitimate thin adapters isolating
volatile external contracts, and `why`-explaining rationale while omitting
speculative future hooks and cached copies of facts already cheap to read
directly from source files, manifests, or directory layouts. When replacing,
consolidating, or removing behavior, rules, or prose within authorized scope,
delete or rewrite the superseded path cleanly instead of keeping obsolete
content alive behind workaround branches, stacked caveats, or unrequested
compatibility layers; when evidence indicates a plausible external consumer,
dynamic reference, or unresolved compatibility obligation outside local
verification, preserve the uncertain path and report it instead of deleting by
guesswork.

Keep ambiguity and incidental discoveries inside task discipline: surface an
ambiguity to the decision owner whenever it blocks correctness, security, or an
owned product choice; when a minor, non-blocking ambiguity has a direct valid
interpretation, implement that single simplest interpretation and state the
assumption explicitly rather than encoding parallel hedging branches. Report
unrelated pre-existing defects or cleanup opportunities separately instead of
folding opportunistic edits into the task.

Before delivering a change, inspect the full resulting diff—including its net
additions versus deletions relative to the task goal—to verify that every added
block earns its ongoing maintenance cost, especially when a change meant to
simplify, consolidate, replace, or remove content still grows net size. Remove
semantic exploration residue—abandoned trial branches, flags or helpers left
wired into call paths, leftover debug scaffolding, temporary change-verification
tests anchored only to pre-change state, unrequested side edits, redundant prose
restatements, and unnecessary intermediate layers—and replace any roundabout
passage with a concrete, contract-preserving simpler structure rather than
running directionless rewrite passes. Verify contract equivalence,
reachability, and test-coverage blind spots directly, since a passing check
suite alone can miss uncovered paths.

## Judge changes by the resulting unit, not diff size

Evaluate every addition, bug fix, or multi-round review revision by the
clarity, cohesion, and maintainability of the complete resulting affected unit,
not by how small the diff looks. An incremental edit that is locally accurate
still degrades the artifact when it layers conditional patches onto an
outgrown design, appends copy-pasted setup or prose blocks, or adds late
qualifications that contradict earlier statements.

When a change makes the touched unit repetitive, fragmented, or difficult to
follow, reorganize, consolidate, refactor, or split that unit so the complete
result reads as a coherent whole. Keep the existing organization when it
already supports the revised behavior cleanly; avoid restructuring that adds
churn without reducing real comprehension or maintenance cost.

Separate bounding semantic responsibility from minimizing diff lines. A
focused task restricts which behaviors, rules, or contracts may change; it
does not require preserving an unsuitable internal structure inside the
modified unit merely to keep the line diff small.

## Assign single authoritative ownership by shared reason to change

Keep one authoritative home for each rule, invariant, calculation, baseline
setup, or explanation that expresses the same meaning and must change together
when that meaning evolves. Reference or invoke that single owner rather than
maintaining hand-copied duplicates that silently drift during later updates.

Decide consolidation from **shared reason to change**, not surface textual or
syntactic similarity. Two implementations, fixtures, configurations, or
passages that currently look alike but obey independently governed policies,
contracts, or lifecycle boundaries must stay separate so changing one does not
silently alter or couple the other.

For example, two code paths enforcing the same billing rounding rule belong to
one shared owner so a policy change updates both together, whereas a request
timeout and a cache lifetime that both currently equal `30` seconds represent
independent policies and remain separate. Likewise, a reusable policy shared
by several workflows belongs at one authoritative reference linked by each
consumer, while two distinct procedures with independent stopping contracts
keep separate rules even when their wording currently looks parallel.

## Organize by independently changing semantic owners

Place new or revised content with the module, test suite, document, workflow,
or configuration whose contract owns that responsibility and changes for the
same reasons—never by pull request, ticket, release wave, change event, or a
catch-all topic label. Appending unrelated fixes into a PR-themed file or into
whichever artifact was touched last tangles independent responsibilities,
creates mega-file sprawl, and leaves future maintainers unable to predict
where a rule lives or what an edit affects.

Keep process and change history—review discussions, superseded designs,
temporary rollout status, task checklists, and ticket context—in the event
records that own those events (such as commits, pull requests, issues, or
decision records). Express live maintained artifacts directly in their current
state, including during in-place edits, without embedding old-versus-new
contrasts, negated superseded wording, or review-thread defenses into live
code, tests, commentary, documentation, or instructions.

Genuinely shared cross-cutting mechanisms or representative end-to-end
integration boundaries have their own semantic ownership and legitimately stay
together. Decide placement by shared contract and reason to change, not by an
arbitrary cap on how many consumers use a file.

## Make intent, prerequisites, and boundaries explicit at the point of use

Assume the next maintainer—human or Agent—did not participate in authoring and
will read the artifact directly without reconstructing ticket threads, chat
history, or prior revisions. State or surface intent, required prerequisites,
applicability conditions, invariants, side effects, and boundaries directly
where readers use or modify the artifact.

Do not scatter interdependent conditions across distant sections or bury a
late caveat that silently narrows or overturns an earlier statement. Distinguish
what the artifact itself owns and guarantees from what it leaves to callers,
upstream contracts, or surrounding configuration. When a non-obvious constraint
or exception must hold, state the condition and consequence locally so future
edits do not break it unintentionally.

Define each artifact from its own contract, goals, and non-obvious invariants
rather than hardcoding external, cross-boundary, or runtime specifics owned
elsewhere. Apply one shared standard across code, tests, automation,
documentation, and Agent guidance: keep each volatile path, layout, step
sequence, key, schema field, peer name, tool name, or inventory at its single
authoritative owner; prefer static bindings, mechanical synchronization checks,
or runtime discovery so upstream changes cannot drift silently; and hardcode a
concrete external or runtime detail only when omitting it leaves the consumer
or reader unable to fulfill the contract, isolating that necessary literal at
the narrowest owning boundary.

## Bound restructuring to authorized scope

Structural coherence never authorizes expanding the task's semantic scope or
mutating unrelated artifacts. Limit every reorganization, consolidation,
rename, or split strictly to the responsibilities and mutation boundary
authorized for the current task.

Preserve external contracts—public interfaces, serialized formats, CLI options,
routes, exported symbols, compatibility guarantees, and observable behavior
outside the accepted semantic change—unless changing them is explicitly
authorized. Leave unrelated out-of-scope modules, files, or pre-existing debt
untouched.

When achieving structural coherence requires crossing into an independent
owner, changing an external contract, or expanding the authorized boundary, do
not expand scope silently: keep the authorized work clean and report the
broader structural finding and options to the decision owner.

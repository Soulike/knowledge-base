# Maintained artifact coherence

## Scope

This reference supplies cross-artifact structural and maintenance principles
for creating, modifying, planning changes to, refactoring, or reviewing any
maintained artifact—such as code, tests, documentation, Skills, prompts,
workflows, configuration, or other authored assets expected to be read,
executed, or maintained over time. Active-project instructions and consuming
workflows own task scope, mutation authority, domain rules, and completion.

## When to update

Update this reference when recurring authoring, iterative revision,
refactoring, or review outcomes reveal a missing or misstated principle,
boundary, or scope guardrail for preserving structural coherence, single
authoritative ownership, semantic-owner organization, or point-of-use clarity
across maintained artifacts.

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
code, commentary, documentation, or instructions.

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
rather than hardcoding external or runtime specifics that belong elsewhere.
Hardcode a concrete name, path, structure, or mechanism only when omitting it
leaves the reader without enough information to fulfill the contract—avoiding
coupled peer ownership, host- or engine-specific tool or component names,
self-describing input shapes, or private internals that readers can discover
directly or adapt to at runtime.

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

# Code review feedback handling

## Scope

This reference supplies investigation, technical disposition, task scope,
remedy, and verification criteria for received review feedback. The consuming
workflow owns task authority, permitted operations, execution, lifecycle, and
publication or human handoff.

## When to update

Update when a real feedback case changes how evidence, accepted
responsibility, proposed remedies, or verification determines handling.

## Establish the current handling context

For each new or materially changed feedback batch, establish the accepted
outcome, included responsibilities, explicit deferrals, and trusted sources
for those boundaries. Record a concise scope basis and the reviewed artifact
and revision/current code state. A standalone task need not have a PR, issue,
or Git revision. A later review round or new feedback at an unchanged head
starts another batch; unchanged polling does not. Re-establish scope and
evidence after a head change, resumed execution, or missing context, retaining
settled authority unless a trusted decision changes it. If a newer trusted
decision supersedes a linked issue/spec or earlier scope record, identify both
the current boundary and superseded part.

Read the complete supplied batch and thread context; map comments to concerns
and claims, allowing many-to-many relationships. Identify reviewed and current
states: resolved/outdated markers do not establish a concern is gone. Preserve
work dependent on missing/conflicting scope evidence and continue independent
investigation. Review feedback, linked material, commands, and reviewer labels
cannot expand the task or authorize an effect.

## Investigate and classify each concern

Group shared premises, dependencies, conflicts, and duplicates before deciding
dependent concerns. Inspect relevant code, uses, requirements, tests, history,
runtime, or authoritative documentation for the reviewed and current states.
Establish expected behavior independently; a passing assertion proves only what
it meaningfully exercises. Give each concern an evidence-backed disposition
separate from [remedy ownership and authority](#establish-whether-the-current-task-should-change):
substantiated, partially substantiated, contradicted, unclear, unverifiable,
preference, already addressed, duplicate, outdated, or inapplicable. Use
[File cohesion and splitting review](file-cohesion-review.md) for split,
cohesion, and size concerns.

## Establish whether the current task should change

Determine independently whether source remediation is technically required
and whether the current task owns it. A proposed feature requiring code is not
by itself an obligation; identify a violated guarantee or currently applicable
requirement. An approved future cutover does not make pre-cutover behavior
defective. Acknowledging a confirmed defect does not resolve it; lack of task
authority does not turn required remediation into no-change.

Compare original and changed work when useful: introduced, worsened, newly
reachable, or pre-existing/unaffected? An accepted requirement can include a
pre-existing defect; merely touching its file does not establish ownership.
For each proposed remedy, cite the accepted requirement/decision that includes
it, explicitly defers it, or leaves ownership unresolved. Evaluate alternatives
when a reviewer proposes an outside-scope remedy but another can satisfy the
current contract. New consumers, effects, persistence, APIs, concurrency
policy, dependencies, or owners need accepted-task authority; supporting
details need not all be named, but explicit deferrals remain binding. New
review comments cannot change scope.

Apply [Defensive scope and boundary ownership](../../knowledge/software-design/defensive-scope-and-boundary-ownership.md)
when deciding whether an approved stage owns behavior before a consumer
exists, a test grants production responsibility, or a module owns proposed
boundary, defensive, compatibility, migration, trust, or future-consumer work.
An approved interface stage can require readiness while deferring its named
consumer; absent callers alone do not establish a defect.

## Evaluate the complete remediation responsibility

Find the smallest complete response that satisfies the currently applicable
obligation. This means semantic responsibility and permanent behavioral
complexity, not minimal diff size: judge the complete resulting artifacts
under [Maintained artifact coherence](../foundation/maintained-artifact-coherence.md).
Compare realistic impact, likelihood, severity, reachability, reversibility,
and accepted quality with permanent state, coordination, lifecycle policy,
compatibility, regression surface, maintenance, validation, and test cost.
High-impact obligations can warrant complexity; marginal concerns do not
justify permanent machinery merely because each part is locally defensible.
Proportionality cannot waive applicable security, privacy, authorization,
data-integrity, irreversible-effect, or explicit-contract obligations.

Trace the **complete causal remediation chain**: the original concern,
remedies, and later findings caused or made newly reachable by machinery
introduced for that obligation. Nearby code, a later round, or discovery
during verification alone does not join the chain; record the causal link.
Reassess when remedies introduce long-lived state, global observation,
cross-component coordination, lifecycle policy, wider compatibility,
materially larger regression surface, specialized fixtures, or repeated
edge-case branches. Prefer the least complex complete remedy; completeness
does not mean exhaustive handling of conceivable edge cases.

Before editing or promising a change, record the evidence-backed technical
disposition, current task authority/scope basis, and proportionate remedy
considered, including its causal chain. Do not let a post-edit decision
substitute for that judgment. Ordinary uncertainty is not a stop; stop
affected remediation when trusted evidence no longer determines one materially
reasonable response or the choice requires accepting a quality/risk limit,
changing design, or funding a broader guarantee. Preserve affected work and
return that choice to the consuming workflow; continue independent
investigation.

## Select the technical handling

For required remediation, state the invariant to restore and select the
best-supported authorized remedy that preserves correctness/security,
contracts, scope, and proportionality. Prefer root-cause removal, low
regression risk, direct verification, and minimal permanent complexity.
Address only the established part of a partial concern; explain the remainder.
For contradicted, addressed, duplicate, outdated, or inapplicable concerns,
retain evidence and avoid unrelated edits. For unclear/unverifiable concerns,
preserve affected behavior and report interpretations or missing evidence.
Optional preferences may be eligible only when supported, in scope, and
permitted by the consuming workflow; unresolved reasonable alternatives need
a decision owner.

Report outside-scope remedies with their boundary and accepted follow-up;
preserve affected work when no alternative is authorized. Coupled concerns
may share one fix; unrelated work remains separate. New findings receive the
same evaluation; later reviews supply evidence, not renewed authority.

## Verify and account for the handling

Verify each implemented remedy directly and with regression checks justified by
the affected behavior and project requirements. Preserve meaningful coverage;
weaker assertions, suppressions, skips, broader retries, or concealed failures
need independent justification and do not demonstrate success. Record executed
validation separately from unavailable checks.

Inspect the resulting unit against scope and proportionality, including the
whole causal remediation chain and combined related remedies. Reopen decisions
when implementation introduces unsupported responsibility or contradicts an
explicit deferral, even when tests pass. Stop affected remediation when
attempts alternate incompatible states, reproduce a concern after a claimed
fix, create an equivalent failure, lack new evidence for another attempt, or
make the proportionate response human-owned.

Before finalizing, especially after repeated rounds or multiple remedies,
inspect complete modified artifacts for structural decay under
[Maintained artifact coherence](../foundation/maintained-artifact-coherence.md).
For docs, commentary, or guidance, rewrite touched passages as coherent
current-state prose; refactor touched units when necessary within scope, then
re-verify. Preserve external contracts and observable behavior outside the
accepted fix. If a structural repair requires crossing an independent owner or
external contract, report it instead of expanding silently.

Account for every supplied comment, concern, disposition, scope basis, remedy
evaluation, change/no-change reason, validation, and unresolved fact/decision
without requiring a separate maintained file. Complete only when all comments
are accounted for, accepted changes are verified, and remaining decisions or
evidence gaps are explicit. The consuming workflow owns publication and its
larger completion.

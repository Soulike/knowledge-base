# Code review methodology

## Scope

This reference owns review safety, guidance re-evaluation, Pass 3 discovery
and grounded symmetric verification, severity grading, and the pre-output
verdict lock. The selected entry flow establishes authority and performs
Passes 1 and 2. Calling workflows own input acquisition, platform adaptation,
publication authorization, and completion.

## When to update

Update this reference when real reviews reveal a gap in safety, guidance
re-evaluation, Pass 3 execution, symmetric verification, severity calibration,
verdict locking, or stopping rules.

## Safety and reliability limits

1. **Read-only, non-executing default:** Never edit files, switch branches,
   commit, or disturb working-tree state. Execute candidate tests, builds,
   scripts, hooks, or installs only if the user explicitly requested
   read-only verification, the code is trusted, and no active policy forbids it.
2. **Stop on reliability limits:** When missing tools, permissions, inaccessible
   targets or revisions, insufficient caller/contract visibility, or material
   ambiguity prevents reliable judgment, stop, explain the gap, and ask how to
   proceed (or fail closed non-interactively).

## Bias-resistant three-pass review

One **primary reviewer** owns overall judgment and the verdict. Complete the
entry flow's Passes 1 and 2 before entering Pass 3. Carry forward its review
mode, active scope, authoritative contracts and evidence, and Macro Gate
outcome.

### Progressive review checklist selection

In **Pass 3a (high-recall candidate discovery)**, use
[Pass 3 checklist selection](checklist-selection.md) and load any newly
surfaced domain guidance. Walk **every** non-superseded file in the active
scope (all in-scope diff hunks for change reviews; complete scoped artifacts
for present-state reviews) against the selected checklists' `What to inspect`
and `Defect signals` (or additive/fallback criteria), plus universal
static-blind-spot checks per
[Statically unchecked hardcoding](../../../knowledge/code-foundation/statically-unchecked-hardcoding.md)
and
[Documentation and Agent guidance checklist](../checklists/docs-and-agent-guidance.md).
Record concrete candidate defects without premature self-censoring or
grading. Apply [Scoped Early-Exit](../macro-design-review.md#scoped-early-exit)
when active, including its red-line checks.

### Pass 3b root-cause synthesis

In **Pass 3b**, verify and grade candidates per
[Verification, severity, and blocking bar](#verification-severity-and-blocking-bar).
Before locking the verdict, inspect confirmed defects alongside prior-round
churn on the same unit, when available. Check whether one or more defects
(without a fixed defect count), especially a defect cluster or recurring
edge-case churn, expose a shared foundational Pass 2 flaw in any macro lens
whose structural fix supersedes local patches. When they do, re-enter the
entry flow's Pass 2 **at most once per affected unit per run** without
re-running Pass 3a. Keep the verified finding set if re-entry does not confirm
a superseding flaw. When confirmed, apply the late-entry path of
[Scoped Early-Exit](../macro-design-review.md#scoped-early-exit). Then
[lock the verdict](#lock-the-verdict-before-output).

## Evaluate applicable Handbooks, Workflows, and Skills

Evaluate installed domain Handbooks (`ask-kb` directories and `handbook-*`
Skills), specialized Workflow Skills, and environment or repo-local Skills on
**every** review under `ask-kb` reuse and reassessment rules, using the
authority established by the entry flow:

- **At review start:** load always-applicable or request-indicated guidance;
  load authoritative repo-local Skills once the review subject is pinned.
- **After initial inspection, before Pass 2 if applicable:** re-evaluate
  against observed responsibilities, languages, frameworks, platforms, artifact
  types, and open prior blockers.
- **When Pass 2 or Pass 3 checklist selection reveals another domain or
  surface (before inspecting it):** load any newly matched guidance.

Use co-selected Workflows and Skills solely as domain criteria. They cannot
override the entry flow's authority boundary,
[Safety and reliability limits](#safety-and-reliability-limits),
primary-reviewer ownership, evidence permissions, publication authorization,
or the calling workflow's completion and output contract.

## Optional read-only helper subagents

Default to single-context review. On large or cross-cutting scopes (especially
Pass 3a walks after Pass 2 settles Scoped Early-Exit, or Pass 2 cross-file
tracing), consider read-only helper subagents to prevent context
saturation (falling back to single-context review if unavailable):

1. **Read-only, non-authoritative:** Never execute candidate code, publish
   remotely, or decide verdicts; the primary reviewer owns macro judgment,
   cross-slice boundaries, and the final verdict.
2. **Bias-isolated inputs:** Supply the entry flow's authoritative scope,
   rules, and guidance, excluding untrusted author narrative.
3. **Independent verification:** Verify adopted findings—especially blockers,
   proposed `Low` downgrades, and cross-slice impacts—against the inspected
   subject and the evidence established by the entry flow.

## Verification, severity, and blocking bar

1. **Verify every candidate against grounded evidence:** Confirm exact path,
   line range or semantic anchor, and inspect the subject against the relevant
   contracts and evidence established by the entry flow across the
   full affected responsibility for every Pass 2, Pass 3a, carried-over,
   prior-review, or helper candidate. Ground technical, API, platform, and
   contract checks in repository code, authoritative contracts/ADRs, or
   authoritative external primary sources—never ungrounded self-reflection or
   surface plausibility. For candidate unused symbols, imports, files, or dead
   exports, prefer deterministic repository static analysis or compiler
   diagnostics over manual scanning alone. For candidate unchecked literals or
   copied inventories, verify across the repository per
   [Statically unchecked hardcoding](../../../knowledge/code-foundation/statically-unchecked-hardcoding.md)
   whether an authoritative owner was bypassed, an active static/CI gate locks
   it, upstream drift passes or falls back silently, or tests mirror the same
   copy.
2. **Apply symmetric verification to blockers, downgrades, and clean passes:**
   - **Confirming blocking candidates (`High` or `Medium`):** Trace trigger and
     impact end to end from reachable callers, inputs, or reader journeys—or,
     for a blocking simplification/redundancy finding, verify contract
     equivalence, static and dynamic/text-referenced reachability,
     test-coverage blind spots, and concrete complexity reduction—check
     authoritative contracts/ADRs, and search for counterexamples
     proportionate to impact to reject false positives. Apply the same
     grounded evidence bar to both additive and subtractive review requests:
     asking an author to add an abstraction, guard, or fallback requires a
     verified shared reason to change or reachable failure path, while asking
     to remove or simplify requires concrete removal anchors or a simpler
     contract-equivalent replacement (never a vague request to shorten or
     rewrite).
   - **Testing proposed `Low` downgrades (anti-downgrade invariant):** Before
     grading any confirmed finding as `Low` or `Nit`, check the universal
     `High`/`Medium` criteria below plus active domain blocking floors in
     [Macro design review](../macro-design-review.md#concrete-evidence-and-authorized-scope-blocking-bar),
     [File cohesion and splitting review](../file-cohesion-review.md#triage-split-responsibility-and-severity),
     and selected Pass 3 checklists' `Severity calibration`. Keep every
     confirmed in-scope defect, factual/semantic inaccuracy, contract
     violation, or missing required protection at `Medium` or `High`—never
     downgrade because a workaround exists, only a non-default path is
     affected, the scope is small, the artifact is docs/config/tests, or out of
     reluctance to block.
   - **Falsifying proposed `Looks good` clean passes:** Before concluding no
     blocking defects exist, actively challenge the subject with at least
     one concrete falsification check against in-scope behavior, contract
     boundaries, or technical claims (constructing a reachable failure
     counterexample and testing it against actual code/contracts, or verifying
     key technical claims against authoritative primary sources). Emit a clean
     pass only when the subject **withstands** that check.
3. **Filter and deduplicate:** Reject disproved false positives, ungrounded
   speculation, and settled or explicitly deferred items; merge overlapping
   findings once at the highest confirmed severity and omit rejected false
   positives from output.
4. **Universal severity rubric:** Grade confirmed findings on a four-tier
   domain-agnostic scale, delegating domain blocking floors and `Low`
   boundaries to
   [Macro design review](../macro-design-review.md#concrete-evidence-and-authorized-scope-blocking-bar),
   [File cohesion and splitting review](../file-cohesion-review.md#triage-split-responsibility-and-severity),
   and active Pass 3 checklists' `Severity calibration`:
   - **`High` (blocking):** Confirmed defect causing severe, systemic, or
     irreversible harm (safety, security, data/state integrity, availability,
     or unauthorized external contract breakage) or breaking/bypassing a
     required verification or enforcement gate.
   - **`Medium` (blocking):** Any confirmed in-scope defect, factual or
     semantic inaccuracy, contract violation, missing required protection, or
     non-authoritative silent-drift hardcoding (per
     [Statically unchecked hardcoding](../../../knowledge/code-foundation/statically-unchecked-hardcoding.md),
     excluding its valid literal boundaries) causing reachable failure,
     misleading callers/readers, or introducing material maintenance
     regression.
   - **`Low` (optional):** Strictly reserved for optional improvements to an
     already-correct, contract-compliant subject with no defect, inaccuracy, or
     required-protection gap.
   - **`Nit` (optional):** Negligible polish with no meaningful engineering
     impact.

### Lock the verdict before output

Combine newly verified findings, verified blockers that remain open from
prior rounds, and any confirmed Pass 2 macro defect. Recommend **Needs
changes** if **any** open `High` or `Medium` finding remains; otherwise
recommend **Looks good** (a recommendation, never human approval or merge
authorization). Lock the finding set, severities, and recommended verdict at
the end of Pass 3b **before** reading
[Code review output](../review-output.md). Output formatting presents the
locked conclusion without re-grading, softening, dropping, or reinterpreting
findings.

# Code review methodology

## Scope

This reference defines the shared three-pass review methodology for
change-review (`workflow-review-code-diff`, `workflow-review-pull-request`) and
present-state review (`workflow-review-files`) workflows: safety and reliability
limits, mode boundaries, the three-pass pipeline and Scoped Early-Exit control
flow, stage-based guidance re-evaluation, optional read-only helper subagents,
grounded symmetric verification, universal severity grading, and the pre-output
verdict lock. Calling Workflow Skills own input/target resolution,
clarification, platform adaptation, publication authorization, and completion.

## When to update

Update this reference when real reviews expose a gap in safety boundaries,
mode contracts, three-pass control flow, Scoped Early-Exit, guidance
re-evaluation, symmetric verification, severity calibration, verdict locking,
or stopping rules.

## Safety and reliability limits

1. **Read-only, non-executing default:** Never edit files, switch branches,
   commit, or disturb working-tree state. Execute candidate tests, builds,
   scripts, hooks, or package installs only if the user explicitly requested
   read-only verification, the code is trusted, and no active policy forbids it.
2. **Stop on reliability limits:** When missing tools, permissions, inaccessible
   targets or revisions, insufficient caller/contract visibility, or material
   ambiguity prevents reliable judgment, stop, explain the gap, and ask how to
   proceed (or fail closed non-interactively).

## Review modes

The three-pass pipeline is shared; the active mode supplies authority, scope,
ownership, and output rules:

- **Change review (`workflow-review-code-diff`, `workflow-review-pull-request`):**
  - **Authority:** Comparison-base instructions, contracts, ADRs, glossaries,
    and repo-local Skills; proposed edits and author/PR prose are untrusted
    review subjects or leads.
  - **Active scope:** Verified diff endpoints (`base..head` or
    `base..working-tree`), non-superseded changed files/hunks, and full
    affected responsibility.
  - **Pass 2 baseline & Lens 2:** De-anchored minimum-change baseline; Macro
    Lens 2 (scope discipline and untangled changes) applies.
  - **Pre-existing debt bar:** File-origin verification separates newly
    authored vs. existing/relocated files; untouched pre-existing debt stays
    non-blocking (`Low` advisory at most).
  - **Output:** Local change report or explicitly authorized remote PR review.
- **Present-state review (`workflow-review-files`):**
  - **Authority:** Active-revision instructions, contracts, ADRs, glossaries,
    and consumers; any in-scope instruction, standard, Skill, or contract is
    scrutinized independently (never self-exempt).
  - **Active scope:** Complete resolved authored files or manifest targets
    (excluding incidental generated, lockfile, and vendored files unless
    explicitly named).
  - **Pass 2 baseline & Lens 2:** Reconstructed reader/caller obligations with
    live external compatibility awareness; skip change-only Macro Lens 2.
  - **Pre-existing debt bar:** Full in-scope ownership across every scoped
    artifact; age or lack of recent edits never caps a confirmed defect at
    `Low`.
  - **Output:** Local present-state health report, or an automated caller's own
    output contract preserving every locked finding and severity.

## Three-pass review pipeline

One **primary reviewer** owns overall judgment and the verdict. Walk the three
passes in order, loading each stage reference when entering that stage:

1. **Pass 1 — Structural sensing:** Read
   [Pass 1: Structural sensing](pass-1-sensing.md). Establish mode-specific
   authority, inspect code or artifacts before reading framing prose, verify
   file origin in change reviews, and read complete affected responsibilities
   (callers, reader entrypoints, contracts, ADRs, and sibling utilities) to form
   a provisional map of structure, obligations, and risks.
2. **Pass 2 — Context reconciliation and Macro Gate:** Re-evaluate applicable
   guidance per
   [Evaluate applicable Handbooks, Workflows, and Skills](#evaluate-applicable-handbooks-workflows-and-skills),
   then read [Pass 2: Macro design review](pass-2-macro.md). Reconcile
   requirements or obligations and the simplest coherent design baseline, run
   the applicable Macro lenses across the full authorized scope (never skipping
   by size), and settle the Macro Gate outcome (`sound`, `blocking`, or
   `early-exit (micro deferred)` per [Scoped Early-Exit](#scoped-early-exit)).
3. **Pass 3 — Discovery (`3a`) followed by grounded symmetric verification and
   verdict lock (`3b`):**
   - **Pass 3a (high-recall candidate discovery):** Read
     [Pass 3: Checklist selection](pass-3-checklists.md), load any newly
     surfaced domain guidance, and walk **every** non-superseded file in the
     active scope (all in-scope diff hunks for change reviews; complete scoped
     artifacts for present-state reviews) against selected checklists'
     `What to inspect` and `Defect signals` (or additive/fallback criteria),
     plus universal static-blind-spot checks per
     [Statically unchecked hardcoding](../../knowledge/code-foundation/statically-unchecked-hardcoding.md)
     and
     [Documentation and Agent guidance checklist](checklists/docs-and-agent-guidance.md).
     Record concrete candidate defects without premature self-censoring or
     grading, applying [Scoped Early-Exit](#scoped-early-exit) when active.
   - **Pass 3b (grounded symmetric verification, root-cause synthesis, and
     verdict lock):** Verify and grade every candidate per
     [Verification, severity, and blocking bar](#verification-severity-and-blocking-bar).
     Before locking the verdict, inspect confirmed defects alongside prior-round
     churn on the same unit (when available) to check whether one or more
     defects—especially a defect cluster or recurring edge-case churn—expose a
     shared foundational Pass 2 flaw in any macro lens whose structural fix
     supersedes local patches. When they do, re-enter
     [Pass 2: Macro design review](pass-2-macro.md) **at most once per affected
     unit per run** without re-running Pass 3a (keeping the existing verified
     finding set if re-entry does not confirm a superseding flaw). When
     confirmed, apply the late-entry path of
     [Scoped Early-Exit](#scoped-early-exit). Then
     [lock the verdict](#lock-the-verdict-before-output) before reading
     [Code review output](review-output.md).

## Scoped Early-Exit

Trigger **Scoped Early-Exit** when a confirmed blocking (`High`/`Medium`)
foundational macro defect—verified for contract equivalence and test blind
spots—will replace, delete, or substantially restructure affected
implementation or maintained-artifact content (**superseded areas**). When a
blocking macro defect leaves the retained structure intact (for example,
reverting one unrelated file or trimming one localized block), run full Pass 3
instead.

Scoped Early-Exit has two entry paths that share the same
`early-exit (micro deferred)` outcome and **deferred micro scope**:

- **Initial Pass 2 entry (skipped micro checks):** Line-level Pass 3 inspection
  inside superseded areas is unperformed in this round; Pass 3 runs only on
  independent non-superseded areas and the three red lines across the full
  scope.
- **Late Pass 3b re-entry (completed-but-withheld micro work):** When bounded
  Pass 3b root-cause synthesis confirms a superseding foundational flaw after
  Pass 3a discovery and Pass 3b verification already ran, non-red-line local
  patch findings inside the superseded areas are folded concisely into the
  elevated macro blocker as cost evidence and **withheld** as standalone
  findings (without re-running Pass 3a).

Under **Scoped Early-Exit**:

1. **Defer standalone micro findings inside superseded areas:** Record the
   superseded areas by durable semantic anchor (**deferred micro scope**) and
   disclose them in the summary—accurately stating whether line-level micro
   checks were skipped in Pass 2 or completed with non-red-line local findings
   withheld after late Pass 3b escalation. (Follow-up incremental change
   reviews backfill deferred micro scope once the blocker resolves or is
   withdrawn; present-state reviews simply disclose deferred scope without
   requiring a follow-up round.)
2. **Report independent non-superseded areas normally** across the active
   Pass 3 scope and matching checklists (checking them in Pass 3 on Pass 2
   entry, or preserving already-verified findings on late Pass 3b entry).
3. **Report three cross-cutting red lines across the entire scope (including
   superseded areas)** immediately:
   - **Security and trust-boundary violations** (auth bypasses, injection, path
     traversal, secret exposure, unsafe trust transitions);
   - **Irreversible data or migration hazards** (data loss/corruption,
     destructive persisted-state changes, irreversible harmful side effects);
   - **Test tampering or reward hacking** (weakened/deleted/skipped assertions,
     visible-test shortcuts, or tests altered to fit defective code).

## Evaluate applicable Handbooks, Workflows, and Skills

Evaluate installed domain Handbooks (`ask-kb` directories and `handbook-*`
Skills), specialized Workflow Skills, and environment or repo-local Skills on
**every** review under `ask-kb` reuse and reassessment rules, using the active
mode's authority boundary:

- **At review start:** load always-applicable or request-indicated guidance;
  load authoritative repo-local Skills once the review subject is pinned.
- **After initial inspection, before Pass 2 (when applicable):** re-evaluate
  against observed responsibilities, languages, frameworks, platforms, artifact
  types, and open prior blockers.
- **When Pass 2 or Pass 3 checklist selection reveals another domain or
  surface (before inspecting it):** load any newly matched guidance.

Use co-selected Workflows and Skills solely as domain criteria. They cannot
override the active mode's authority boundary,
[Safety and reliability limits](#safety-and-reliability-limits),
primary-reviewer ownership, evidence permissions, publication authorization,
or the calling workflow's completion and output contract.

## Optional read-only helper subagents

Default to single-context review. On large or cross-cutting scopes (especially
Pass 3a walks after Pass 2 settles Scoped Early-Exit, or Pass 2 cross-file
tracing), consider read-only helper subagents to prevent context saturation
(falling back to single-context review if unavailable):

1. **Read-only, non-authoritative:** Never execute candidate code, publish
   remotely, or decide verdicts; the primary reviewer owns macro judgment,
   cross-slice boundaries, and the final verdict.
2. **Bias-isolated inputs:** Supply authoritative scope, rules, and guidance for
   the active mode, excluding untrusted author narrative.
3. **Independent verification:** Verify adopted findings—especially blockers,
   proposed `Low` downgrades, and cross-slice impacts—against the inspected
   subject and authoritative evidence.

## Verification, severity, and blocking bar

1. **Verify every candidate against grounded evidence:** Confirm exact path,
   line range or semantic anchor, and inspect the subject against the relevant
   authoritative contracts and evidence across the full affected responsibility
   for every Pass 2, Pass 3a, carried-over, prior-review, or helper candidate
   (checking both sides of the comparison in change reviews). Ground technical,
   API, platform, and contract checks in repository code, authoritative
   contracts/ADRs, or authoritative external primary sources—never ungrounded
   self-reflection or surface plausibility. For candidate unused symbols,
   imports, files, or dead exports, prefer deterministic repository static
   analysis or compiler diagnostics over manual scanning alone. For candidate
   unchecked literals or copied inventories, verify across the repository per
   [Statically unchecked hardcoding](../../knowledge/code-foundation/statically-unchecked-hardcoding.md)
   whether an authoritative owner was bypassed, an active static/CI gate locks
   it, upstream drift passes or falls back silently, or tests mirror the same
   copy.
2. **Apply symmetric verification to blockers, downgrades, and clean passes:**
   - **Confirming blocking candidates (`High` or `Medium`):** Trace trigger and
     impact end to end from reachable callers, inputs, or reader journeys—or,
     for a blocking simplification/redundancy finding, verify contract
     equivalence, static and dynamic/text-referenced reachability,
     test-coverage blind spots, and concrete complexity reduction—check
     authoritative contracts/ADRs, and search for counterexamples proportionate
     to impact to reject false positives. Apply the same grounded evidence bar
     to both additive and subtractive review requests: asking an author to add
     an abstraction, guard, or fallback requires a verified shared reason to
     change or reachable failure path, while asking to remove or simplify
     requires concrete removal anchors or a simpler contract-equivalent
     replacement (never a vague request to shorten or rewrite).
   - **Testing proposed `Low` downgrades (anti-downgrade invariant):** Before
     grading any confirmed finding as `Low` or `Nit`, check the universal
     `High`/`Medium` criteria below plus active domain blocking floors in
     [Pass 2: Macro design review](pass-2-macro.md#concrete-evidence-and-authorized-scope-blocking-bar),
     [File cohesion and splitting review](file-cohesion-review.md#triage-split-responsibility-and-severity),
     and selected Pass 3 checklists' `Severity calibration`. Keep every
     confirmed in-scope defect, factual/semantic inaccuracy, contract
     violation, or missing required protection at `Medium` or `High`—never
     downgrade because a workaround exists, only a non-default path is
     affected, the scope is small, the artifact is docs/config/tests, or out of
     reluctance to block.
   - **Falsifying proposed `Looks good` clean passes:** Before concluding no
     blocking defects exist, actively challenge the subject with at least one
     concrete falsification check against in-scope behavior, contract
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
   [Pass 2: Macro design review](pass-2-macro.md#concrete-evidence-and-authorized-scope-blocking-bar),
   [File cohesion and splitting review](file-cohesion-review.md#triage-split-responsibility-and-severity),
   and active Pass 3 checklists' `Severity calibration`:
   - **`High` (blocking):** Confirmed defect causing severe, systemic, or
     irreversible harm (safety, security, data/state integrity, availability,
     or unauthorized external contract breakage) or breaking/bypassing a
     required verification or enforcement gate.
   - **`Medium` (blocking):** Any confirmed in-scope defect, factual or
     semantic inaccuracy, contract violation, missing required protection, or
     non-authoritative silent-drift hardcoding (per
     [Statically unchecked hardcoding](../../knowledge/code-foundation/statically-unchecked-hardcoding.md),
     excluding its valid literal boundaries) causing reachable failure,
     misleading callers/readers, or introducing material maintenance
     regression.
   - **`Low` (optional):** Strictly reserved for optional improvements to an
     already-correct, contract-compliant subject with no defect, inaccuracy, or
     required-protection gap.
   - **`Nit` (optional):** Negligible polish with no meaningful engineering
     impact.

### Lock the verdict before output

Combine newly verified findings, verified blockers that remain open from prior
rounds, and any confirmed Pass 2 macro defect. Recommend **Needs changes** if
**any** open `High` or `Medium` finding remains; otherwise recommend **Looks
good** (a recommendation, never human approval or merge authorization). Lock
the finding set, severities, and recommended verdict at the end of Pass 3b
**before** reading [Code review output](review-output.md). Output formatting
presents the locked conclusion without re-grading, softening, dropping, or
reinterpreting findings.

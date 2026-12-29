# Code review verification, severity, and verdict lock

## Scope

This reference owns grounded candidate verification, symmetric verification
(confirming blockers, testing proposed `Low` downgrades, and falsifying
proposed clean passes), filtering and deduplication, the universal severity
rubric, and the pre-output verdict lock for change-review and present-state
review workflows. Read it before confirming and grading blocking Justification
or Design findings, when entering Implementation Verification, and before
locking the verdict prior to [Code review output](review-output.md).

## When to update

Update this reference when reviews expose a gap in grounded evidence
verification, symmetric verification, severity calibration, or verdict locking.

## Verification, severity, and blocking bar

1. **Verify every candidate against grounded evidence:** Confirm exact path,
   line range or semantic anchor, and inspect the subject against authoritative
   contracts and evidence across the full affected responsibility for every
   Justification, Design, Discovery, carried-over, prior-review, or helper
   candidate (checking both sides of the comparison in change reviews). Ground
   technical, API, platform, and contract checks in repository code,
   authoritative contracts/ADRs, or authoritative external primary sources—never
   ungrounded self-reflection or surface plausibility. For candidate unused
   symbols, imports, files, or dead exports, prefer deterministic repository
   static analysis or compiler diagnostics over manual scanning alone. For
   candidate unchecked literals or copied inventories, verify across the
   repository per
   [Statically unchecked hardcoding](../../knowledge/code-foundation/statically-unchecked-hardcoding.md)
   whether an authoritative owner was bypassed, an active static/CI gate locks
   it, upstream drift passes or falls back silently, or tests mirror the same
   copy.
2. **Apply symmetric verification to blockers, downgrades, and clean passes:**
   - **Confirming blocking candidates (`High` or `Medium`):** Judge whether a
     defect holds against the **owning unit's admitted interface, contract, and
     domain invariants** per
     [Make each module self-contained across its interface](../../knowledge/code-foundation/module-responsibility-and-interfaces.md#make-each-module-self-contained-across-its-interface),
     checking authoritative contracts/ADRs and counterexamples proportionate to
     impact. Trace callers, inputs, reader journeys, and downstream effects to
     calibrate severity (`High` vs. `Medium`)—rejecting a candidate only when
     the unit's own boundary excludes the state or the behavior is the intended
     authoritative contract, never because current callers happen not to
     trigger it or downstream fallbacks/outer controls currently limit blast
     radius. Hold additive and subtractive requests to the same evidence bar:
     adding an abstraction, guard, or fallback requires a verified shared
     reason to change or a contract-admitted failure path; removing or
     simplifying compliant code requires verified contract equivalence, static
     and dynamic/text-referenced caller reachability, **test-coverage blind
     spots** checked so weak tests never mask a live edge case, and concrete
     removal anchors or a simpler contract-equivalent replacement (never a
     vague `"simplify"` prompt)—whereas Justification rejections require concrete
     observable proof of unsoundness, mismatch, or net carrying cost rather
     than equivalence to a broken premise. Note uncertainty rather than
     demanding deletion when evidence suggests a plausible external consumer,
     dynamic entry point, or unresolved compatibility obligation outside local
     verification.
   - **Testing proposed `Low` downgrades (anti-downgrade invariant):** Before
     grading any confirmed finding as `Low` or `Nit`, check the universal
     `High`/`Medium` rubric and active domain blocking floors in item 4 below.
     Never downgrade a confirmed blocking defect because a workaround exists,
     current callers do not trigger it, a fallback or outer control limits
     blast radius, only a non-default path is affected, the scope is small, the
     artifact is docs/config/tests, or out of reluctance to block.
   - **Falsifying proposed `Looks good` clean passes:** Before concluding no
     blocking defects exist, actively challenge the subject with at least one
     concrete falsification check against in-scope behavior, contract
     boundaries, or technical claims (constructing a failure counterexample
     admitted by the owning contract and testing it against actual
     code/contracts, or verifying key technical claims against authoritative
     primary sources). Emit a clean pass only when the subject **withstands**
     that check.
3. **Filter and deduplicate:** Reject disproved false positives, ungrounded
   speculation, and settled or explicitly deferred items; merge overlapping
   findings once at the highest confirmed severity and omit rejected false
   positives from output.
4. **Universal severity rubric:** Grade confirmed findings on a four-tier
   domain-agnostic scale, delegating domain blocking floors and `Low`
   boundaries to
   [Justification: Direction and viability](stages/justification.md#concrete-evidence-blocking-bar-and-human-framing),
   [Design: Simplicity, reuse, and boundaries](stages/design.md#concrete-evidence-and-authorized-scope-blocking-bar),
   [File cohesion and splitting review](file-cohesion-review.md#triage-split-responsibility-and-severity),
   and active Implementation checklists' `Severity calibration`:
   - **`High` (blocking):** Confirmed defect causing severe, systemic, or
     irreversible harm (safety, security, data/state integrity, availability,
     or unauthorized external contract breakage) or breaking/bypassing a
     required verification or enforcement gate.
   - **`Medium` (blocking):** Any confirmed in-scope defect, factual or
     semantic inaccuracy, contract violation, missing required protection, or
     non-authoritative silent-drift hardcoding (per
     [Statically unchecked hardcoding](../../knowledge/code-foundation/statically-unchecked-hardcoding.md),
     excluding its valid literal boundaries) causing failure under inputs or
     states admitted by the owning contract, misleading callers/readers, or
     introducing material maintenance regression.
   - **`Low` (optional):** Strictly reserved for optional improvements to an
     already-correct, contract-compliant subject with no defect, inaccuracy, or
     required-protection gap.
   - **`Nit` (optional):** Negligible polish with no meaningful engineering
     impact.

### Lock the verdict before output

Combine newly verified findings, verified blockers that remain open from prior
rounds, and any confirmed Justification or Design defect. Recommend
**Needs changes** if **any** open `High` or `Medium` finding remains; otherwise
recommend **Looks good** (a recommendation, never human approval or merge
authorization). Lock the finding set, severities, and recommended verdict at
the end of Verification—or directly upon a whole-change Justification halt
without entering Verification—**before** reading
[Code review output](review-output.md). Output formatting presents the locked
conclusion without re-grading, softening, dropping, folding blocking defects
into optional prose, or reinterpreting findings.

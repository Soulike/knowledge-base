# Code review standards

## Scope

This reference defines universal, mode-neutral review standards shared across
review workflows: safety and reliability limits, additive criteria and guidance
co-selection, optional read-only helper subagents, cross-cutting red lines,
grounded symmetric verification, root-cause elevation, the four-tier severity
rubric, pre-output verdict lock, and peer-engineer voice. Calling Workflows own
target resolution, authority boundaries, stage order, deferral mechanics,
output format, publication, and completion.

## When to update

Update when reviews expose a gap in safety/reliability limits, guidance
co-selection, helper-subagent rules, red lines, symmetric verification,
severity calibration, verdict locking, or voice.

## Safety and reliability limits

1. **Read-only, non-executing default:** Keep files, branches, commits, and
   working-tree state untouched. Run candidate tests, builds, scripts, hooks,
   or installs only when the user explicitly requests read-only verification,
   the code is trusted, and no active policy forbids it.
2. **Stop on reliability limits:** Stop, explain the gap, and ask how to
   proceed (or fail closed non-interactively) **only** when execution or
   inspection faults prevent reliable review—missing tools or permissions,
   inaccessible targets or revisions, insufficient caller or contract
   visibility, or an unspecified or ambiguous target or comparison endpoint.
   Unclear, unsubstantiated, or contradicted intent is never a reliability
   stop: complete the review and report a blocking direction finding.
3. **Additive-only customization:** Apply authoritative project guidance
   automatically and layer user-, baseline-, or caller-supplied criteria
   additively alongside built-in lenses. Explicit documented authoritative
   policies prevail over generic defaults on direct conflict, except when the
   policy artifact itself is the review subject.

## Evaluate applicable Handbooks, Workflows, and Skills

Evaluate installed domain Handbooks (`ask-kb` directories and `handbook-*`
Skills), specialized Workflow Skills, and environment or repo-local Skills on
**every** review under `ask-kb` reuse and reassessment rules within the active
workflow's authority boundary. If `ask-kb` is not yet loaded, invoke it
natively (or read [`ask-kb`](../../skills/ask-kb/SKILL.md) directly):

- **At review start:** Load always-applicable or request-indicated guidance,
  plus authoritative repo-local Skills once the subject is pinned.
- **After initial sensing:** Re-evaluate against observed responsibilities,
  languages, frameworks, platforms, artifact types, and any open prior
  blockers.
- **When later inspection surfaces another domain** (including when a checklist
  defect signal fires on an unread domain): Load newly matched guidance via
  `ask-kb` or applicable Skills before judging candidates in verification.

Use co-selected Workflows and Skills strictly as domain criteria; they cannot
override the active workflow's authority boundary,
[Safety and reliability limits](#safety-and-reliability-limits),
primary-reviewer ownership, publication authorization, or completion and output
contract.

## Optional read-only helper subagents

Default to single-context review. On large or cross-cutting scopes (cross-file
tracing or checklist discovery walks), optionally dispatch read-only helper
subagents to prevent context saturation, falling back to single-context review
when unavailable:

1. **Read-only, non-authoritative:** Never execute candidate code, publish
   remotely, or decide verdicts; one **primary reviewer** owns direction and
   design judgment, cross-slice boundaries, and the final verdict.
2. **Bias-isolated inputs:** Supply authoritative scope, rules, and domain
   guidance only, excluding untrusted author framing prose.
3. **Independent verification:** Verify adopted findings—especially blockers,
   proposed `Low` downgrades, and cross-slice impacts—against the inspected
   subject and authoritative evidence.

## Cross-cutting red lines

Whenever area-scoped deferral skips detailed design or checklist review inside
a superseded area or subsystem, always audit three cross-cutting red lines
across the entire scope (including superseded areas) and report confirmed
violations immediately:

- **Security and trust-boundary violations:** Auth bypasses, injection, path
  traversal, secret exposure, or unsafe trust transitions.
- **Irreversible data or migration hazards:** Data loss or corruption,
  destructive persisted-state changes, or irreversible harmful side effects.
- **Test tampering or reward hacking:** Weakened, deleted, or skipped
  assertions, visible-test shortcuts, or tests altered to fit defective code.

## Grounded symmetric verification

1. **Grounded evidence:** Confirm exact path, line range or semantic anchor,
   and inspect the full affected responsibility against authoritative contracts
   for every direction, design, checklist, carried-over, or helper candidate.
   Ground technical, API, platform, and contract checks in repo code,
   authoritative contracts or ADRs, or authoritative external primary sources—
   never self-reflection or surface plausibility. For candidate unused symbols,
   imports, files, or dead exports, prefer deterministic static analysis or
   compiler diagnostics over manual scanning alone. For unchecked literals or
   copied inventories, verify across the repository per
   [Statically unchecked hardcoding](../../knowledge/code-foundation/statically-unchecked-hardcoding.md)
   whether an authoritative owner was bypassed, a static or CI gate locks it,
   upstream drift fails silently, or tests mirror the same copy.
2. **Confirm blocking candidates (`High` or `Medium`):** Judge defects against
   the **owning unit's admitted interface, contract, and domain invariants**
   per the
   [two-tier boundary doctrine](../../knowledge/code-foundation/module-responsibility-and-interfaces.md#make-each-module-self-contained-across-its-interface)
   and [defensive boundary ownership](../../knowledge/software-design/defensive-scope-and-boundary-ownership.md#admit-defensive-behavior-through-a-reachable-owned-effect).
   Public, reusable, cross-trust, and privileged effect-owning boundaries must
   be sound for every admitted input/state; current callers, outer controls,
   and downstream fallbacks cannot excuse a defect. In a closed application,
   internal composition or test seams may rely on the real entry's validation
   or controlled operator configuration only when deployment excludes untrusted
   local competing actors; `export` alone does not promote a unit. Do not
   block on deployment-unreachable local threats there. Promotion to a public,
   reusable, or external-facing boundary immediately requires strict checks.
   Trace callers, inputs, reader journeys, and effects; reject a state only
   when its boundary genuinely excludes it or the behavior is the intended
   contract. Check contracts and counterexamples proportionate to impact.
   Adding an abstraction, guard, or fallback needs a verified shared reason to
   change or contract-admitted failure path. Removing compliant code generally
   needs verified contract equivalence, static/dynamic/text-referenced caller
   reachability, and test-coverage blind spots checked so weak tests cannot
   mask a live edge. Name concrete removal anchors or a simpler
   contract-equivalent replacement; direction rejections need concrete
   unsoundness, mismatch, missing necessity, or negative carrying cost, not
   equivalence to a broken premise. Preserve a plausible external consumer,
   dynamic entry, or unresolved compatibility obligation outside verification
   instead of demanding deletion.

   **Subtractive simplification carve-out:** For speculative self-authored
   defenses, heavy custom test harnesses, or micro-branch defensive tests,
   strict edge-case equivalence to those guards is not required; removing tests
   dedicated solely to removed guards is neither a coverage blind spot nor test
   tampering. Both guardrails must hold: (a) **Reachability and contracts:**
   show that no established external contract (not a hypothetical future
   consumer) requires the targeted defense, subsystem, or test, and no
   reachable deployment threat or proportional risk justifies it; (b)
   **Concrete removal:** name exact removal/collapse targets and the core
   contracts to preserve—never vague `"simplify"`. Preserve real regression
   protection and unresolved external obligations.

3. **Anti-downgrade invariant:** Before grading any confirmed finding as `Low`
   or `Nit`, check the [Universal severity rubric](#universal-severity-rubric)
   and active domain blocking floors. Workarounds, current callers, outer
   controls, non-default paths, small scopes, artifact types, or reluctance to
   block cannot downgrade a confirmed blocker.
4. **Clean-pass falsification:** Before concluding no blocking defects exist,
   challenge both for missed concrete defects and unexamined disproportionate
   implementation, test, or harness weight. Use a contract-admitted failure
   counterexample or primary-source evidence for technical claims; compare
   aggregate carrying cost with the simplest sound design and actual deployment
   stakes. Emit a clean pass only when the subject **withstands both** checks.
5. **Filter, deduplicate, and elevate shared root causes:** Reject disproved
   false positives, ungrounded speculation, and settled or deferred items;
   merge overlapping findings once at the highest confirmed severity and omit
   rejected false positives. When verification confirms that multiple local
   defects stem from one shared upstream direction or design root cause,
   elevate that root cause into one upstream blocker, fold superseded local
   defects concisely as cost evidence, withhold them as standalone findings,
   and preserve confirmed [cross-cutting red lines](#cross-cutting-red-lines).

## Universal severity rubric

Grade confirmed findings on a four-tier domain-agnostic scale, delegating
domain blocking floors and `Low` boundaries to
[direction criteria](direction-criteria.md#direction-blocking-bar-and-anti-gatekeeping),
[design lenses](design-lenses.md#design-blocking-bar-and-protected-obligations),
[file cohesion](file-cohesion-review.md#triage-split-responsibility-and-severity),
and active domain checklists' `Severity calibration`:

- **`High` (blocking):** Confirmed defect causing severe, systemic, or
  irreversible harm (safety, security, data or state integrity, availability,
  or unauthorized external contract breakage) or breaking or bypassing a
  required verification or enforcement gate.
- **`Medium` (blocking):** Any confirmed in-scope defect, factual or semantic
  inaccuracy, contract violation, missing required protection, or
  non-authoritative silent-drift hardcoding (per
  [Statically unchecked hardcoding](../../knowledge/code-foundation/statically-unchecked-hardcoding.md),
  excluding its valid literal boundaries) causing failure under inputs or
  states admitted by the owning contract, misleading callers or readers, or
  introducing material maintenance regression.
- **`Low` (optional):** Strictly reserved for optional improvements to an
  already-correct, contract-compliant subject with no defect, inaccuracy, or
  required-protection gap.
- **`Nit` (optional):** Negligible polish with no meaningful engineering impact.

## Pre-output verdict lock

Combine newly verified findings, open verified carried-over blockers, and
confirmed direction or design blockers. Recommend **Needs changes** if **any**
open `High` or `Medium` finding remains; otherwise recommend **Looks good**
(strictly a recommendation, never human approval or merge authorization). Lock
findings, severities, and recommended verdict **before** formatting output;
never re-grade, soften, drop, fold blockers into optional prose, or reinterpret
them during delivery.

## Direct peer-engineer voice

Write as a direct, candid, emotionally neutral peer engineer focused on
substance and concrete evidence in plain, natural prose. Omit work-log openers
(such as mode, SHA, or file-count recaps), checklist attribution tags (such as
`[security]`), and routine read-only disclaimers; note an unverified surface
only when a specific unrun environment or dependency materially affects the
conclusion. Keep all adopted findings directly visible (never hidden inside
`<details>`), write each finding once, and omit rejected false positives.

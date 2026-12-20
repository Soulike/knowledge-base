# Macro design review

## Scope

This reference owns the Pass 2 Macro Design & Approach Gate (and incremental
macro reassessment) shared by diff-review and pull-request-review workflows.
Read it on every reviewed diff in
[Code review methodology](review-methodology/review-methodology.md) and
[Incremental code review](incremental-review.md), applying three rules:

- **Actor neutrality:** Judge strictly from observable code, tests, maintained
  artifacts, and contracts—never by who authored the change.
- **All maintained artifacts:** Evaluate code, tests, CI workflows, maintained
  docs, Agent Skills, and config, applying only relevant lenses.
- **Proportionate scaling, no size bypass:** Never skip macro review by line or
  file count; short diffs routinely hide duplicate helpers, band-aid
  conditionals, silent fallbacks, or weakened assertions. Scale cross-file
  exploration proportionately to complexity.

## When to update

Update this reference when real reviews reveal a gap in macro lenses,
canonical guidance delegation, concrete-evidence blocking criteria, bounded
exploration, or Scoped Early-Exit rules.

## Six macro review lenses

Evaluate the whole change against comparison-base contracts, authoritative
requirements, and loaded domain guidance. Linked canonical Knowledge sections
and sibling Workflows below are **on-demand conditional reads**: reuse units
loaded at Checkpoint 2 and open an unread link (for read-only criteria only)
only when its subject or a candidate defect appears in the diff.

1. **Problem fit, necessity, and design simplicity:** Evaluate whether the
   change's artifacts and overall approach should exist and be structured this
   way at all before judging line-level correctness, consulting
   [Establish necessity and choose the simplest sound design first](../foundation/maintained-artifact-coherence.md#establish-necessity-and-choose-the-simplest-sound-design-first),
   [Justify responsibilities throughout staged changes](../../knowledge/software-design/defensive-scope-and-boundary-ownership.md#justify-responsibilities-throughout-staged-changes),
   [Decide where proposed behavior belongs](../../knowledge/software-design/defensive-scope-and-boundary-ownership.md#decide-where-proposed-behavior-belongs),
   [Bound restructuring to authorized scope](../foundation/maintained-artifact-coherence.md#bound-restructuring-to-authorized-scope),
   and (for docs)
   [Justify the maintained document](../../knowledge/documentation/maintained-document-quality.md#justify-the-maintained-document):
   - **Existence and deletion/collapse check:** Against Pass 2's de-anchored
     minimum-change baseline, challenge every newly introduced entity—file,
     module or abstraction, public export, configuration flag or parameter,
     dependency, standalone document, or substantial test block. Confirm which
     current authorized requirement, concrete consumer, or explicitly approved
     delivery stage establishes it, and ask what real capability or contract
     guarantee would be lost if it were removed or collapsed inline. Flag
     speculative responsibilities, spent migration scaffolding,
     multi-interpretation hedging branches, and semantic exploration residue.
   - **Whole-change design and implementation simplification:** Step outside the
     candidate diff's chosen path to test whether a materially smaller,
     lower-complexity, contract-equivalent design or mechanism meets the same
     contract—such as encoding an invariant directly in the data or type model
     to eliminate scattered runtime guards, placing behavior at a
     higher-leverage semantic owner, using a declarative contract or
     runtime/library primitive instead of hand-rolled orchestration, or
     reorganizing a patchwork of document rules into one clearer structure.
2. **Scope discipline and untangled changes:** Flag scope creep, opportunistic
   refactoring, unrelated churn, unrequested test or doc bloat, and multi-task
   bundling. Verify changes stay with independently changing semantic owners
   via
   [Organize by independently changing semantic owners](../foundation/maintained-artifact-coherence.md#organize-by-independently-changing-semantic-owners),
   [Bound restructuring to authorized scope](../foundation/maintained-artifact-coherence.md#bound-restructuring-to-authorized-scope),
   and (for tests)
   [Respect test-specific DRY boundaries](../../knowledge/software-testing/test-code-maintainability.md#respect-test-specific-dry-boundaries).
3. **Reuse and build-vs.-adopt boundary:** For general-purpose technical
   capabilities in the change, check repository utilities, authoritative manifests,
   registries or discovery helpers, host-runtime APIs, standard libraries, and
   directly declared dependencies (never transitive-only packages), then
   official SDKs or mature packages when no available option fits. Flag bypassed
   utilities, copied registries/manifests, hand-rolled structured parsers,
   unnecessary external commands, and dependencies for trivial logic.
   Challenge artificial zero-dependency or no-install packaging/CI boundaries
   introduced or misapplied by the diff when they force non-trivial external
   protocol or platform machinery to be reimplemented; it is not proof that
   custom ownership is justified. Consult
   [Library adoption and custom implementation](../../knowledge/software-design/library-adoption-and-custom-implementation.md),
   [Start from the capability](../../knowledge/software-design/runtime-apis-and-external-commands.md#start-from-the-capability)
   for subprocess/CLI calls, and
   [Prefer structured data and established parsers over four traps](../../knowledge/code-foundation/regular-expressions-and-string-matching.md#prefer-structured-data-and-established-parsers-over-four-traps)
   for regex or ad-hoc string parsing.
4. **Architectural fit — over-engineering vs. under-engineering:** Judge the
   **complete resulting affected unit**, not diff size:
   - **Over-engineering:** Flag fake depth, pass-through wrappers lacking an
     external contract or volatility seam, speculative hooks, abstractions
     expanding interface burden without caller leverage, and mechanical splits
     scattering one tightly coupled invariant (Shotgun Surgery)—consulting
     [Measure depth by caller leverage](../../knowledge/code-foundation/module-responsibility-and-interfaces.md#measure-depth-by-caller-leverage)
     and
     [Diagnose cohesion before splitting](../../knowledge/code-foundation/module-responsibility-and-interfaces.md#diagnose-cohesion-before-splitting).
   - **Under-engineering:** Flag band-aid patches eroding module boundaries or
     semantic ownership, duplicated rules sharing one reason to change, layered
     conditionals piled onto an outgrown unit, bypassed application assembly
     wiring, and docs or Agent guidance patched with contrastive negations,
     review-thread defenses, or contradictory late caveats—consulting
     [Judge changes by the resulting unit, not diff size](../foundation/maintained-artifact-coherence.md#judge-changes-by-the-resulting-unit-not-diff-size),
     [Assign single authoritative ownership by shared reason to change](../foundation/maintained-artifact-coherence.md#assign-single-authoritative-ownership-by-shared-reason-to-change),
     [Organize a module around owned meaning](../../knowledge/code-foundation/module-responsibility-and-interfaces.md#organize-a-module-around-owned-meaning),
     [Refine structure without changing the promised behavior](../../knowledge/code-foundation/function-design.md#refine-structure-without-changing-the-promised-behavior),
     (for composition-root wiring)
     [Make assembly decisions explicit](../../knowledge/software-design/application-composition.md#make-assembly-decisions-explicit)
     and
     [Connect shared mechanisms to the required paths](../../knowledge/software-design/application-composition.md#connect-shared-mechanisms-to-the-required-paths),
     and (for docs)
     [Keep revisions coherent](../../knowledge/documentation/maintained-document-quality.md#keep-revisions-coherent).
   - **File and module cohesion scrutiny:** Whenever an authored file has
     non-mechanical changes exceeding comparison-base size limits (or ~500
     lines) or suspected mixed responsibilities at any size, read
     [File cohesion and splitting review](file-cohesion-review.md) in full
     before clearing it or grading a splitting finding.
5. **Defensive proportionality and boundary ownership:** Flag redundant guards
   for unreachable or upstream-enforced states, unauthorized silent fallbacks
   or swallowed failures, and duplicated validation outside the owning
   boundary—while **protecting genuine external, untrusted, or effect-owning
   trust boundaries** (network, file, deserialized, CLI, privileged sinks).
   Consult
   [Admit defensive behavior through a reachable owned effect](../../knowledge/software-design/defensive-scope-and-boundary-ownership.md#admit-defensive-behavior-through-a-reachable-owned-effect),
   [Rely on the supported contract and establish uncertain assumptions](../../knowledge/software-design/defensive-scope-and-boundary-ownership.md#rely-on-the-supported-contract-and-establish-uncertain-assumptions),
   [Keep domain policy at its semantic owner](../../knowledge/software-design/defensive-scope-and-boundary-ownership.md#keep-domain-policy-at-its-semantic-owner),
   [Handle a failure where a meaningful response is owned](../../knowledge/code-foundation/failure-signals-and-handling.md#handle-a-failure-where-a-meaningful-response-is-owned),
   and
   [Make absence and defaults explicit](../../knowledge/code-foundation/failure-signals-and-handling.md#make-absence-and-defaults-explicit).
6. **Verification and test honesty:** Look past green checks for visible-test
   shortcuts or hardcoding, weakened/deleted/skipped assertions masking bugs,
   tests rewritten to match faulty code, and isolated unit tests masking
   missing cross-component wiring. Apply read-only criteria of
   `workflow-manage-automated-tests` alongside
   [Protect behavior, not inventory](../../knowledge/software-testing/test-coverage-obligations.md#protect-behavior-not-inventory),
   [Use an independent oracle](../../knowledge/software-testing/test-effectiveness.md#use-an-independent-oracle),
   [Test at the owning seam](../../knowledge/software-testing/test-effectiveness.md#test-at-the-owning-seam),
   [Keep pass, fail, and skip honest](../../knowledge/software-testing/trustworthy-test-execution.md#keep-pass-fail-and-skip-honest),
   and (for assembly wiring)
   [Verify the assembled application at its boundary](../../knowledge/software-design/application-composition.md#verify-the-assembled-application-at-its-boundary).
   Detailed test checks belong in Pass 3's [`testing`](checklists/testing.md).

## Concrete-evidence and authorized-scope blocking bar

Apply
[Verification, severity, and blocking bar](review-methodology/review-methodology.md#verification-severity-and-blocking-bar)
by grading redundancy and design complexity on **net conceptual, structural,
and maintenance burden plus cumulative impact across the diff**—never by line
count alone:

- **Confirmed in-scope macro defects block (`Medium` or `High`) regardless of
  small diff size:**
  1. **Single-spot verifiable macro defect, net-negative redundancy, or
     roundabout design (at any size):** Ground every blocker in concrete
     repository, diff, or contract evidence—traced boundary erosion, duplicate
     logic, or caller burden; silent error swallowing, unauthorized fallback,
     or unreachable/fragile defenses outside trust boundaries; demonstrated
     pass-through layer, single-use speculative flag, semantic exploration
     residue, or stale-cache doc section; test weakening; proved out-of-scope
     churn; **or, for a materially simpler design, a concrete outline of the
     replacement model or mechanism and the specific states, layers, branches,
     or synchronization points it eliminates** (never a vague instruction to
     "rewrite this shorter"). Escalate to `High` for severe systemic,
     irreversible, or gate-breaking harm (such as test tampering or
     unauthorized breaking boundaries). Grade file-splitting findings per
     [File cohesion and splitting review](file-cohesion-review.md#triage-split-responsibility-and-severity).
  2. **Cumulative small redundancy across the diff:** Aggregate recurring minor
     redundant wrappers, intermediate transforms, unnecessary branches, or
     low-signal filler blocks across the diff into **one blocking `Medium`
     finding** rather than splitting them into separate `Low` suggestions.
  3. **Bypassed options or undocumented custom ownership:** Bypassing an
     existing utility, host/stdlib primitive, or directly declared dependency
     serving the same contract, or reimplementing a non-trivial general-purpose
     capability with material external-spec, protocol, security,
     cross-platform, or edge-case cost without a documented constraint, blocks
     at `Medium` (triggering `Scoped Early-Exit` when adopting an established
     option would supersede a substantial custom unit, including offline
     pending adoption evaluation). Challenge the missing decision—adopt an established
     option (adjusting package/CI boundaries when needed) or establish a
     verified hard constraint below—verifying uninstalled candidates online
     before naming them and never fabricating package claims offline per
     [Verify versions, host compatibility, and evidence](../../knowledge/software-design/library-adoption-and-custom-implementation.md#verify-versions-host-compatibility-and-evidence).
- **Bounded `Low` alternatives on compliant code:** Reserve `Low` strictly for
  conceptually equivalent stylistic or idiomatic alternatives—where the current
  implementation already solves the requirement directly without adding extra
  abstractions, state, or maintenance surfaces—and isolated minor polish forming
  no repeating pattern. For build-vs.-adopt, `Low` applies only to a small,
  low-burden, defect-free borderline helper where a package is merely a
  plausible alternative. Confirmed duplicate logic, boundary erosion, silent
  error swallowing, fragile defenses, verifiable net-negative redundancy,
  materially roundabout designs, and structural defects above grade at least
  `Medium`.
- **Contract verification and protected exemptions:** Before recommending
  deletion or simplification, verify contract equivalence, reachable callers,
  and **test-coverage blind spots** so weak tests never mask a live edge case.
  Emit zero redundancy, deletion, or over-engineering findings for necessary
  protection and obligations in these four categories, while still permitting
  verified contract-preserving removal of duplicate machinery within them:
  1. Validation and decoding needed to enforce an owned guarantee at a
     reachable external, untrusted, or effect-owning trust boundary (including
     stricter local acceptance rules and bypass paths; duplicate checks already
     enforced constraint by constraint by a configured decoder or upstream
     contract before any interpretation or effect remain removable per
     [Rely on the supported contract and establish uncertain assumptions](../../knowledge/software-design/defensive-scope-and-boundary-ownership.md#rely-on-the-supported-contract-and-establish-uncertain-assumptions));
  2. Thin translation adapters wrapping an authoritative SDK or external client
     to isolate representation translation, failure mapping, or technology
     volatility (a single implementation alone is not a defect; in-house
     reimplementation of the underlying protocol, client, auth, pagination, or
     platform machinery is excluded);
  3. Explicitly approved staged interfaces with named cutovers, or live legacy,
     persistence, or rollback compatibility obligations; and
  4. Concise comments explaining non-obvious `why`, invariants, resource
     ownership, or constraints.
- **Untouched pre-existing debt remains non-blocking:** Never block on
  untouched legacy debt outside the authorized boundary (follow
  [File cohesion and splitting review](file-cohesion-review.md#triage-split-responsibility-and-severity)
  where a bounded `Low` advisory applies to touched legacy low-cohesion files).

### Build-vs.-adopt blocker withdrawal

Withdraw only when custom ownership satisfies
[Govern adoption decisions and justified custom ownership](../../knowledge/software-design/library-adoption-and-custom-implementation.md#govern-adoption-decisions-and-justified-custom-ownership)—via
a concrete, checkable hard constraint verified against primary sources or
repository contracts, or an explicit authoritative decision-owner selection per
[Two context trust tiers](review-methodology/review-methodology.md#bias-resistant-three-pass-review)
(never untrusted author preference or sunk effort)—and non-obvious rationale
absent from an existing repository contract or ADR is recorded briefly in a
maintained artifact rather than solely in a PR reply. In incremental reviews,
withdrawal triggers
[deferred-micro backfill](incremental-review.md#incremental-pass-2-and-pass-3-execution)
over the now-justified custom unit.

## Bounded cross-file exploration

Keep Pass 2 lookups targeted (sibling utilities, callers, manifests, upstream
contracts); use
[Optional read-only helper subagents](review-methodology/review-methodology.md#optional-read-only-helper-subagents)
on large diffs, verifying leads. Pass 3a still walks every non-superseded file
and diff hunk.

## Scoped Early-Exit

When a confirmed blocking (`High` or `Medium`) foundational macro
defect—verified against contracts and reachable callers, plus contract
equivalence and test-coverage blind spots for simplification or deletion
findings—will replace, delete, or substantially restructure affected
implementation or maintained-artifact content (**superseded areas**—for example
replacing a reinvented parser with an existing library, substituting a materially simpler
contract-equivalent design or type model for a roundabout multi-layer
implementation, collapsing a speculative wrapper hierarchy, deleting or
consolidating an unjustified standalone document or Skill, or splitting out a
newly authored monolith or out-of-scope subsystem), trigger **Scoped
Early-Exit** to focus feedback on the foundational fix rather than
micro-polishing doomed content. When a blocking macro defect leaves the
retained implementation or document structure intact (e.g., reverting one
unrelated refactored file or trimming one localized stale-cache block inside a
retained file), run full Pass 3 instead.

Under **Scoped Early-Exit**:

1. **Defer micro-polishing inside superseded areas:** Skip line-level cleanup
   and minor edge cases there, record those areas by durable semantic anchor
   (**deferred micro scope**) for later backfill, and disclose them in the
   summary.
2. **Review independent non-superseded changes normally** across every file,
   diff hunk, and matching Pass 3 checklist.
3. **Check three cross-cutting red lines across the entire diff (including
   superseded areas)** immediately:
   - **Security and trust-boundary violations** (auth bypasses, injection, path
     traversal, secret exposure, unsafe trust transitions);
   - **Irreversible data or migration hazards** (data loss/corruption,
     destructive persisted-state changes, irreversible harmful side effects);
   - **Test tampering or reward hacking** (weakened/deleted/skipped assertions,
     visible-test shortcuts, or tests altered to fit defective code).

### Pass 2 outcomes

Record the `Macro:` outcome below (formatted at output time per
[Code review output](review-output.md#5-compact-metadata-footer)):

- **Sound (`sound`):** no blocking macro defects (`Low`/`Nit` suggestions may
  appear); run full Pass 3.
- **Blocking (`blocking`):** blocking macro defect(s) without superseding
  retained implementation or document structure; run full Pass 3.
- **Scoped Early-Exit (`early-exit (micro deferred)`):** confirmed foundational
  macro defect supersedes implementation or maintained-artifact areas; apply
  the three obligations above.

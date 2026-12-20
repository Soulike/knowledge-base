# Macro design review

## Scope

This reference owns the Pass 2 Macro Design & Approach Gate (and incremental
macro reassessment) shared by diff-review and pull-request-review workflows.
Read it on every reviewed diff in
[Code review methodology](review-methodology/review-methodology.md) and
[Incremental code review](incremental-review.md), scaling cross-file
exploration proportionately to change complexity.

Apply three universal rules throughout:

- **Actor neutrality:** Judge strictly from observable code, tests, maintained
  artifacts, and contracts—never by who authored the change.
- **All maintained artifacts:** Evaluate code, tests, CI workflows, maintained
  docs, Agent Skills, and config. Apply only the lenses relevant to the changed
  artifact and silently omit inapplicable ones.
- **Proportionate scaling, no size bypass:** Never skip macro review based on
  small line or file counts; short behavioral diffs routinely hide duplicate
  helpers, band-aid conditionals, silent fallbacks, or weakened assertions.
  Scale cross-file exploration proportionately to complexity.

## When to update

Update this reference when real reviews reveal a gap in macro lenses,
canonical guidance delegation, concrete-evidence blocking criteria, bounded
exploration, or Scoped Early-Exit rules.

## Six macro review lenses

Evaluate the whole change against comparison-base contracts, authoritative
requirements, and loaded domain guidance. Linked canonical Knowledge sections
and sibling Workflow Skills below are **on-demand conditional reads**: reuse
units already loaded from Checkpoint 2 and open an unread link (for read-only
criteria only) only when its subject or a candidate defect appears in the diff.

1. **Problem fit and necessity:** Verify that the change solves an authorized
   requirement, new abstractions or artifacts need to exist, and no materially
   simpler whole-change approach meets the same contract. Challenge spent
   migration scaffolding, speculative responsibilities lacking an approved
   stage, and unnecessary machinery—consulting
   [Justify responsibilities throughout staged changes](../../knowledge/software-design/defensive-scope-and-boundary-ownership.md#justify-responsibilities-throughout-staged-changes),
   [Decide where proposed behavior belongs](../../knowledge/software-design/defensive-scope-and-boundary-ownership.md#decide-where-proposed-behavior-belongs),
   [Bound restructuring to authorized scope](../foundation/maintained-artifact-coherence.md#bound-restructuring-to-authorized-scope),
   and (for maintained docs)
   [Justify the maintained document](../../knowledge/documentation/maintained-document-quality.md#justify-the-maintained-document).
2. **Scope discipline and untangled changes:** Flag scope creep, opportunistic
   refactoring, unrelated churn, unrequested test or doc bloat, and multi-task
   bundling. Verify changes stay with their independently changing semantic
   owners via
   [Organize by independently changing semantic owners](../foundation/maintained-artifact-coherence.md#organize-by-independently-changing-semantic-owners),
   [Bound restructuring to authorized scope](../foundation/maintained-artifact-coherence.md#bound-restructuring-to-authorized-scope),
   and (for tests)
   [Respect test-specific DRY boundaries](../../knowledge/software-testing/test-code-maintainability.md#respect-test-specific-dry-boundaries).
3. **Reuse and build-vs.-adopt boundary:** Before accepting a new helper,
   parser, validator, client, or harness, check existing repository utilities,
   host-runtime capabilities, standard libraries, and directly declared
   dependencies (never treating transitive-only packages as available). Flag
   duplicate utilities, hand-rolled structured-format parsers, unnecessary
   external commands where a runtime API fits, and unnecessary dependencies for
   trivial logic. When reusable machinery or dependencies change, apply the
   read-only criteria of `workflow-evaluate-library-adoption`; consult
   [Start from the capability](../../knowledge/software-design/runtime-apis-and-external-commands.md#start-from-the-capability)
   for subprocess/CLI calls and
   [Prefer structured data and established parsers over four traps](../../knowledge/code-foundation/regular-expressions-and-string-matching.md#prefer-structured-data-and-established-parsers-over-four-traps)
   for regex or ad-hoc string parsing.
4. **Architectural fit — over-engineering vs. under-engineering:** Judge the
   **complete resulting affected unit**, not merely diff size:
   - **Over-engineering:** Flag fake depth, pass-through wrappers lacking an
     external contract or volatility seam, speculative extension hooks,
     abstractions expanding interface burden without caller leverage, and
     mechanical splits scattering one tightly coupled invariant (Shotgun
     Surgery)—consulting
     [Measure depth by caller leverage](../../knowledge/code-foundation/module-responsibility-and-interfaces.md#measure-depth-by-caller-leverage)
     and
     [Diagnose cohesion before splitting](../../knowledge/code-foundation/module-responsibility-and-interfaces.md#diagnose-cohesion-before-splitting)
     (thin external adapters remain justified when isolating an external
     contract or technology volatility).
   - **Under-engineering:** Flag band-aid patches eroding module boundaries or
     semantic ownership, duplicated rules sharing one reason to change, layered
     conditionals piled onto an outgrown unit, bypassed application assembly
     wiring, and maintained documentation or Agent guidance patched with
     contrastive negations, review-thread defenses, or contradictory late
     caveats rather than coherent in-place revision—consulting
     [Judge changes by the resulting unit, not diff size](../foundation/maintained-artifact-coherence.md#judge-changes-by-the-resulting-unit-not-diff-size),
     [Assign single authoritative ownership by shared reason to change](../foundation/maintained-artifact-coherence.md#assign-single-authoritative-ownership-by-shared-reason-to-change),
     [Organize a module around owned meaning](../../knowledge/code-foundation/module-responsibility-and-interfaces.md#organize-a-module-around-owned-meaning),
     [Refine structure without changing the promised behavior](../../knowledge/code-foundation/function-design.md#refine-structure-without-changing-the-promised-behavior),
     (for composition-root wiring)
     [Make assembly decisions explicit](../../knowledge/software-design/application-composition.md#make-assembly-decisions-explicit)
     and
     [Connect shared mechanisms to the required paths](../../knowledge/software-design/application-composition.md#connect-shared-mechanisms-to-the-required-paths),
     and (for maintained docs)
     [Keep revisions coherent](../../knowledge/documentation/maintained-document-quality.md#keep-revisions-coherent).
   - **File and module cohesion scrutiny:** Cohesion defects matter at any file
     size. Whenever any authored file has non-mechanical changes exceeding
     comparison-base size limits (or roughly 500 lines) or exhibits suspected
     mixed responsibilities at any size, read
     [File cohesion and splitting review](file-cohesion-review.md) in full
     before clearing it or grading a splitting finding.
5. **Defensive proportionality and boundary ownership:** Flag redundant guards
   for unreachable or upstream-enforced states, unauthorized silent fallbacks
   or swallowed failures, and duplicated validation outside the owning
   boundary—while **protecting genuine external, untrusted, or effect-owning
   trust boundaries** (network, file, deserialized, CLI, privileged sinks)
   where static types stop. Consult
   [Admit defensive behavior through a reachable owned effect](../../knowledge/software-design/defensive-scope-and-boundary-ownership.md#admit-defensive-behavior-through-a-reachable-owned-effect),
   [Rely on the supported contract and establish uncertain assumptions](../../knowledge/software-design/defensive-scope-and-boundary-ownership.md#rely-on-the-supported-contract-and-establish-uncertain-assumptions),
   [Keep domain policy at its semantic owner](../../knowledge/software-design/defensive-scope-and-boundary-ownership.md#keep-domain-policy-at-its-semantic-owner),
   [Handle a failure where a meaningful response is owned](../../knowledge/code-foundation/failure-signals-and-handling.md#handle-a-failure-where-a-meaningful-response-is-owned),
   and
   [Make absence and defaults explicit](../../knowledge/code-foundation/failure-signals-and-handling.md#make-absence-and-defaults-explicit).
6. **Verification and test honesty:** Look past green checks for visible-test
   shortcuts or hardcoding, weakened/deleted/skipped assertions masking bugs,
   tests rewritten to match faulty code, and isolated unit tests masking
   missing cross-component boundary wiring. Apply the read-only criteria of
   `workflow-manage-automated-tests` alongside
   [Protect behavior, not inventory](../../knowledge/software-testing/test-coverage-obligations.md#protect-behavior-not-inventory),
   [Use an independent oracle](../../knowledge/software-testing/test-effectiveness.md#use-an-independent-oracle),
   [Test at the owning seam](../../knowledge/software-testing/test-effectiveness.md#test-at-the-owning-seam),
   [Keep pass, fail, and skip honest](../../knowledge/software-testing/trustworthy-test-execution.md#keep-pass-fail-and-skip-honest),
   and (for assembly wiring)
   [Verify the assembled application at its boundary](../../knowledge/software-design/application-composition.md#verify-the-assembled-application-at-its-boundary).
   Detailed test-suite checks belong in Pass 3's
   [`testing`](checklists/testing.md) checklist.

## Concrete-evidence and authorized-scope blocking bar

Apply
[Verification, severity, and blocking bar](review-methodology/review-methodology.md#verification-severity-and-blocking-bar)
with strict evidence and scope discipline:

- **Confirmed in-scope macro defects block as `Medium` or `High` regardless of
  small diff size:** Ground every blocker in concrete repository, diff, or
  contract evidence—such as an existing repository utility, runtime capability,
  standard library, or declared package serving the same contract; traced
  boundary erosion, duplicate logic, or caller burden; silent error swallowing,
  unauthorized hidden fallback, or fragile/unreachable defensive machinery
  outside genuine trust boundaries; demonstrated test weakening; or proved
  out-of-scope churn. Escalate to `High` for severe systemic, irreversible, or
  gate-breaking harm (such as test tampering or unauthorized breaking
  boundaries). Grade file-splitting findings per
  [File cohesion and splitting review](file-cohesion-review.md#triage-split-responsibility-and-severity).
- **Bounded `Low` alternatives on compliant code:** Reserve `Low` strictly for
  optional simpler or cleaner alternatives to an implementation that already
  satisfies its contract, preserves boundaries, and remains maintainable. This
  `Low` path does not apply to confirmed duplicate logic, boundary erosion,
  silent error swallowing, fragile defenses, or other in-scope structural
  defects above—those grade at least `Medium`.
- **Untouched out-of-scope debt and pure style remain non-blocking:** Keep
  untouched pre-existing debt outside the authorized boundary and pure stylistic
  taste (lacking verifiable correctness, reuse, scope, contract, or maintenance
  cost) non-blocking.

## Bounded cross-file exploration

Keep Pass 2 lookups targeted and hypothesis-driven around the six lenses
(sibling utilities, direct callers, dependency manifests, upstream contracts),
using
[Optional read-only helper subagents](review-methodology/review-methodology.md#optional-read-only-helper-subagents)
on large diffs when helpful while verifying returned leads. Once Pass 2
finishes, Pass 3a must still walk every non-superseded file and diff hunk so
wider lookups never cause diff-level recall collapse.

## Scoped Early-Exit

When a confirmed blocking (`High` or `Medium`) foundational macro defect will
replace, delete, or substantially restructure affected implementation code
(**superseded code**—for example replacing a reinvented parser with an existing
library, collapsing a speculative wrapper hierarchy, or splitting out a newly
authored monolith or out-of-scope subsystem), trigger **Scoped Early-Exit** to
focus feedback on the architectural fix rather than micro-polishing doomed code.
When a blocking macro defect leaves the retained implementation intact (e.g.,
reverting one unrelated refactored file), run full Pass 3 instead.

Under **Scoped Early-Exit**:

1. **Defer micro-polishing inside superseded areas:** Skip line-level cleanup
   and minor edge cases inside superseded code, record those areas by durable
   semantic anchor (**deferred micro scope**) for later backfill, and disclose
   them in the review summary.
2. **Review independent non-superseded changes normally** across every file,
   diff hunk, and matching Pass 3 checklist.
3. **Check three cross-cutting red lines across the entire diff (including
   superseded areas)** immediately so critical risks inform the redesign:
   - **Security and trust-boundary violations** (auth bypasses, injection, path
     traversal, secret exposure, unsafe trust transitions);
   - **Irreversible data or migration hazards** (data loss/corruption,
     destructive persisted-state changes, irreversible harmful side effects);
     and
   - **Test tampering or reward hacking** (weakened/deleted/skipped assertions,
     visible-test shortcuts, or tests altered to fit defective code).

### Pass 2 outcomes

Record the corresponding `Macro:` token per
[Code review output](review-output.md#5-compact-metadata-footer):

- **Sound (`sound`):** no blocking macro defects (optional `Low`/`Nit`
  suggestions may appear); run full Pass 3.
- **Blocking (`blocking`):** blocking macro defect(s) without superseding
  retained implementation; run full Pass 3.
- **Scoped Early-Exit (`early-exit (micro deferred)`):** confirmed foundational
  macro defect supersedes implementation code; apply the three obligations
  above.

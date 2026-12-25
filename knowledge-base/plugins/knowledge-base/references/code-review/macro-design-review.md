# Macro design review

## Scope

This reference owns the Pass 2 Macro Design & Approach Gate (and incremental
macro reassessment). Read it on every scoped review in
[Change review](review-methodology/change-review.md#pass-2-context-reconciliation-and-macro-gate) and
[Incremental code review](incremental-review.md), or when reviewing
present-state artifacts.
Judge maintained artifacts from observable evidence—never by author—and
scale cross-file exploration without bypassing small scopes.

## When to update

Update this reference when real reviews reveal a gap in macro lenses,
canonical guidance delegation, concrete-evidence blocking criteria, bounded
exploration, or Scoped Early-Exit rules.

## Six macro review lenses

Evaluate the scoped subject against the entry flow's authoritative contracts,
requirements, and loaded domain guidance. In present-state review, apply
Lenses 1, 3, 4, 5, and 6 to the complete scope with full ownership and live
compatibility awareness. Linked canonical Knowledge sections are **on-demand
conditional reads**: reuse loaded units and open unread links for read-only
criteria when their subject or a candidate defect appears in scope.

1. **Problem fit, necessity, and design simplicity:** Treat every in-scope
   line, section, branch, abstraction, file, or test as ongoing maintenance
   and reader-attention liability. Evaluate whether the approach and footprint
   earn that cost before checking line-level correctness, consulting
   [Establish necessity and choose the simplest sound design first](../foundation/maintained-artifact-coherence.md#establish-necessity-and-choose-the-simplest-sound-design-first),
   [Defensive scope and boundary ownership](../../knowledge/software-design/defensive-scope-and-boundary-ownership.md#decide-where-proposed-behavior-belongs),
   [Bound restructuring to authorized scope](../foundation/maintained-artifact-coherence.md#bound-restructuring-to-authorized-scope),
   and (for docs)
   [Justify the maintained document](../../knowledge/documentation/maintained-document-quality.md#justify-the-maintained-document):
   - **Carrying-cost proportionality:** Compare the structural weight to the
     verified obligations. In change review, also check net growth: compare the
     diff's net additions, deletions, and structural weight against the
     reconciled goal. Whenever the change adds more content than the problem
     appears to warrant—including when a change meant to simplify,
     consolidate, replace, remove, or make a narrow fix still grows net
     content (`+ >= -` or barely shrinks)—actively audit where the added
     content went (abstraction boilerplate, retained legacy paths or shims,
     workaround wrappers, duplicated/obsolete tests, padded prose, or tangled
     edits) and challenge whether the goal genuinely justifies carrying that
     extra content. Raise a concrete finding whenever inspection exposes
     unnecessary weight or a materially simpler contract-equivalent approach;
     when the added content holds up under scrutiny, move on without forcing a
     finding from size alone.
   - **Existence and deletion/collapse check:** Against the simplest design
     derived in Pass 2, challenge each scoped file, module, abstraction,
     export, flag/parameter, dependency, standalone doc, or substantial test
     block (newly introduced entities in change review; every owned entity
     in present-state review). Confirm what current authorized requirement or
     consumer justifies it and what contract guarantee would be lost if removed
     or collapsed inline. Flag speculative responsibilities, spent migration
     scaffolding, unrequested compatibility shims or incomplete in-scope caller
     migrations, live-old-path workarounds (wrapping or routing around obsolete
     logic instead of replacing or deleting it), multi-interpretation hedging
     branches, and semantic exploration residue.
   - **Whole-unit simplification:** Test whether a materially smaller,
     lower-complexity, contract-equivalent design meets the same contract
     (cleaner data/type model eliminating scattered guards, higher-leverage
     semantic owner, declarative/runtime primitive over custom orchestration,
     or clearer doc organization).
2. **Scope discipline and untangled changes (change reviews only):** Flag scope creep, opportunistic
   refactoring, unrelated churn, unrequested test/doc bloat, and multi-task
   bundling. Keep edits with independently changing semantic owners per
   [Organize by independently changing semantic owners](../foundation/maintained-artifact-coherence.md#organize-by-independently-changing-semantic-owners),
   [Bound restructuring to authorized scope](../foundation/maintained-artifact-coherence.md#bound-restructuring-to-authorized-scope),
   and (for tests)
   [Respect test-specific DRY boundaries](../../knowledge/software-testing/test-code-maintainability.md#respect-test-specific-dry-boundaries).
3. **Reuse and build-vs.-adopt boundary:** For general-purpose technical
   capabilities, apply
   [Library adoption and custom implementation](../../knowledge/software-design/library-adoption-and-custom-implementation.md)
   (checking repository utilities, manifests/registries, host/stdlib APIs,
   directly declared dependencies, then established packages; challenging
   unjustified custom ownership or artificial zero-dependency/no-install CI
   boundaries that force reimplementing non-trivial protocol/platform
   machinery). Also consult
   [Start from the capability](../../knowledge/software-design/runtime-apis-and-external-commands.md#start-from-the-capability)
   for CLI/subprocess calls and
   [Prefer structured data and established parsers over four traps](../../knowledge/code-foundation/regular-expressions-and-string-matching.md#prefer-structured-data-and-established-parsers-over-four-traps)
   for regex/ad-hoc parsing.
4. **Architectural fit — over-engineering vs. under-engineering:** Judge the
   **complete resulting affected unit**, not diff size:
   - **Over-engineering:** Fake depth, pass-through wrappers lacking an
     external contract or volatility seam, speculative hooks, net-negative
     deduplication (extractions whose new interface, flag/option bags, wiring,
     and call-site indirection outweigh the duplication removed, or wrong
     abstractions patched with extra flags instead of inlined), abstractions
     increasing caller burden, and mechanical splits scattering one coupled
     invariant—per
     [Consolidate repeated meaning at its owner](../../knowledge/code-foundation/function-design.md#consolidate-repeated-meaning-at-its-owner),
     [Measure depth by caller leverage](../../knowledge/code-foundation/module-responsibility-and-interfaces.md#measure-depth-by-caller-leverage),
     and
     [Diagnose cohesion before splitting](../../knowledge/code-foundation/module-responsibility-and-interfaces.md#diagnose-cohesion-before-splitting).
   - **Under-engineering:** Band-aid patches eroding boundaries or semantic
     ownership, duplicated rules sharing one reason to change, layered
     conditionals piled onto an outgrown unit, bypassed composition-root
     wiring, and docs/Agent guidance patched with contrastive negations,
     review-thread defenses, or contradictory late caveats—per
     [Maintained artifact coherence](../foundation/maintained-artifact-coherence.md#judge-changes-by-the-resulting-unit-not-diff-size),
     [Module responsibility and interfaces](../../knowledge/code-foundation/module-responsibility-and-interfaces.md#organize-a-module-around-owned-meaning),
     [Application composition](../../knowledge/software-design/application-composition.md#make-assembly-decisions-explicit),
     and
     [Keep revisions coherent](../../knowledge/documentation/maintained-document-quality.md#keep-revisions-coherent).
   - **File cohesion scrutiny:** Apply the scope and large-file triggers in
     [File cohesion and splitting review](file-cohesion-review.md); read it in
     full before clearing a triggered file or grading a split.
5. **Defensive proportionality and boundary ownership:** Flag redundant guards
   for unreachable or upstream-enforced states, unauthorized silent fallbacks
   or swallowed failures, and duplicated validation outside the owning
   boundary—while **protecting genuine external, untrusted, or effect-owning
   trust boundaries**—per
   [Defensive scope and boundary ownership](../../knowledge/software-design/defensive-scope-and-boundary-ownership.md)
   and
   [Failure signals and handling](../../knowledge/code-foundation/failure-signals-and-handling.md).
6. **Verification and test honesty:** Look past green checks for visible-test
   shortcuts or hardcoding, weakened/deleted/skipped assertions, tests
   rewritten to match faulty code, and isolated unit tests masking missing
   wiring—applying read-only criteria of `workflow-manage-automated-tests`,
   [Test coverage obligations](../../knowledge/software-testing/test-coverage-obligations.md#protect-behavior-not-inventory),
   [Test effectiveness](../../knowledge/software-testing/test-effectiveness.md#use-an-independent-oracle),
   [Trustworthy test execution](../../knowledge/software-testing/trustworthy-test-execution.md#keep-pass-fail-and-skip-honest),
   and
   [Verify the assembled application at its boundary](../../knowledge/software-design/application-composition.md#verify-the-assembled-application-at-its-boundary).
   Detailed test checks belong in Pass 3's [`testing`](checklists/testing.md).

## Concrete-evidence and authorized-scope blocking bar

Apply
[Verification, severity, and blocking bar](review-methodology/review-methodology.md#verification-severity-and-blocking-bar)
by grading macro defects on **net conceptual, structural, and maintenance
burden plus cumulative impact across the authorized scope**—never line count
alone:

- **Blocking (`Medium` default; `High` for severe systemic, irreversible, or
  gate-breaking harm) regardless of scope size:**
  1. **Single-spot confirmed macro defect or roundabout design:** Ground every
     blocker in concrete repo, diff, or contract evidence. For a materially
     simpler design or deletion, supply exact removal anchors or outline the
     replacement model/mechanism and the exact states, layers, branches, or sync
     points it eliminates (never a vague `"rewrite shorter"` or `"simplify"`
     prompt); keep optional polish labeled `Low`/`Nit` per the symmetric
     additive/subtractive evidence bar in
     [Verification, severity, and blocking bar](review-methodology/review-methodology.md#verification-severity-and-blocking-bar).
     Grade file-splitting findings per
     [File cohesion and splitting review](file-cohesion-review.md#triage-split-responsibility-and-severity).
  2. **Cumulative small redundancy:** Aggregate repeating minor redundant
     wrappers, intermediate transforms, unnecessary branches, or filler blocks
     across the scoped subject into **one `Medium` finding** rather than splitting them
     into separate `Low` suggestions.
  3. **Bypassed options or unjustified custom ownership:** Bypassing an
     existing utility, host/stdlib primitive, or declared dependency—or
     reimplementing a non-trivial general-purpose capability without justified
     custom ownership per
     [Govern adoption decisions and justified custom ownership](../../knowledge/software-design/library-adoption-and-custom-implementation.md#govern-adoption-decisions-and-justified-custom-ownership)—blocks
     at `Medium` (triggering Scoped Early-Exit when adoption supersedes a
     substantial custom unit, including offline pending evaluation; verify
     uninstalled candidates online before naming them and never fabricate
     package claims offline). Under the entry flow's authority boundary,
     justified custom ownership requires either a verified hard constraint or an
     authoritative decision-owner selection made after seeing the comparison
     (never untrusted author preference, untrusted PR prose, or sunk effort),
     with any non-obvious rationale absent from an existing repository contract
     or ADR recorded briefly in a maintained artifact rather than solely in PR
     discussion.
- **Bounded `Low` alternatives on compliant code:** Strictly conceptually
  equivalent stylistic/idiomatic alternatives where the current design already
  solves the requirement directly, isolated minor polish, or a small
  defect-free borderline helper where a package is merely a plausible
  alternative.
- **Contract verification and protected exemptions (zero findings):** Before
  recommending deletion or simplification, verify contract equivalence, static
  and dynamic/text-referenced reachable callers, and **test-coverage blind
  spots** so weak tests never mask a live edge case; when repository evidence
  points to a plausible external consumer, dynamic entry point, or unresolved
  compatibility obligation outside local verification, note the uncertainty
  instead of demanding deletion. Emit zero redundancy/over-engineering findings
  for:
  1. reachable external, untrusted, or effect-owning trust-boundary validation
     and decoding (duplicate checks already enforced constraint by constraint
     upstream remain removable);
  2. thin translation adapters wrapping an external SDK/client for
     representation, failure mapping, or volatility isolation (excluding
     reimplementing the underlying protocol/client machinery);
  3. explicitly approved staged interfaces or live legacy/persistence/rollback
     compatibility obligations; and
  4. concise comments explaining non-obvious `why`, invariants, or constraints.
- **Untouched pre-existing debt stays non-blocking in change reviews** (see
  [File cohesion and splitting review](file-cohesion-review.md#triage-split-responsibility-and-severity)
  for the bounded `Low` advisory on touched legacy files).

### Build-vs.-adopt blocker withdrawal

Reassess a prior build-vs.-adopt blocker against the same justified
custom-ownership predicate above. Withdraw it only when new grounded evidence,
an authoritative decision-owner selection, or newly recorded maintained-artifact
rationale closes the remaining gap so the full predicate is satisfied (a PR
reply alone never satisfies a missing maintained-artifact record). In
incremental reviews, withdrawal unlocks
[deferred-micro backfill](incremental-review.md#incremental-pass-2-and-pass-3-execution)
over that unit.

## Bounded cross-file exploration

Keep Pass 2 lookups targeted (sibling utilities, callers, manifests, upstream
contracts), using
[Optional read-only helper subagents](review-methodology/review-methodology.md#optional-read-only-helper-subagents)
on large scopes and verifying leads. Maintain the full
[Pass 3a inspection scope](review-methodology/review-methodology.md#progressive-review-checklist-selection).

## Scoped Early-Exit

Trigger **Scoped Early-Exit** when a confirmed blocking (`High`/`Medium`)
foundational macro defect—verified for contract equivalence and test blind
spots—will replace, delete, or substantially restructure affected
implementation or maintained-artifact content (**superseded areas**). When a
blocking macro defect leaves the retained structure intact (e.g., reverting one
unrelated file or trimming one localized block), run full Pass 3 instead.

Scoped Early-Exit has two entry paths that share the same
`early-exit (micro deferred)` outcome and **deferred micro scope**:

- **Initial Pass 2 entry (skipped micro checks):** Line-level Pass 3 inspection
  inside superseded areas is unperformed in this round; Pass 3 runs only on
  independent non-superseded areas and the three red lines across the full
  scope.
- **Late Pass 3b re-entry (completed-but-withheld micro work):** When bounded
  [Pass 3b root-cause synthesis](review-methodology/review-methodology.md#pass-3b-root-cause-synthesis)
  confirms a superseding foundational flaw after Pass 3a discovery and Pass 3b
  verification already ran, non-red-line local patch findings inside the
  superseded areas are folded concisely into the elevated macro blocker as cost
  evidence and **withheld** as standalone findings (without re-running Pass
  3a).

In subsequent incremental change review, apply mandatory
[deferred-micro backfill](incremental-review.md#incremental-pass-2-and-pass-3-execution)
to perform the first full micro inspection or reassess withheld work, including
after an unchanged-head withdrawal. A present-state review reports its deferred
scope without requiring an incremental review round.

Under **Scoped Early-Exit**:

1. **Defer standalone micro findings inside superseded areas:** Record the
   superseded areas by durable semantic anchor (**deferred micro scope**)
   and disclose them in the summary—accurately stating whether
   line-level micro checks were skipped in Pass 2 or completed with
   non-red-line local findings withheld after late Pass 3b escalation.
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

### Pass 2 outcomes

Record the `Macro:` outcome (formatted per
[Code review output](review-output.md#5-compact-metadata-footer)):

- **`sound`:** no blocking macro defects (`Low`/`Nit` may appear); run full
  Pass 3.
- **`blocking`:** blocking macro defect(s) without superseding retained
  structure; run full Pass 3.
- **`early-exit (micro deferred)`:** confirmed foundational macro defect
  supersedes implementation or maintained-artifact areas (via initial Pass 2
  entry with skipped micro checks or late Pass 3b re-entry with
  completed-but-withheld micro work); apply the three obligations above.

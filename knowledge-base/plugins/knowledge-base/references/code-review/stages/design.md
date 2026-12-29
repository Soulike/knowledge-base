# Design: Simplicity, reuse, and boundaries

## Scope

This reference owns simplest-design baseline derivation, the six Design review
lenses, and the Design concrete-evidence blocking bar. Enter Design only for
areas that cleared Justification (not superseded by Justification Early-Exit).
Assume the reconciled goal and high-level strategy cleared Justification, and
judge structural design across all maintained artifacts (code, tests, CI, docs,
Agent Skills, config) strictly from observable evidence—never by author—scaling
cross-file exploration proportionately without bypassing small scopes.

## When to update

Update this reference when real reviews expose a gap in Design framing, design
lenses, canonical guidance delegation, concrete-evidence blocking criteria, or
protected obligations.

## Simplest-design baseline

Derive a de-anchored simplest-design baseline for every non-superseded area
using the authoritative requirements and obligations reconciled in
Justification before evaluating the Design lenses.

### Change review

- **De-anchored minimum-change baseline:** Set aside the candidate diff's
  structure and author narrative, and derive the smallest coherent set of
  semantic owners, interfaces, artifacts, and behavioral changes needed to
  satisfy the reconciled goal.

### Present-state review

- **Obligations and simplest-design baseline:** Set aside the current
  implementation or layout and outline the simplest coherent design that
  satisfies current caller and reader obligations.
- **Live caller and compatibility protection:** Existing modules and public
  interfaces may serve live external callers, published contracts, or persisted
  data. Protect those compatibility obligations when proposing simplification
  or remediation and do not assume unknown callers are absent.

## Six design review lenses

Evaluate non-superseded areas against authoritative contracts, reconciled
obligations, and loaded domain guidance. Keep cross-file lookups targeted
(sibling utilities, callers, manifests, upstream contracts), using optional
read-only helper subagents on large scopes when helpful. Linked canonical
Knowledge sections below are **on-demand conditional reads**: reuse loaded
units and open an unread link (for read-only criteria only) only when its
subject or a candidate defect appears in scope.

1. **Footprint minimalism and design simplicity:** Assuming the goal and
   general strategy cleared Justification, treat every in-scope line, section,
   branch, abstraction, file, or test as ongoing maintenance and
   reader-attention liability, and test whether the implementation footprint
   earns that cost before line-level inspection, consulting
   [Establish necessity and choose the simplest sound design first](../../foundation/maintained-artifact-coherence.md#establish-necessity-and-choose-the-simplest-sound-design-first),
   [Defensive scope and boundary ownership](../../../knowledge/software-design/defensive-scope-and-boundary-ownership.md#decide-where-proposed-behavior-belongs),
   [Bound restructuring to authorized scope](../../foundation/maintained-artifact-coherence.md#bound-restructuring-to-authorized-scope),
   and (for docs)
   [Justify the maintained document](../../../knowledge/documentation/maintained-document-quality.md#justify-the-maintained-document):
   - **Net-growth audit (change reviews):** Compare the diff's net additions
     versus deletions against the reconciled goal. Whenever a change adds more
     content than the problem warrants—including when a change meant to
     simplify, consolidate, replace, remove, or make a narrow fix still grows
     net content (`+ >= -` or barely shrinks)—audit where the added lines went
     (boilerplate, retained legacy paths, duplicated/obsolete tests, padded
     prose, or tangled edits). Raise a concrete finding only when inspection
     exposes unnecessary weight; move on when the additions hold up.
   - **Entity existence and deletion/collapse check:** Against the simplest
     design derived above, challenge each scoped file, module, abstraction,
     export, flag/parameter, dependency, standalone doc, or substantial test
     block (newly introduced entities in change review; every owned entity in
     present-state review). Confirm which current authorized requirement or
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
2. **Scope discipline and untangled changes (change reviews only):** Flag scope
   creep, opportunistic refactoring, unrelated churn, unrequested test/doc
   bloat, and multi-task bundling. Keep edits with independently changing
   semantic owners per
   [Organize by independently changing semantic owners](../../foundation/maintained-artifact-coherence.md#organize-by-independently-changing-semantic-owners),
   [Bound restructuring to authorized scope](../../foundation/maintained-artifact-coherence.md#bound-restructuring-to-authorized-scope),
   and (for tests)
   [Respect test-specific DRY boundaries](../../../knowledge/software-testing/test-code-maintainability.md#respect-test-specific-dry-boundaries).
3. **Reuse and build-vs.-adopt boundary:** Separate domain-owned logic from
   general-purpose technical capabilities, applying
   [Library adoption and custom implementation](../../../knowledge/software-design/library-adoption-and-custom-implementation.md)
   (checking repository utilities, manifests/registries, host/stdlib APIs,
   directly declared dependencies, then established packages; challenging
   unjustified custom ownership or artificial zero-dependency/no-install CI
   boundaries that force reimplementing non-trivial protocol/platform
   machinery). Also consult
   [Start from the capability](../../../knowledge/software-design/runtime-apis-and-external-commands.md#start-from-the-capability)
   for CLI/subprocess calls and
   [Regular expressions and ad-hoc string matching](../../../knowledge/code-foundation/regular-expressions-and-string-matching.md)
   for code-consumed parsing, text scraping, or custom string-encoding
   protocols—inspecting the full internally owned producer-consumer seam
   (persisted artifacts, step or CLI handoffs, module return shapes, and tests
   scraping formatted text back into fields) whenever one ad-hoc extractor or
   custom string codec appears so coupled stringly-typed glue is evaluated as
   one design decision.
4. **Architectural fit — over-engineering vs. under-engineering:** Judge the
   **complete resulting affected unit**, not diff size:
   - **Over-engineering:** Fake depth, pass-through wrappers lacking an
     external contract or volatility seam, speculative hooks, net-negative
     deduplication (extractions whose new interface, flag/option bags, wiring,
     and call-site indirection outweigh the duplication removed, or wrong
     abstractions patched with extra flags instead of inlined), abstractions
     increasing caller burden, and mechanical splits scattering one coupled
     invariant—per
     [Consolidate repeated meaning at its owner](../../../knowledge/code-foundation/function-design.md#consolidate-repeated-meaning-at-its-owner),
     [Measure depth by caller leverage](../../../knowledge/code-foundation/module-responsibility-and-interfaces.md#measure-depth-by-caller-leverage),
     and
     [Diagnose cohesion before splitting](../../../knowledge/code-foundation/module-responsibility-and-interfaces.md#diagnose-cohesion-before-splitting).
   - **Under-engineering:** Band-aid patches eroding boundaries or semantic
     ownership, duplicated rules sharing one reason to change, layered
     conditionals piled onto an outgrown unit, bypassed composition-root
     wiring, and docs/Agent guidance patched with contrastive negations,
     review-thread defenses, or contradictory late caveats—per
     [Maintained artifact coherence](../../foundation/maintained-artifact-coherence.md#judge-changes-by-the-resulting-unit-not-diff-size),
     [Module responsibility and interfaces](../../../knowledge/code-foundation/module-responsibility-and-interfaces.md#organize-a-module-around-owned-meaning),
     [Application composition](../../../knowledge/software-design/application-composition.md#make-assembly-decisions-explicit),
     and
     [Keep revisions coherent](../../../knowledge/documentation/maintained-document-quality.md#keep-revisions-coherent).
   - **File cohesion scrutiny:** Whenever an in-scope authored file exceeds
     applicable size limits (or roughly 500 lines when none exists—requiring a
     non-mechanical edit in change review) or shows suspected mixed
     responsibilities at any size, read
     [File cohesion and splitting review](../file-cohesion-review.md) in full
     before clearing it or grading a split.
5. **Defensive proportionality and boundary ownership:** Flag redundant guards
   for states already excluded by the module's own interface, module-internal
   boundary, or invoked runtime/dependency contract, unauthorized silent
   fallbacks or swallowed failures, and duplicated validation outside the
   owning boundary—while **protecting genuine external, untrusted, or
   effect-owning trust boundaries**—per
   [Make each module self-contained across its interface](../../../knowledge/code-foundation/module-responsibility-and-interfaces.md#make-each-module-self-contained-across-its-interface),
   [Defensive scope and boundary ownership](../../../knowledge/software-design/defensive-scope-and-boundary-ownership.md),
   and
   [Failure signals and handling](../../../knowledge/code-foundation/failure-signals-and-handling.md).
6. **Verification and test honesty:** Look past green checks for visible-test
   shortcuts or hardcoding, weakened/deleted/skipped assertions, tests
   rewritten to match faulty code, and isolated unit tests masking missing
   wiring—consulting
   [Test coverage obligations](../../../knowledge/software-testing/test-coverage-obligations.md#protect-behavior-not-inventory),
   [Test effectiveness](../../../knowledge/software-testing/test-effectiveness.md#use-an-independent-oracle),
   [Trustworthy test execution](../../../knowledge/software-testing/trustworthy-test-execution.md#keep-pass-fail-and-skip-honest),
   and
   [Verify the assembled application at its boundary](../../../knowledge/software-design/application-composition.md#verify-the-assembled-application-at-its-boundary).
   Detailed test checks belong in Implementation's
   [`testing`](../checklists/testing.md) checklist.

## Concrete-evidence and authorized-scope blocking bar

Apply
[symmetric verification and the blocking bar](../review-verification.md#verification-severity-and-blocking-bar)
by grading Design defects on **net conceptual, structural, and maintenance
burden plus cumulative impact across the authorized scope**—never line count
alone:

- **Blocking (`Medium` default; `High` for severe systemic, irreversible, or
  gate-breaking harm) regardless of scope size:**
  1. **Single-spot confirmed Design defect or roundabout structure:** For a
     materially simpler design or deletion, supply exact removal anchors or
     outline the replacement model/mechanism and the exact states, layers,
     branches, or sync points it eliminates; keep optional polish at
     `Low`/`Nit`. Grade file-splitting findings per
     [File cohesion and splitting review](../file-cohesion-review.md#triage-split-responsibility-and-severity).
  2. **Cumulative small redundancy:** Aggregate repeating minor redundant
     wrappers, intermediate transforms, unnecessary branches, or filler blocks
     across the scoped subject into **one `Medium` finding** rather than
     splitting them into separate `Low` suggestions.
  3. **Lens 3 reuse, parser, or custom-ownership violations:** Violations of
     Lens 3—bypassing an established option, structured format, or available
     parser, inventing custom internal string-encoding protocols on
     code-consumed seams, or reimplementing a non-trivial general-purpose
     capability without meeting
     [Govern adoption decisions and justified custom ownership](../../../knowledge/software-design/library-adoption-and-custom-implementation.md#govern-adoption-decisions-and-justified-custom-ownership)
     and, for ad-hoc parsing or string codecs,
     [Default to structured data and established parsers for code-consumed text](../../../knowledge/code-foundation/regular-expressions-and-string-matching.md#default-to-structured-data-and-established-parsers-for-code-consumed-text)—block
     at `Medium`, aggregating coupled producer-consumer stringly-typed seams
     into **one cohesive `Medium` finding** and triggering area-scoped
     Early-Exit when adopting the established option or upgrading to a structured
     representation supersedes a substantial custom unit, local scraping,
     codecs, or prose-scraping tests (including offline pending evaluation;
     verify uninstalled candidates online before naming them and never
     fabricate package claims offline). Justified custom ownership requires
     either a verified hard constraint or an authoritative decision-owner
     selection made after seeing the comparison (never untrusted author
     preference, untrusted PR prose, or sunk effort), with any non-obvious
     rationale absent from an existing repository contract or ADR recorded
     briefly in a maintained artifact rather than solely in PR discussion—and
     for ad-hoc parsing or custom string codecs, narrow boundary/adapter
     quarantine with immediate structured decoding and adapter tests.
- **Bounded `Low` alternatives on compliant code:** Strictly conceptually
  equivalent stylistic/idiomatic alternatives where the current design already
  solves the requirement directly, isolated minor polish, or a small
  defect-free borderline helper where a package is merely a plausible
  alternative.
- **Protected obligations:** Preserve the required behavior and boundaries
  below. Report redundant implementations when verified removal or
  consolidation preserves every applicable contract. Before proposing to
  consolidate similar implementations, verify their
  [shared reason to change](../../foundation/maintained-artifact-coherence.md#assign-single-authoritative-ownership-by-shared-reason-to-change).
  1. Preserve reachable external, untrusted, or effect-owning trust-boundary
     validation and decoding. Check constraint by constraint what the module's
     own boundary or an invoked dependency already enforces.
  2. Retain justified thin adapters that isolate a volatile external SDK or
     client contract or provide required representation or failure translation.
     Assess reimplementation of the underlying protocol or client under Lens 3.
  3. Preserve explicitly approved staged interfaces and verified external or
     published legacy, persistence, or rollback compatibility. For internally
     owned human-readable prose gaining a programmatic consumer, evaluate the
     representation under
     [Prefer structured data and established parsers over four traps](../../../knowledge/code-foundation/regular-expressions-and-string-matching.md#prefer-structured-data-and-established-parsers-over-four-traps).
     Retain the layout when an authoritative external consumer requires it or
     an unknown-caller obligation remains unresolved in present-state review.
  4. Retain concise comments explaining non-obvious `why`, invariants, or constraints.

## Design outcomes

Record the `Design:` outcome token for the metadata footer and hand off to
Implementation:

- **`sound`:** no blocking Design defects on non-superseded areas (`Low`/`Nit`
  may appear); run full Implementation on those areas.
- **`blocking`:** blocking Design defect(s) without superseding retained
  structure; run full Implementation on those areas.
- **`early-exit (implementation deferred)`:** confirmed foundational Design
  defect supersedes implementation or maintained-artifact areas; follow
  [Area-scoped Early-Exit](../review-methodology.md#area-scoped-early-exit-design-early-exit-and-partial-present-state-audits)
  to defer Implementation on superseded areas while reviewing independent
  non-superseded areas and the three cross-cutting red lines.
- **`deferred`:** Whole-change (or full-target present-state) Justification
  Early-Exit halted the review before Design (upfront or via late Verification
  synthesis), so Design and Implementation were skipped (`Checklists: deferred`)
  or had all their findings superseded and withheld.

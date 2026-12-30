# Structural design lenses

## Scope

Mode-neutral structural design review across maintained artifacts (code, tests,
CI, docs, Skills, config): simplest-design baseline, five lenses, blocking bar,
and protected obligations. Apply to direction-sound areas from observable
evidence (never by author), scaling cross-file inspection proportionately
without skipping small scopes. Workflows own stage order, deferral, and change
grounding.

## When to update

Update when reviews expose gaps in baseline derivation, lenses, delegation,
calibration, or protected obligations.

## Simplest-design baseline

Set aside candidate layout/narrative and derive a **de-anchored simplest-design
baseline**: the smallest coherent set of semantic owners, interfaces, data
models, and artifacts meeting authoritative requirements and active caller,
reader, and compatibility obligations. Protect verified or plausibly live
external callers, published contracts, and persisted compatibility; never
assume unknown callers absent.

## Five structural design lenses

Evaluate active areas against contracts and loaded guidance via targeted
lookups (siblings, callers, manifests, contracts) and optional read-only helper
subagents on large scopes. Linked Knowledge is an **on-demand read**: reuse
loaded units and open unread links (criteria only) when relevant.

1. **Footprint minimalism and simplicity:** Treat every line, section, branch,
   or abstraction as carrying cost per
   [necessity/simplicity](../foundation/maintained-artifact-coherence.md#establish-necessity-and-choose-the-simplest-sound-design-first),
   [behavior placement](../../knowledge/software-design/defensive-scope-and-boundary-ownership.md#decide-where-proposed-behavior-belongs),
   [authorized scope](../foundation/maintained-artifact-coherence.md#bound-restructuring-to-authorized-scope),
   and (docs)
   [document justification](../../knowledge/documentation/maintained-document-quality.md#justify-the-maintained-document):
   - **Entity existence and collapse:** Challenge each file, module,
     abstraction, export, flag/parameter, dependency, standalone doc, or test
     block against the baseline for its active consumer and what guarantee
     removal/inlining loses. Flag speculative scope, spent migration
     scaffolding, unrequested shims or incomplete caller migrations,
     live-old-path workarounds (wrapping obsolete logic instead of replacing or
     deleting it), multi-interpretation hedging, and exploration residue.
   - **Whole-unit simplification:** Check if a smaller contract-equivalent
     model suffices (cleaner data/type model removing guards, better owner,
     declarative/runtime primitive over glue, clearer doc layout).
2. **Reuse and build-vs.-adopt boundary:** Separate domain logic from general
   capabilities per
   [library adoption](../../knowledge/software-design/library-adoption-and-custom-implementation.md)
   (repo utilities, manifests/registries, host/stdlib APIs, declared deps,
   established packages; challenge unjustified custom ownership or artificial
   zero-dependency/no-install CI limits reimplementing non-trivial
   protocol/platform machinery). Consult
   [runtime capabilities](../../knowledge/software-design/runtime-apis-and-external-commands.md#start-from-the-capability)
   for CLI/subprocess calls and
   [regex/string matching](../../knowledge/code-foundation/regular-expressions-and-string-matching.md)
   for code-consumed parsing, scraping, or string codecs—auditing the full
   internally owned producer-consumer seam (persisted artifacts, CLI/step
   handoffs, return shapes, scraping tests) as one decision.
3. **Architectural fit — over- vs. under-engineering:** Judge the **complete
   resulting unit**:
   - **Over-engineering:** Fake depth, pass-through wrappers lacking a contract
     or volatility seam, speculative hooks, net-negative deduplication
     (extractions whose interface, option bags, wiring, and indirection
     outweigh removed duplication, or wrong abstractions patched with flags
     instead of inlined), caller-burdening abstractions, and mechanical splits
     scattering coupled invariants—per
     [function ownership](../../knowledge/code-foundation/function-design.md#consolidate-repeated-meaning-at-its-owner),
     [module depth](../../knowledge/code-foundation/module-responsibility-and-interfaces.md#measure-depth-by-caller-leverage),
     and
     [cohesion diagnosis](../../knowledge/code-foundation/module-responsibility-and-interfaces.md#diagnose-cohesion-before-splitting).
   - **Under-engineering:** Band-aid patches eroding boundaries/ownership,
     duplicated rules with one reason to change, layered conditionals on an
     outgrown unit, bypassed composition-root wiring, and docs/Agent guidance
     patched with contrastive negations, review-thread defenses, or
     contradictory late caveats—per
     [resulting-unit coherence](../foundation/maintained-artifact-coherence.md#judge-changes-by-the-resulting-unit-not-diff-size),
     [owned meaning](../../knowledge/code-foundation/module-responsibility-and-interfaces.md#organize-a-module-around-owned-meaning),
     [explicit assembly](../../knowledge/software-design/application-composition.md#make-assembly-decisions-explicit),
     and
     [coherent revisions](../../knowledge/documentation/maintained-document-quality.md#keep-revisions-coherent).
   - **File cohesion scrutiny:** When an in-scope authored file exceeds project
     limits (or ~500 lines) or mixes responsibilities at any size, read
     [file cohesion](file-cohesion-review.md) in full before clearing or
     grading a split.
4. **Defensive proportionality and boundary ownership:** Flag redundant guards
   for states excluded by the unit's interface, internal boundary, or invoked
   runtime/dependency contract, unauthorized silent fallbacks/swallowed
   failures, and duplicated validation outside its owner—while **protecting
   genuine external, untrusted, or effect-owning trust boundaries**—per
   [interface self-containment](../../knowledge/code-foundation/module-responsibility-and-interfaces.md#make-each-module-self-contained-across-its-interface),
   [boundary ownership](../../knowledge/software-design/defensive-scope-and-boundary-ownership.md),
   and
   [failure signals](../../knowledge/code-foundation/failure-signals-and-handling.md).
5. **Verification and test honesty:** Look past green checks for visible-test
   shortcuts/hardcoding, weakened/deleted/skipped assertions, tests rewritten
   to fit faulty code, and isolated unit tests masking missing wiring—per
   [coverage obligations](../../knowledge/software-testing/test-coverage-obligations.md#protect-behavior-not-inventory),
   [independent oracles](../../knowledge/software-testing/test-effectiveness.md#use-an-independent-oracle),
   [honest execution](../../knowledge/software-testing/trustworthy-test-execution.md#keep-pass-fail-and-skip-honest),
   and
   [boundary verification](../../knowledge/software-design/application-composition.md#verify-the-assembled-application-at-its-boundary).
   Detailed test checks live in [`testing`](checklists/testing.md).

## Design blocking bar and protected obligations

Apply
[symmetric verification](review-standards.md#grounded-symmetric-verification),
grading on **net conceptual, structural, and maintenance burden plus cumulative
impact across authorized scope**—never line count alone:

- **Blocking (`Medium` default; `High` for severe systemic, irreversible, or
  gate-breaking harm) at any scope size:**
  1. **Single-spot defect or roundabout structure:** Give exact removal anchors
     or the simpler model and eliminated states, layers, branches, or sync
     points; keep polish at `Low`/`Nit`. Grade splits per
     [split triage](file-cohesion-review.md#triage-split-responsibility-and-severity).
  2. **Cumulative small redundancy:** Aggregate repeating minor wrappers,
     transforms, branches, or filler blocks into **one `Medium` finding**
     rather than separate `Low` notes.
  3. **Lens 2 reuse, parser, or custom-ownership violations:** Bypassing an
     established option, structured format, or parser, inventing string codecs
     on code-consumed seams, or reimplementing non-trivial capabilities without
     [custom ownership](../../knowledge/software-design/library-adoption-and-custom-implementation.md#govern-adoption-decisions-and-justified-custom-ownership)
     and (parsing/codecs)
     [parser defaults](../../knowledge/code-foundation/regular-expressions-and-string-matching.md#default-to-structured-data-and-established-parsers-for-code-consumed-text)
     blocks at `Medium`. Aggregate coupled stringly-typed seams into **one
     `Medium` finding** and defer checklists in superseded areas when adoption
     replaces substantial custom code, scraping, codecs, or scraping tests
     (including offline pending evaluation; verify uninstalled packages online
     before naming them; never fabricate offline claims). Justified custom
     ownership requires a verified hard constraint or authoritative
     decision-owner choice after comparison (never untrusted preference, prose,
     or sunk effort), with non-obvious rationale absent from contracts/ADRs
     briefly recorded in a maintained artifact (not only review threads)—and
     for ad-hoc parsing/codecs, narrow adapter quarantine with immediate
     structured decoding and adapter tests.
- **Area-scoped deferral:** Deferring checklists in a superseded area requires
  verified contract equivalence, static/dynamic caller reachability, and
  test-coverage blind-spot checks proving replacement deletes or substantially
  restructures that area, keeping independent areas and
  [cross-cutting red lines](review-standards.md#cross-cutting-red-lines)
  audited.
- **Bounded `Low` alternatives:** Equivalent stylistic/idiomatic alternatives
  on direct code, isolated polish, or a small defect-free borderline helper
  where a package is merely plausible.
- **Protected obligations:** Preserve these boundaries; report redundancy only
  when removal/consolidation preserves all contracts after checking
  [shared reason to change](../foundation/maintained-artifact-coherence.md#assign-single-authoritative-ownership-by-shared-reason-to-change):
  1. Reachable external, untrusted, or effect-owning trust-boundary
     validation/decoding (checking constraint by constraint what the unit's
     boundary or dependencies already enforce).
  2. Justified thin adapters isolating volatile external SDK/client contracts
     or translating representation/failures (judge protocol/client
     reimplementation under Lens 2).
  3. Approved staged interfaces and verified external or published legacy,
     persistence, or rollback compatibility. For internally owned prose gaining
     a programmatic consumer, evaluate per
     [structured-data traps](../../knowledge/code-foundation/regular-expressions-and-string-matching.md#prefer-structured-data-and-established-parsers-over-four-traps),
     retaining layout when an external consumer requires it or unknown-caller
     obligations remain unresolved.
  4. Concise comments explaining non-obvious `why`, invariants, or constraints.

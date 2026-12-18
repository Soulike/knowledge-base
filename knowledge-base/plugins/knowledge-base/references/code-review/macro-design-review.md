# Macro design review

## Scope

This reference owns the Pass 2 Macro Design & Approach Gate (and incremental
macro reassessment) shared by diff-review and pull-request-review workflows.
Read it on every non-trivial change that does not qualify for the trivial-change
or incremental fast path in
[Code review methodology](review-methodology/review-methodology.md)
and [Incremental code review](incremental-review.md).

Apply three universal rules throughout the Pass 2 Macro Design & Approach Gate:

- **Actor neutrality:** Judge strictly from observable code, tests, maintained
  artifacts, and contracts. Never speculate about or vary standards by who
  authored the change.
- **All maintained artifacts:** Evaluate code, tests, CI/automation workflows,
  maintained documentation, Agent Skills, and configuration. Apply only the
  lenses relevant to the changed artifact and omit inapplicable lenses silently
  without emitting `N/A` checklists or boilerplate.
- **Proportionate scaling, no size bypass:** Never skip the Pass 2 Macro
  Design & Approach Gate based on small line or file counts—short behavioral
  diffs routinely hide duplicate helpers, band-aid conditionals, silent
  fallbacks, or weakened test assertions. Scale cross-file investigation effort
  proportionately to change complexity; bypass the Pass 2 Macro Design &
  Approach Gate only through the explicit trivial-change or incremental fast
  paths after Checkpoint 2 guidance evaluation.

## When to update

Update this reference when real code or pull-request reviews reveal a gap in
macro lenses, one-way canonical guidance delegation, concrete-evidence blocking
criteria, bounded exploration discipline, or Scoped Early-Exit rules.

## Six macro review lenses

Evaluate the change as a whole against comparison-base contracts, authoritative
requirements, and loaded domain guidance across six orthogonal lenses. Linked
canonical Knowledge sections and sibling Workflow Skills below are
**conditional, on-demand reading**—never an unconditional reading list: reuse
units already loaded and current from Checkpoint 2, and open an unread linked
section or sibling Workflow (for read-only criteria only) only when its
observable subject or a candidate defect under that lens appears in the diff.

1. **Problem fit and necessity:** Verify that the change solves an authorized
   requirement, that newly introduced code, abstractions, or artifacts actually
   need to exist, and whether a materially simpler whole-change approach meets
   the same contract. Challenge spent migration scaffolding, speculative
   responsibilities lacking an approved delivery stage, and unnecessary
   machinery—consulting (for staged changes or responsibility placement)
   [Justify responsibilities throughout staged changes](../../knowledge/software-design/defensive-scope-and-boundary-ownership.md#justify-responsibilities-throughout-staged-changes)
   and
   [Decide where proposed behavior belongs](../../knowledge/software-design/defensive-scope-and-boundary-ownership.md#decide-where-proposed-behavior-belongs),
   (for restructuring scope boundaries)
   [Bound restructuring to authorized scope](../foundation/maintained-artifact-coherence.md#bound-restructuring-to-authorized-scope),
   and (for maintained documentation)
   [Justify the maintained document](../../knowledge/documentation/maintained-document-quality.md#justify-the-maintained-document).
2. **Scope discipline and untangled changes:** Identify scope creep,
   unrequested opportunistic refactoring, unrelated file churn, unrequested test
   or documentation bloat, and multi-task bundling that entangles independent
   goals in one diff. Verify that changes stay with their independently changing
   semantic owners and authorized boundary via
   [Organize by independently changing semantic owners](../foundation/maintained-artifact-coherence.md#organize-by-independently-changing-semantic-owners),
   [Bound restructuring to authorized scope](../foundation/maintained-artifact-coherence.md#bound-restructuring-to-authorized-scope),
   and (when test suites change)
   [Respect test-specific DRY boundaries](../../knowledge/software-testing/test-code-maintainability.md#respect-test-specific-dry-boundaries).
3. **Reuse and build-vs.-adopt boundary:** Whenever the diff introduces a
   helper, parser, validator, protocol client, harness, or reusable technical
   mechanism, check already-available capabilities before accepting custom
   code: existing repository utilities and nearby sibling helpers, built-in
   host-runtime capabilities, language standard-library and platform APIs, and
   directly declared installed mature dependencies (never treating
   transitive-only packages as already available). Flag parallel duplicate
   implementations of existing repository helpers, hand-rolled parsers for
   structured formats, unnecessary external commands where a runtime API fits,
   and conversely unnecessary new dependencies added for trivial logic. When
   reusable machinery or dependencies change, apply the read-only assessment
   criteria of `workflow-evaluate-library-adoption`; when running external CLI
   commands or subprocesses, consult
   [Start from the capability](../../knowledge/software-design/runtime-apis-and-external-commands.md#start-from-the-capability);
   and when parsing structured formats or matching text with regular
   expressions or ad-hoc string operations, consult
   [Prefer structured data and established parsers over four traps](../../knowledge/code-foundation/regular-expressions-and-string-matching.md#prefer-structured-data-and-established-parsers-over-four-traps).
4. **Architectural fit — over-engineering vs. under-engineering:** Judge the
   **complete resulting affected unit**—not merely diff size—against both
   structural extremes:
   - **Over-engineering and over-fragmentation:** Flag fake depth, pass-through
     wrappers that add indirection without isolating a real external contract
     or seam, speculative generality or extension hooks for hypothetical future
     callers, abstractions that expand interface burden without caller
     leverage, and mechanical splits that scatter one tightly coupled invariant
     across files (Shotgun Surgery)—consulting
     [Measure depth by caller leverage](../../knowledge/code-foundation/module-responsibility-and-interfaces.md#measure-depth-by-caller-leverage)
     and
     [Diagnose cohesion before splitting](../../knowledge/code-foundation/module-responsibility-and-interfaces.md#diagnose-cohesion-before-splitting)
     (deliberately thin external translation adapters remain justified when
     they isolate an external contract or technology volatility).
   - **Under-engineering:** Flag localized band-aid patches that erode module
     boundaries or semantic ownership, duplicated rules sharing a single reason
     to change, layered conditionals piled onto an outgrown unit, and hidden or
     bypassed application assembly wiring—consulting
     [Judge changes by the resulting unit, not diff size](../foundation/maintained-artifact-coherence.md#judge-changes-by-the-resulting-unit-not-diff-size),
     [Assign single authoritative ownership by shared reason to change](../foundation/maintained-artifact-coherence.md#assign-single-authoritative-ownership-by-shared-reason-to-change),
     [Organize a module around owned meaning](../../knowledge/code-foundation/module-responsibility-and-interfaces.md#organize-a-module-around-owned-meaning),
     and
     [Refine structure without changing the promised behavior](../../knowledge/code-foundation/function-design.md#refine-structure-without-changing-the-promised-behavior);
     when changing composition-root or application assembly wiring, also
     consult
     [Make assembly decisions explicit](../../knowledge/software-design/application-composition.md#make-assembly-decisions-explicit)
     and
     [Connect shared mechanisms to the required paths](../../knowledge/software-design/application-composition.md#connect-shared-mechanisms-to-the-required-paths);
     and for maintained documentation, consult
     [Keep revisions coherent](../../knowledge/documentation/maintained-document-quality.md#keep-revisions-coherent).
   - **File and module cohesion scrutiny (size-independent defect + large-file
     trigger):** Evaluate file and module cohesion at **any** file size—mixing
     independent responsibilities or degrading cohesion is a defect even in
     small files. In addition, treat any authored maintained file with
     non-mechanical changes in the diff exceeding comparison-base size limits
     (or roughly 500 lines when no project ceiling exists; exempting generated,
     lockfile, vendored, and naturally monolithic pure-data files, and skipping
     purely mechanical or incidental touches such as import-path updates from a
     rename elsewhere) as an automatic high-signal scrutiny trigger. **Whenever
     any file hits that large-file trigger or exhibits suspected mixed
     responsibilities at any size, read
     [File cohesion and splitting review](file-cohesion-review.md) in full**
     before clearing the file or grading a splitting finding.
5. **Defensive proportionality and boundary ownership:** Distinguish genuine
   boundary protection from disproportionate or dishonest defensive code:
   - Flag redundant guards for states unreachable through the real interface or
     already enforced on every supported path by an upstream contract, silent
     fallbacks or swallowed failures that convert errors into defaults or empty
     results without contract authority, and validation duplicated outside the
     semantic or effect-owning boundary.
   - **Protect genuine trust boundaries:** Never penalize runtime decoding,
     canonicalization, authorization, or validation at real external, untrusted,
     or effect-owning boundaries (such as network, file, deserialized, CLI, or
     privileged sink seams) where static types stop.
   - When guards, defaults, fallbacks, or boundary validations change, consult
     [Admit defensive behavior through a reachable owned effect](../../knowledge/software-design/defensive-scope-and-boundary-ownership.md#admit-defensive-behavior-through-a-reachable-owned-effect),
     [Rely on the supported contract and establish uncertain assumptions](../../knowledge/software-design/defensive-scope-and-boundary-ownership.md#rely-on-the-supported-contract-and-establish-uncertain-assumptions),
     [Keep domain policy at its semantic owner](../../knowledge/software-design/defensive-scope-and-boundary-ownership.md#keep-domain-policy-at-its-semantic-owner),
     [Handle a failure where a meaningful response is owned](../../knowledge/code-foundation/failure-signals-and-handling.md#handle-a-failure-where-a-meaningful-response-is-owned),
     and
     [Make absence and defaults explicit](../../knowledge/code-foundation/failure-signals-and-handling.md#make-absence-and-defaults-explicit).
6. **Verification and test honesty:** Look past green checks to judge whether
   verification honestly protects the real contract:
   - Flag special-cased shortcuts or hardcoding targeting visible test inputs,
     weakened, deleted, or dishonestly skipped assertions masking production
     defects, tests rewritten to match faulty code instead of authoritative
     contracts, and green isolated unit tests masking missing integration or
     assembled-boundary checks for cross-component wiring.
   - When tests change or altered observable behavior relies on test claims,
     apply the read-only assessment criteria of `workflow-manage-automated-tests`
     alongside
     [Protect behavior, not inventory](../../knowledge/software-testing/test-coverage-obligations.md#protect-behavior-not-inventory),
     [Use an independent oracle](../../knowledge/software-testing/test-effectiveness.md#use-an-independent-oracle),
     [Test at the owning seam](../../knowledge/software-testing/test-effectiveness.md#test-at-the-owning-seam),
     and
     [Keep pass, fail, and skip honest](../../knowledge/software-testing/trustworthy-test-execution.md#keep-pass-fail-and-skip-honest);
     when verifying cross-component assembly or composition-root wiring, also
     consult
     [Verify the assembled application at its boundary](../../knowledge/software-design/application-composition.md#verify-the-assembled-application-at-its-boundary).
     Detailed test-quality, missing-coverage, seam-placement, failure-path,
     ownership-shift, and suite-execution checks belong in Pass 3's
     [`testing`](checklists/testing.md) checklist.

## Concrete-evidence and authorized-scope blocking bar

Apply the shared four-tier severity model and cumulative blocking bar from
[Verification, severity, and blocking bar](review-methodology/review-methodology.md#verification-severity-and-blocking-bar)
with strict evidence and scope discipline:

- **Blocking (`High`/`Medium`) macro defects require verifiable evidence inside
  the authorized scope:** Grade a macro defect blocking only when grounded in
  checkable repository, diff, or contract evidence strictly within the current
  task's authorized boundary—such as naming the exact reusable repository
  symbol, standard-library API, or directly declared package and its compatible
  contract; tracing the broken module boundary, caller burden, or duplicated
  rule ownership; proving an unreachable defense or unauthorized silent fallback
  along actual call paths; demonstrating the weakened assertion or visible-test
  shortcut; or proving out-of-scope churn outside the authorized requirement.
- **File-splitting responsibility and evidence triage:** Apply
  [File cohesion and splitting review](file-cohesion-review.md#triage-split-responsibility-and-severity)
  for every file-cohesion or large-file finding rather than blocking on line
  count or untouched pre-existing debt.
- **Alternative designs to compliant code are optional (`Low`):** When the
  proposed implementation satisfies its contract and remains maintainable,
  present a materially simpler or cleaner overall alternative as a non-blocking
  **`Low`** suggestion with explicit tradeoffs—never as a blocking defect.
- **No out-of-scope historical-debt blocking or bikeshedding:** Never block a
  properly scoped change to demand refactoring unrelated pre-existing debt
  outside the modified responsibility's authorized boundary, and never block on
  stylistic taste without a verifiable correctness, reuse, scope, contract, or
  maintenance cost.

## Bounded cross-file exploration

Keep Pass 2 repository lookups targeted and hypothesis-driven around the six
lenses—for example, checking nearby sibling modules for an existing utility,
inspecting direct callers of a new abstraction, checking the dependency
manifest for an already-declared library, or verifying an upstream contract
behind a suspected redundant guard. On large or cross-cutting diffs, you may
delegate focused read-only codebase tracing to helper subagents under
[Optional read-only helper subagents](review-methodology/review-methodology.md#optional-read-only-helper-subagents)
while independently verifying every returned lead.

Do not let wider Pass 2 exploration replace diff-level scrutiny: once the
Pass 2 Macro Design & Approach Gate finishes, Pass 3 must systematically return
to every non-superseded changed file and diff hunk so wide context gathering
never causes diff-level recall collapse.

## Scoped Early-Exit

Define three terms before applying this gate:

- **Superseded code:** changed implementation code whose structure, placement,
  or approach will be replaced, deleted, or substantially rewritten when a
  confirmed foundational macro defect is resolved.
- **Scoped Early-Exit:** a Pass 3 scope reduction triggered when a confirmed
  foundational macro defect renders line-by-line micro-polishing inside
  superseded code wasteful, while preserving Pass 3 coverage of independent
  changes and cross-cutting red lines.
- **Deferred micro scope:** the superseded areas—identified by durable semantic
  anchor or responsibility—whose Pass 3 micro review was skipped under Scoped
  Early-Exit and must be backfilled in a later review round once the macro
  blocker resolves or is withdrawn.

### Trigger condition

Enter **Scoped Early-Exit** only when the Pass 2 Macro Design & Approach Gate
confirms at least one blocking (`High` or `Medium`) foundational macro defect
whose fix will supersede, replace, or substantially restructure affected
implementation code (for example, replacing a reinvented custom parser with an
existing library, collapsing a speculative wrapper hierarchy, splitting a newly
authored low-cohesion monolith or extracting a large newly added subsystem
dumped into an existing file, or splitting out an out-of-scope subsystem).

When the gate confirms a blocking macro defect that can be resolved without
superseding the retained implementation (for example, reverting one unrelated
opportunistically refactored file while the core implementation remains valid),
do **not** trigger Scoped Early-Exit: run full Pass 3 on the retained
implementation (the **Blocking** outcome below).

### Pass 3 obligations under Scoped Early-Exit

1. **Skip micro-polishing inside superseded areas:** Omit line-level cleanup,
   local style, and minor edge-case comments inside superseded code so feedback
   stays focused on the architectural fix. Record those areas as deferred micro
   scope and disclose them explicitly in the review summary.
2. **Review every independent, non-superseded change normally:** Systematically
   walk all independent, non-superseded files and diff hunks in the diff and
   apply all semantically matching Pass 3 checklists.
3. **Check three high-signal red lines across the entire diff (including inside
   superseded areas):** Always inspect and report confirmed defects in these
   three areas immediately so critical risks inform the redesign:
   - **Security and trust-boundary violations** (authentication or authorization
     bypasses, injection, path traversal, secret exposure, unsafe trust
     transitions);
   - **Irreversible data or migration hazards** (data loss or corruption,
     destructive schema or persisted-state changes, irreversible harmful side
     effects); and
   - **Test tampering or reward hacking** (weakened, deleted, or dishonestly
     skipped assertions, visible-test shortcuts, or tests altered to fit
     defective code).

### Pass 2 Macro Design & Approach Gate outcomes

Conclude the Pass 2 Macro Design & Approach Gate with one of three outcomes
and format its corresponding `Macro:` metadata token per
[Code review output](review-output.md#5-compact-metadata-footer):

- **Sound:** no blocking (`High`/`Medium`) macro defects were confirmed
  (optional `Low`/`Nit` macro suggestions may still appear); run full Pass 3.
- **Blocking (full Pass 3):** one or more blocking macro defects were
  confirmed without superseding the retained implementation; run full Pass 3.
- **Scoped Early-Exit (micro deferred):** a confirmed foundational macro
  defect supersedes affected implementation code; defer micro-polishing inside
  the superseded areas while checking independent changes and the three red
  lines above.

# Test execution cost

## Scope

This document defines framework-independent invariants for measuring and
reducing automated-test runtime or resource cost without weakening behavioral
protection or execution trust.

## When to update

Update when test-performance work exposes a missing measurement distinction,
comparability rule, cost owner, isolation constraint, or proof boundary.

## Choose the feedback goal

Match cost budgets to the feedback loop (local edit loop, commit gate, broader
integration run); no universal duration fits every test. Never trade protected
behavior or required real integration evidence for speed—cut avoidable setup,
repeated journeys, and idle waits where the contract permits, keeping readable
tests over micro-optimizations within the suite's resource budget.

## Define the cost being compared

"Faster" is multi-dimensional: separate wall-clock duration, summed worker time,
CPU, memory, process/container usage, and external-service consumption, plus
lifecycle phases (import/compile, env creation, setup, hooks, bodies, cleanup,
external processes) when exposed. Attribute cost by test, file, fixture,
environment, shard, or phase—test count alone hides hotspots.

## Require comparable evidence

- **Matched protocol:** Pin each arm's exact source revision, hold non-treatment
  inputs comparable (dependencies, toolchains, runner config, concurrency,
  hardware class, relevant environment), record the evaluated revision or
  configuration difference explicitly, and choose warm-up, sample count,
  stopping rule, and aggregate beforehand for noisy work.
- **Drift control and stability:** Interleave or randomize control and candidate
  runs against drift, reporting distributions or repeated aggregates (never one
  favorable run). Nondeterministic runs must satisfy
  [Trustworthy test execution](trustworthy-test-execution.md) before attributing
  timing deltas.
- **Environment scope:** Local numbers prove claims only for the measured
  environment—never project them onto CI hardware, other platforms, or different
  concurrency models without matching evidence.

## Diagnose the cost owner

Separate required production work (honest latency at a real seam is a product
opportunity, not automatic test waste) from test-system overhead (avoidable
polling, repeated env creation, over-broad fixtures, extra compilation,
duplicated setup, idle waits). Keep protected behavior, assertions, real
collaborators, and isolation boundaries intact.

## Separate journey phases by their evidence

Evaluate slow integration/end-to-end phases (setup, protected transition,
assertions, cleanup) by fault evidence and expensive boundary crossings over
length or count:

- **Precondition seam:** Establish supporting preconditions at the cheapest
  stable contract-preserving seam (e.g., API/fixture over UI navigation for pure
  setup). Retain the full setup path whenever its routing, validation,
  persistence, hydration, or wiring participates in the fault—type correctness
  does not prove semantic equivalence. Keep real collaborators and observables
  needed by the transition.
- **Interaction fidelity:** Exercise keyboard, pointer, drag-and-drop, focus, or
  popup mechanics when the mechanism or its action wiring is contractual; else
  use a stable direct operation and keep mechanism coverage at its owning seam
  (internal callbacks never substitute for event delivery or cross-boundary
  wiring).
- **Completion-path preservation:** Synchronization edits must preserve the
  intended production completion path per
  [Trustworthy test execution](trustworthy-test-execution.md#synchronize-on-evidence)
  (timers, polling, fallbacks, wake signals, lifecycle barriers)—reaching the
  same end state via another path drops protection.

## Repeat only the phases a matrix dimension can change

Theme, viewport, locale, role, platform, and input mechanism are not
automatically independent: presentation settings can alter composition or
lifecycle, roles alter authorization, and locale/platform alter behavior.
Protect a business transition in one representative composed case and run
presentation-only matrices against immutable or independently recreated state
(retaining the real renderer and required hydration/lifecycle). Repeat
transitions whenever a dimension alters behavior, composition, or integration
(e.g., mobile layout changing selection or submission) and retain distinct
interaction faults; sharing a live test's output across matrix cases creates an
ordering defect.

## Preserve isolation while sharing cost

Reusing or batching external processes, DBs, filesystems, containers, or
fixtures is safe only when each test keeps private mutable inputs, outputs, and
cleanup—shared mutable state trades setup time for order dependence and
flakiness. Keep real processes, transports, DBs, and filesystems when part of
the contract; mocking an integration subject discards evidence.

## Overlap independent waits with intra-suite concurrency

Many runners run cases within a file sequentially by default. For multi-case
suites doing async work, real I/O, external process/service calls, or real-time
waits, consider bounded intra-suite concurrency—and concurrent independent
setup/teardown while preserving cross-phase order (e.g., stopping consumers
before removing shared networks, volumes, or temp roots).

- **Narrow serialization:** Serialize only the subset or phase that genuinely
  needs ordering (non-partitionable shared resource, or post-batch verification
  owned by one composed test or shared fixture lifecycle); never introduce
  ordering dependencies between standalone selectable cases.
- **Stay sequential when unsafe or unhelpful:** Pure in-memory sync unit checks,
  cases lacking
  [private mutable state](trustworthy-test-execution.md#own-execution-inputs),
  headroom-limited CPU/browser/memory workloads, or suites whose runner
  hook/fixture model or project conventions conflict with intra-suite
  concurrency. Account for cross-file parallelism when bounding concurrency, and
  verify stability and wall-clock impact on the target environment.

## Prove the reduction

Compare identical metrics and aggregates pre/post, reporting test-body work,
worker time, wall clock, and other resources separately when divergent while
confirming preserved protection. Eliminated actions/waits prove only removed
work and green runs prove only exercised protection—neither proves runtime
savings or magnitude without comparable measurement (label unmeasured gains as
expected reductions).

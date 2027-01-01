# Trustworthy test execution

## Scope

This document defines framework-independent invariants for judging whether an
automated-test result is complete, honest, and comparable across test design,
harnesses, runners, and CI.

## When to update

Update when a recurring omission, false pass, dishonest skip, intermittent
outcome, runner change, fixture leak, clock interaction, platform difference, or
timeout exposes a missing condition for trusting test execution.

## Trust the result only when three invariants hold

An automated-test result is trustworthy only when all three hold:

1. **Completeness:** every intended test and supporting static gate ran.
2. **Outcome integrity:** pass, fail, and skip match their declared states;
   retries, selectors, and probes never hide failures.
3. **Controlled execution:** result-affecting inputs are owned or recorded well
   enough to compare runs.

Without all three, a green command proves only clean command exit, not protected
behavior.

## Prove intended validation ran

- **Convention discovery, fail-closed empties:** Discover tests by stable
  project conventions, not manual per-location lists. Unexpectedly empty targets
  fail closed; intentional empties require an explicit, reviewable exception.
  Verify collection at each boundary for compilers, linters, coverage tools, and
  other static gates—never infer collection from paths alone.
- **Bidirectional identity checks:** On discovery changes, distinguish "not run"
  from "passed" via reported identities or a temporary failing sentinel (removed
  afterward). Compare expected and collected identities bidirectionally—equal
  counts hide canceling omissions and accidental inclusions—and verify
  result/skip paths, hooks, cleanup, environment restoration, scheduling,
  concurrency, isolation, and every project-declared entrypoint.

## Keep pass, fail, and skip honest

- **Applicability guards:** Skip only while an optional prerequisite is
  genuinely absent. Separate applicability detection from execution so a broken
  present dependency (start, query, auth, or health-check failure) fails
  explicitly, never skips.
- **Selectors and aggregators:** Broaden conservatively on an incomplete
  comparison base or unknown input. Classifier failures and missing
  applicability evidence fail explicitly—neither selector nor aggregator may
  turn them into an empty selection or passing skip. An intentional empty
  selection may skip only with **both** reliable applicability evidence that no
  mapped validation applies **and** an explicit, reviewable exception (otherwise
  fail closed), reporting a declared non-applicable (`no-work-required`) outcome
  backed by that evidence—never `validation passed`.
- **Retries:** Retries mask disruption without fixing nondeterminism; diagnose
  with retries disabled when supported, or retain every attempt's outcome so an
  aggregate pass cannot hide repeated failures.

## Synchronize on evidence

Fixed sleeps treat elapsed time as proof—slow when early, flaky under load.
Synchronize on evidence that implies the awaited fact and subsequent assertion:

| Awaited fact             | Reliable evidence                                                                                                                         |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Positive event/state     | Await or poll a condition implying the assertion (waiting for 1 call before asserting 3 races intermediate state), with diagnostic bound. |
| Absence of an event      | Await an ordering guarantee, acknowledgement, queue drain, or lifecycle barrier proving a faulty event would already have occurred.       |
| Time-driven behavior     | Advance a controlled clock and flush async work between steps.                                                                            |
| Coarse timestamp/version | Establish a deterministic older precondition, reread the baseline, then act.                                                              |
| Contractual delay        | Observe the trigger, then measure from it with explicit interval rationale and diagnostic bound.                                          |

- **Phase-owned barriers:** One phase never proves a later or unrelated phase—an
  HTTP response, URL change, rendered/accessible state, local state update, or
  process start does not establish hydration, persistence, background work, or
  service readiness. Await an owner acknowledgement (persistence result, owner
  read, declared readiness interface), treat exit before readiness as failure,
  and never bridge phases with sleeps or unrelated requests.
- **Completion-path preservation:** Before replacing a fixed wait or eventual
  poll, identify the production completion path actually reached (primary event,
  timeout, poll, watchdog, or fallback can reach the same end state). Forcing
  another path keeps assertions green while dropping the original path's
  protection; distinct completion paths need separate
  [coverage dispositions](test-coverage-obligations.md#find-marginal-protection).
  Synchronize retained paths on path-specific evidence (e.g., advance a
  controlled clock across 399 ms / 400 ms to protect a 400 ms removal fallback
  without `animationend`, rather than dispatching `animationend`), using a
  temporary path-specific mutation when the branch is ambiguous.

### Choose time control for the protected contract

Distinguish **contractual timer thresholds/durations**, **operation timeout
completion paths**, and **diagnostic execution deadlines**.

- **Controlled clocks vs. monotonic time:** Use controlled clocks for logical
  thresholds only when they safely drive the production timer—establish
  dependent real I/O phases before advancing. Real sockets, streams, processes,
  and polling may still use real time; mixed clocks work only without barrier or
  settlement interference. Real elapsed-time or performance claims require real
  monotonic measurement from the observed trigger.
- **Real-I/O timeout paths:** When controlled time cannot safely drive a
  real-I/O timeout, pass a shorter nonzero duration at the timeout-policy owner
  seam (expose a missing seam at its owner; never add test-only caller
  switches). Keep the production default unchanged, run the real operation and
  timeout handler, and protect default selection/duration separately when
  needed. Tune via bounded focused and aggregate runs under realistic load and
  concurrency with margin for I/O, propagation, settlement, and cleanup (no
  universal constant), applying
  [comparable cost measurement](test-execution-cost.md#require-comparable-evidence)
  before claiming suite-wide wall-clock speedup.
- **Timeout-path proof:** Assert path-specific outcome, required attempt count,
  and absence of forbidden retries or side effects (temporary mutation if
  ambiguous), confirming true completion and resource settlement before cleanup
  or asserting no later effect (e.g., a silent loopback server proving request
  receipt before timeout exercises response timeout, unlike an immediate
  synthetic error or pre-receipt timeout).

## Own execution inputs

- **Private state and lifecycle ownership:** Isolate mutable state per test;
  never read or mutate ambient host/developer state (settings, credentials, home
  directory, running services, repo inventory, global process managers) unless
  it is the subject. Register cleanup at the creating lifecycle boundary, which
  owns both active actors and baseline restoration.
- **Shared fixtures and workers:** Shared fixtures require immutability plus a
  per-test mutable copy or proven-boundary reset; order dependence, leaked
  records, cached module state, and cross-test visible cleanup are isolation
  defects. Run-level state is not worker-local—derive worker-local paths/IDs
  inside each worker before imports cache shared config.
- **External fan-out:** Every real process, shell, browser, DB, filesystem,
  transport, or remote call is an execution input, including full fan-out
  (command lookup, interpreter startup, double-spawned subprocesses, env/repo
  setup, cleanup). External-seam doubles must not spawn unowned interpreters,
  services, or remote calls unless contractual.
- **Settlement before cleanup:** Stop, cancel, or await every owned writer,
  watcher, socket, request, timer, and child process before deleting or reusing
  state; cancellation completes only when the actor cannot later commit into the
  old or reused namespace. After actors settle, use bounded platform-supported
  retry only for documented transient cleanup failures; retry does not repair an
  active-writer race.
- **Cleanup paths and clocks:** Exercise cleanup on setup failure, assertion
  failure, timeout, and success whenever owned state can remain. Preserve the
  primary failure with cleanup failure as secondary diagnostic evidence, confirm
  absence or declared baseline before reuse, and always restore real clocks.
- **Platform fidelity:** Supported platforms are separate environments (path
  spelling, shells, permissions, process trees, timestamp resolution, case
  sensitivity). Verify host utility, interpreter, filesystem, or process claims
  through the production path with the real component and supported interpreter
  version on that platform—fakes, injected platform values, alternate shells,
  and modeled errors verify application decisions only; report unavailable
  platforms as unverified. For filesystem namespace races, use forced
  interleaving from
  [Pathnames and filesystem resource identity](../filesystems/pathnames-and-resource-identity.md).

## Treat timeout retries as overlapping executions

- **Timeout and `finally` are not settlement:** A runner timeout, abort, or
  wrapper rejection settling independently of the body proves only that the
  runner stopped waiting, not actor settlement. A test-body `finally` block is
  likewise not a runner completion barrier: hooks or control return can start
  while the body still runs toward `finally`.
- **Concurrent-attempt hazard:** Request cancellation when supported and await
  quiescence—evidence that every attempt-owned actor cannot later read or mutate
  prior state—before hooks restore state, later cases reuse state, or retries
  start. Whenever another attempt can start earlier, model attempts as
  concurrent across all shared surfaces (singletons, env, fixtures, namespaces,
  ports, files, DBs, processes, remote effects): a prior attempt can publish
  late results, run late cleanup, or overwrite/delete replacement state, so
  attempt-private state is isolated only while unreachable by prior attempts.
- **Retry and isolation gates:**
  - Disable same-case retry when pre-retry settlement is unprovable (timed-out
    work still threatens hooks and later cases).
  - If the runner cannot hold same-worker execution until quiescence, replace
    the attempt only after terminating and confirming an isolation boundary
    containing every relevant actor and effect—worker/process exit never
    settles detached descendants, server-side/remote work, or external durable
    effects.
  - When a retry can repeat state-changing effects surviving timeout or
    disconnect, apply
    [Overlapping mutation admission](../software-design/overlapping-mutation-admission.md)
    at the effect owner (idempotency, conditional mutation, ownership, or
    stale-execution contract).
  - Ordinary failures may retry sequentially once true completion settled and
    cleanup restored the declared baseline.

## Establish intermittent evidence

- **Bound and amplify:** Bind observations to exact revision, command, failure
  signature, platform, concurrency, retry policy, and environment. Prefer
  bounded mechanism-amplifying perturbation over unfocused repetition, restoring
  all perturbed clocks, resource settings, env, processes, and fixtures on exit.
- **Match proof to risk:** A focused green run proves one pass under observed
  conditions, not which completion path ran. Force/observe ordering for
  multi-phase transitions; control writer/process lifecycles around cleanup
  races; run focused target (retries disabled when supported) plus owning
  aggregate under normal concurrency for process/shell-heavy changes; exercise
  supported platforms or disclose gaps.
- **Cold-start and comparison boundaries:** Cold-start claims must name and
  recreate the fresh owner (browser context, client load, server process, data
  root, persisted cache, module state); warm repetition supports only after
  understanding the mechanism. Non-reproducing protocols narrow hypotheses
  without proving cause; compare pre/post under matched conditions and disclose
  unavailable pre-change samples.

## Budget diagnostic deadline hierarchies

- **Override gate:** Diagnostic timeouts bound waits/execution without proving
  readiness or elapsed-time behavior. Raise locally only when valuable behavior
  is protected, the real seam is minimal, no defect or avoidable setup explains
  the delay, and measured runtimes are bounded above the limit.
- **Phase mapping and worst-case path:** Map every effective timeout (defaults +
  overrides) to its governed lifecycle phases (test-body bounds can exclude
  hooks/teardown; worker/suite/fixture/run impose outer bounds). Compute each
  outer bound's longest reachable wall-clock path across governed phases: sum
  sequential bounds, use critical path only for concurrent work that truly
  overlaps under dependencies, scheduling, and resource limits, and take the max
  of mutually exclusive branches—including startup, setup, reachable retries and
  delays, propagation, cancellation, settlement, and cleanup sharing that
  budget.
- **Inner-vs-outer traps:** Numeric `inner < outer` is necessary, not
  sufficient: sequential inner bounds accumulate, outer bounds must cover inner
  failure, propagation, cancellation, and settlement before cleanup, timer
  delivery can slip, and expired timeouts or signals do not prove settlement.
- **Synchronous blocking trap:** Prefer async cancellable APIs for test-owned
  operations that can block on external resources, awaiting completion or
  confirmed cancellation before cleanup (short deterministic sync work needs no
  conversion). Same-thread runner deadlines cannot preempt long synchronous
  blocking until it yields/returns (pass, failure, or delayed-timeout outcomes
  are runner-specific). When synchronous blocking is contractual, keep a
  representative case with an operation-level enforceable bound or isolate it
  behind a worker/process an independent watchdog can terminate before
  confirming settlement.
- **Performance deadlines:** Enforced performance deadlines are separate
  behavior contracts; apply
  [Test execution cost](test-execution-cost.md#require-comparable-evidence).

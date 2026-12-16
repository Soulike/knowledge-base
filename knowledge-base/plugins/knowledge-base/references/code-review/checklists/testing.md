# Testing checklist

Evaluate whether the change provides honest, durable automated protection for
changed observable behavior and whether new or edited tests actually fail when
realistic regressions occur.

## Focus areas

- **Missing automated protection:** Identify new or altered observable
  contracts, edge cases, rejection boundaries, security checks, and
  failure/recovery paths that lack automated coverage and are not already
  enforced by static gates (typecheck, lint, schema validation).
- **Assertion effectiveness and oracle independence:** Catch tautological
  assertions (recomputing expected output with production logic or comparing
  constants to themselves), weak shape-only checks that miss semantic faults,
  negative assertions without a positive control proving the path can succeed,
  and fragile prose or inventory snapshots where behavioral invariants belong.
- **Seam placement and test doubles:** Flag tests coupled to private
  internals, mocks placed above the behavior under test, unvalidated doubles
  that accept arbitrary inputs, or brittle hand-rolled harnesses where the real
  owning seam or standard test utility should run.
- **Failure-path and state-combination coverage:** Check that stateful or
  multi-component logic exercises reachable degraded, partial, stale, or
  contradictory states—not only a uniformly healthy happy path.
- **Post-change ownership shifts and obsolete tests:** When a
  behavior-preserving change shifts implementation or validation to an upstream
  dependency, static or declarative schema gate, or another independently tested
  owner, flag retained green tests that now only re-verify the new owner's
  internals while checking that equivalence holds across supported paths and
  focused seam wiring, configuration, and locally owned behavior stay covered.
- **Test honesty and execution trustworthiness:** Detect skipped or weakened
  tests masking production defects, tests cementing behavior production does
  not own, shared mutable state across tests, leaked temp files/timers/env
  vars, wall-clock or ordering flakiness, and uncollected test files outside
  the runner's configured discovery globs.

## Evidence and verification bar

- For missing-coverage findings, name the concrete observable contract changed
  in the diff, a realistic regression that would slip past existing tests and
  static checks, and the owning seam where a focused test belongs.
- For test-quality findings, demonstrate the specific realistic production
  mutation that the assertion would fail to catch (or the permitted refactor
  that an over-coupled test would falsely break).
- Avoid requesting ceremonial tests for trivial pass-throughs, constants,
  framework internals, or behavior already proven by static checks; when
  flagging retained tests as obsolete after an ownership shift, confirm the new
  owner enforces the replaced contract and identify which seam checks must
  remain.

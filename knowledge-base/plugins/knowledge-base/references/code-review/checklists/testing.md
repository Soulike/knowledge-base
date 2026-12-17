# Testing checklist

Evaluate whether the change provides honest, durable automated protection for
changed observable behavior and whether new or edited tests actually add
independent fault detection at the right seam. Treat substantial redundant,
duplicate, mislayered, and ineffective tests as having the same harm and
severity as missing test coverage—they inflate maintenance and CI cost, add
flakiness, and create false confidence—and never wave them through or downgrade
them out of fear of under-coverage.

## Focus areas

- **Missing automated protection:** Identify new or altered observable
  contracts, edge cases, rejection boundaries, security checks, and
  failure/recovery paths that lack automated coverage and are not already
  enforced by static gates (typecheck, lint, schema validation), grading
  significant gaps as blocking `Medium`.
- **Redundant, duplicate, mislayered, or ineffective tests:** Treat substantial
  added or edited test blocks that provide no independent protection—repeating
  coverage already enforced by an existing owning-layer test, static gate, or
  downstream owner beyond focused seam checks for locally owned wiring,
  transforms, or error mapping; repeating a costly journey or matrix loop
  across dimensions that production and wiring code show cannot change the
  exercised branch or observable outcome; running at a high-cost broad or
  end-to-end layer when a narrower owning seam can detect the complete
  realistic fault without cross-boundary integration risk; or failing to catch
  a realistic regression—as blocking `Medium` on par with significant missing
  coverage. Keep isolated redundant assertions inside an otherwise valid test
  protecting a distinct fault at non-blocking `Low`, and limit blocking
  findings to tests introduced or modified within the change's authorized scope
  rather than untouched pre-existing debt.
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
- **Test honesty and execution trustworthiness:** Detect test tampering or
  reward hacking—skipped, weakened, or rewritten tests masking production
  defects or hardcoding visible test inputs (blocking `High`)—alongside tests
  cementing behavior production does not own, shared mutable state across
  tests, leaked temp files/timers/env vars, wall-clock or ordering flakiness,
  and uncollected test files outside the runner's configured discovery globs.

## Evidence and verification bar

- For missing-coverage findings, name the concrete observable contract changed
  in the diff, a realistic regression that would slip past existing tests and
  static checks, and the owning seam where a focused test belongs.
- Before accepting or approving substantial added or downshifted test blocks—
  and before flagging them as redundant or mislayered—inspect the target
  production branch and search existing owning-layer and downstream-owner test
  suites (plus static gates) rather than judging the test diff in isolation.
  For blocking redundancy or mislayering findings, cite the inspected
  production path and existing coverage (or narrower owning seam or
  non-divergent matrix dimension), confirm no locally owned seam check is lost,
  and direct dropping the test only when existing protection already covers the
  fault—otherwise direct relocating it to the owning seam.
- For test-quality findings, demonstrate the specific realistic production
  mutation that the assertion would fail to catch (or the permitted refactor
  that an over-coupled test would falsely break).
- Avoid requesting ceremonial tests for trivial pass-throughs, constants,
  framework internals, or behavior already proven by static checks; when
  flagging retained tests as obsolete after an ownership shift, confirm the new
  owner enforces the replaced contract and identify which seam checks must
  remain.

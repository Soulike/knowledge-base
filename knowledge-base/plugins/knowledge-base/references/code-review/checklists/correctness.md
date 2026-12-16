# Correctness checklist

Evaluate whether the proposed implementation achieves the understood behavior
correctly across the complete affected responsibility without introducing
functional regressions, unhandled edge cases, or runtime and matching defects.
(Macro design, module boundaries, reuse, and defensive scope are evaluated
earlier in Pass 2 via [Macro design review](../macro-design-review.md).)

## Focus areas

- **Functional behavior and invariants:** Verify control flow, branching,
  early returns, state transitions, error propagation, mutation visibility, and
  caller/callee assumptions across the full affected responsibility, not only
  changed lines.
- **Boundary conditions and edge cases:** Check empty, missing, zero,
  negative, overflow, duplicate, out-of-order, non-ASCII/Unicode, and
  malformed-input paths, plus runtime behavior where static types stop (parsed
  JSON, environment variables, CLI input, file contents).
- **Language, runtime, and filesystem semantics:** Check JavaScript/TypeScript
  runtime gaps (coercion, `undefined` vs. absent keys, async rejection
  handling, error causes), Node.js runtime nuances, and pathname, encoding,
  symlink, and cross-platform filesystem semantics when touched.
- **Structured failure classification:** Flag code that classifies, branches
  on, translates, or attributes failures by matching or parsing human-readable
  error message strings (`err.message`, `err.Error()`, formatted prose) instead
  of propagating structured error types, codes, enums, or `cause` chains from
  the owning producer. Treat matching internal or propagatable error messages
  as a blocking defect (`Medium`/`High`); for genuinely unstructured external
  dependencies, verify that structured alternatives were exhausted, explicit
  user authorization was obtained, and the fallback is quarantined in the
  narrowest external adapter seam with boundary tests.
- **Regular expressions and ad-hoc string matching:** Treat every newly
  introduced regular expression or ad-hoc substring or split match as a
  high-signal scrutiny trigger. Check whether simpler exact or structural
  primitives should replace it, and verify anchoring, escaping, Unicode,
  catastrophic backtracking, and edge-case behavior; escalate to a blocking
  defect when brittle text scraping or a concrete matching defect is confirmed
  rather than flagging bounded, justified lexical checks.

## Evidence and verification bar

- Ground every functional defect in a concrete execution trace from a
  reachable caller or input to the broken invariant, incorrect output, or
  behavioral regression relative to the comparison baseline.
- Confirm whether callers, sibling code paths, or comparison-base contracts
  already enforce a precondition before flagging a missing check.

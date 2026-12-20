# Correctness checklist

Evaluate whether the proposed implementation achieves the understood behavior
correctly across the complete affected responsibility without introducing
functional regressions, unhandled edge cases, or runtime and matching defects.
(Macro design, module boundaries, reuse, and defensive scope are evaluated
earlier in Pass 2 via [Macro design review](../macro-design-review.md).)

## What to inspect

- **Full affected responsibility and upstream preconditions:** Trace control
  flow, state transitions, mutation visibility, and error propagation across
  the complete affected responsibility beyond the changed lines, inspecting
  direct callers, sibling code paths, and comparison-base contracts to see
  which preconditions are enforced upstream versus owned locally.
- **Untyped runtime and platform boundaries:** Inspect paths consuming parsed
  JSON, environment variables, CLI input, file contents, or external payloads
  where static types stop, alongside touched JavaScript/TypeScript and Node.js
  runtime boundaries and pathname, encoding, symlink, and cross-platform
  filesystem semantics.
- **Failure classification and string-matching seams:** Inspect error-handling
  branches for producer-owned structured error types, codes, enums, or `cause`
  chains—verifying for genuinely unstructured external dependencies that
  structured alternatives were exhausted, explicit user authorization was
  obtained, and the fallback is quarantined in the narrowest external adapter
  seam with boundary tests—and scrutinize every newly introduced or modified
  regular expression or ad-hoc substring/split match against exact or
  structural primitives.

## Defect signals

- **Functional, state, and regression faults:** Inverted predicates, off-by-one
  bounds, shadowed or unreachable branches, unintended mutation aliasing, stale
  derived state, broken invariants on early-return or error paths, or
  behavioral regressions for existing callers relative to the comparison
  baseline.
- **Boundary and runtime-semantics faults:** Unhandled empty, missing, zero,
  negative, overflow, duplicate, out-of-order, non-ASCII/Unicode, or malformed
  inputs at runtime boundaries; falsy coercion conflating `0`, `""`, or `false`
  with absence; `undefined` property values conflated with absent keys;
  unhandled or swallowed async rejections; lost `Error` `cause` chains; and
  cross-platform pathname, encoding, or symlink bugs.
- **Message-string failure classification:** Classifying, branching on,
  translating, or attributing failures by matching human-readable error strings
  (`err.message`, `err.Error()`, formatted prose) instead of structured error
  types, codes, enums, or `cause` chains, or letting an external message
  fallback escape a narrow, authorized, tested adapter seam.
- **Brittle regular expressions and ad-hoc text scraping:** Regular expressions
  or substring/split matching replacing exact comparisons or structured
  parsers, missing anchors or metacharacter escaping, broken Unicode or
  multiline semantics, or concrete mismatch and catastrophic-backtracking bugs.

## Severity calibration

- **`High` (blocking):** Verified reachable defects causing deterministic
  crashes or fatal unhandled exceptions on supported paths, silent data loss or
  state corruption, broken core workflows, or message-string failure
  classification that corrupts state or masks critical failures.
- **`Medium` (blocking):** Verified reachable functional, control-flow,
  state-invariant, boundary/edge-case, regression, or language/runtime/
  filesystem-semantics defects (including on non-default paths); matching
  internal or propagatable error-message strings or an unquarantined/
  unauthorized external error-message fallback; and brittle regex or ad-hoc
  string scraping with a confirmed matching defect or structured-parser gap.
- **`Low` (optional):** Optional clarity or simplification improvements to
  already-correct logic or bounded, justified lexical checks where no reachable
  defect, regression, or brittle-matching flaw exists.

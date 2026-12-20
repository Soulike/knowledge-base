# Correctness checklist

Evaluate functional correctness across the complete affected responsibility
without regressions, edge-case gaps, or runtime and matching defects. (Macro
design, boundaries, reuse, and defensive scope belong to Pass 2's
[Macro design review](../macro-design-review.md).)

## What to inspect

- **Full affected responsibility:** Trace control flow, state transitions,
  mutation visibility, and error propagation across callers, sibling paths, and
  comparison-base contracts to separate upstream-enforced from locally owned
  preconditions.
- **Untyped, failure, and lexical seams:** Inspect untyped runtime boundaries
  (JSON, env, CLI, files, JS/TS, Node.js, cross-platform filesystems),
  error-handling branches (for genuinely unstructured external dependencies,
  confirm structured alternatives were exhausted, explicit user authorization
  was obtained, and fallback stays in the narrowest tested adapter), and every
  added or edited regex or substring/split match.

## Defect signals

- **Functional, state, and regression faults:** Inverted predicates, off-by-one
  bounds, shadowed/unreachable branches, unintended aliasing, stale derived
  state, broken early-return or error invariants, or baseline regressions.
- **Boundary and runtime semantics:** Unhandled empty, missing, zero, negative,
  overflow, duplicate, out-of-order, Unicode, or malformed inputs; falsy
  coercion conflating `0`/`""`/`false` with absence; `undefined` conflated with
  absent keys; swallowed async rejections; lost `Error` `cause`; or pathname,
  encoding, and symlink bugs.
- **Message-string failure classification:** Classifying, branching on, or
  translating failures by matching human-readable strings (`err.message`,
  `err.Error()`, prose) instead of structured types, codes, enums, or `cause`
  chains, or letting an external fallback escape a narrow, authorized, tested
  adapter seam.
- **Brittle regex and ad-hoc scraping:** Regex or substring/split matching
  replacing exact or structural primitives, missing anchors/escaping, broken
  Unicode/multiline handling, mismatches, or catastrophic backtracking.

## Severity calibration

- **`High` (blocking):** Verified reachable deterministic crashes or unhandled
  fatal exceptions on supported paths, silent data loss or state corruption,
  broken core workflows, or message-string classification corrupting state or
  masking critical failures.
- **`Medium` (blocking):** Verified reachable functional, state, boundary,
  regression, or runtime/filesystem defects (including non-default paths);
  internal/propagatable error-message matching or unquarantined/unauthorized
  external fallbacks; or brittle regex/scraping with a confirmed mismatch or
  structured-parser gap.
- **`Low` (optional):** Optional clarity or simplification on already-correct
  logic or bounded, justified lexical checks.

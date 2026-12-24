# Correctness checklist

Evaluate functional correctness and directness across the complete affected
responsibility without regressions, edge-case gaps, semantic exploration
residue, roundabout local logic, or runtime and matching defects. (Whole-change
architecture, module boundaries, cross-module reuse, and defensive scope belong
to Pass 2's
[Macro design review](../macro-design-review.md).)

## What to inspect

- **Full affected responsibility:** Trace control flow, state transitions,
  mutation visibility, and error propagation across callers, sibling paths, and
  comparison-base contracts to separate upstream-enforced from locally owned
  preconditions.
- **Directness and semantic residue:** Inspect whether newly wired branches,
  toggles, helpers, and local control flow serve a live requirement directly or
  carry trial-and-error residue, live-old-path workarounds, or unnecessary local
  indirection; prefer deterministic static or compiler diagnostics over manual
  scanning for unused symbols, and verify reachable contracts (including
  dynamic/text references) and test-coverage blind spots before concluding logic
  can be removed or simplified.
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
- **Semantic exploration residue, live-old-path workarounds, and local
  roundabout logic:** Trial-and-error leftovers still wired into call paths or
  configuration without serving a current requirement (abandoned diagnostic
  branches, fallback toggles, temporary scaffolding, or side edits retained once
  tests passed); live-old-path workarounds (keeping broken or obsolete logic as
  a live fallback, swallowing its errors in `try/catch`, post-hoc output
  patching, or rerouting upstream while leaving dead branches behind);
  unrequested local compatibility shims or pass-through re-exports avoiding
  in-scope caller updates; superfluous intermediate transforms, single-use
  pass-through helpers, duplicated local branching, or multi-step local
  workarounds where a direct language/runtime primitive or cleaner local
  representation satisfies the same contract with fewer concepts or states.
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
  external fallbacks; brittle regex/scraping with a confirmed mismatch or
  structured-parser gap; or verifiable semantic exploration residue,
  live-old-path workarounds or unrequested local shims, net-negative local
  indirection, materially roundabout local implementations (with a concrete
  removal anchor or contract-equivalent simpler local replacement and verified
  contract/test blind spots), or repeating patterns of minor local bloat
  aggregated across the diff.
- **`Low` (optional):** Strictly reserved for conceptually equivalent stylistic
  alternatives, a single isolated minor expression polish on already-direct
  correct logic, or bounded, justified lexical checks.

# Correctness and design checklist

Evaluate whether the proposed implementation achieves the understood behavior
correctly across the complete affected responsibility and fits the repository's
module architecture cleanly without introducing regressions or avoidable
complexity.

## Focus areas

- **Functional behavior and invariants:** Verify control flow, branching,
  early returns, state transitions, error propagation, mutation visibility, and
  caller/callee assumptions across the full affected responsibility, not only
  changed lines.
- **Boundary conditions and edge cases:** Check empty, missing, zero,
  negative, overflow, duplicate, out-of-order, non-ASCII/Unicode, and
  malformed-input paths, plus runtime behavior where static types stop (parsed
  JSON, environment variables, CLI input, file contents).
- **Module responsibility and evolvability:** Spot mixed responsibilities,
  leaky abstractions, shallow wrappers, duplicated ownership of one rule,
  inverted dependencies, dead branches, and speculative generality. Check
  alignment with repository ADRs and existing design patterns.
- **Language, runtime, and filesystem semantics:** Check JavaScript/TypeScript
  runtime gaps (coercion, `undefined` vs. absent keys, async rejection
  handling, error causes), Node.js runtime nuances, and pathname, encoding,
  symlink, and cross-platform filesystem semantics when touched.
- **Build-vs.-adopt judgment:** Flag hand-rolled reimplementations of
  non-trivial technical machinery (parsers, validators, protocol clients,
  schedulers) where an established dependency or platform primitive already
  fits project constraints, and conversely flag unnecessary dependencies for
  trivial logic.

## Evidence and verification bar

- Ground every functional defect in a concrete execution trace from a
  reachable caller or input to the broken invariant, incorrect output, or
  behavioral regression relative to the comparison baseline.
- Ground every design finding in a concrete maintenance, correctness, or
  evolvability cost (such as duplicated state ownership or a broken module
  boundary) rather than taste or stylistic preference.
- Confirm whether callers, sibling code paths, or comparison-base contracts
  already enforce a precondition before flagging a missing check.

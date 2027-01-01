# Regular expressions and ad-hoc string matching

## Scope

This document defines the boundary between structured data or established
parsers and bounded lexical matching for code-consumed text, including default
invariants, narrow authorized exits, recurring parsing and security traps, and
safeguards for legitimate regular-expression use.

## When to update

Update this document when parsing defects, custom string-codec failures,
regular-expression maintenance or ReDoS findings, or standard-library
text-processing capabilities change the boundary between structured handling,
established parsers, and bounded lexical matching.

## Default to structured data and established parsers for code-consumed text

Regular expressions, substring/split scraping, hand-rolled format parsers, and
custom string codecs embed statically unchecked grammars inside opaque
`string` values. Compilers, type checkers, and linters cannot catch breakage
from fenced code blocks containing heading markers, shifted whitespace/quoting,
renamed fields, localization, or delimiter/sentinel collisions; empirical
evidence shows regex bugs are harder to validate and costlier to fix than
ordinary defects, often breaking silently as surrounding code evolves.

- **Fail-closed masking trap:** A fail-closed fallback behind brittle parsing
  caps immediate blast radius while hiding breakage—routing valid inputs
  silently into the fallback while static checks and happy-path tests stay
  green.
- **Default invariant:** Whenever code programmatically consumes structured or
  multi-field data—across production, scripts, CI handoffs, persisted state, or
  tests—use structured representations (typed records, JSON, strict YAML
  frontmatter, separate fields) and standard-library, platform, or
  already-declared parsers, regardless of downstream use, internal/trusted
  inputs, test/CI-only scope, or fail-closed fallbacks.
- **Narrow exits and hard gates** (ad-hoc scraping, hand-rolled parsing, or
  custom internal string codecs require one of two exits):
  1. _Verified uncontrollable external constraint:_ an external source outside
     repo control is verified (docs, APIs, flags, schemas, established parsers)
     to expose no structured format or parser; require explicit decision-owner
     authorization after reporting checked alternatives and fragility risks
     unless an authoritative repo contract or ADR already records the
     constraint.
  2. _Explicit decision-owner authorization:_ a structured option exists, yet
     the decision owner explicitly selects ad-hoc handling after reviewing
     alternatives and fragility cost.
- **Containment invariant (both exits):** Record non-obvious rationale absent
  from an existing contract/ADR in a maintained artifact, quarantine the
  scraping or codec inside the single narrowest adapter seam, decode
  immediately into validated structured values so no downstream caller or test
  reads raw text, and cover valid, malformed, and boundary cases with adapter
  tests.

## Prefer structured data and established parsers over four traps

1. **Prose scraping and custom internal codecs:** Matching rendered summaries,
   logs, or stringified objects (including tests regex-matching rendered prose)
   or packing fields, discriminated states, or lists into delimiter-joined,
   sentinel-mixed, or hybrid-escaped internal strings couples consumers to
   unchecked formatting. Emit structured data alongside human output.
   _First-programmatic-consumer trap:_ when an internally owned human-readable
   artifact gains its first code consumer, upgrade new writes to a structured
   format (strict frontmatter + Markdown, or a JSON metadata sidecar) unless an
   authoritative external consumer locks the prose layout, handling pre-upgrade
   snapshots with a clean one-time fallback or a quarantined legacy-migration
   read shim only when lossless legacy reads are genuinely required.
   Error-message prose is not a programmatic failure signal; apply the
   structured classification and external-boundary authorization rules in
   [Failure signals and handling in code](failure-signals-and-handling.md#classify-failures-through-structured-signals-not-message-strings).
2. **Hand-rolled parsers for structured or non-regular formats:** Regexes
   cannot parse nested, recursive, or context-sensitive grammars (HTML, XML,
   JSON, YAML, SQL, Markdown, balanced delimiters) and break on spec edge cases
   (URLs, paths, emails, CSV, dates, SemVer, network addresses, CLI arguments).
   Never bypass an available stdlib, platform, or declared parser because
   malformed input fails closed; when none fits, compare an established library
   against custom implementation for the decision owner.
3. **Regex replacing exact or structural primitives:** Exact equality,
   prefix/suffix checks, set/map membership, typed enums, and splitting a fixed
   single-delimiter external token (e.g., `owner/repo`, not an invented
   internal multi-field delimiter codec) avoid metacharacter, escaping,
   anchoring, and Unicode defects.
4. **ReDoS and trust-boundary bypasses:** Backtracking engines degrade to
   polynomial or exponential worst-case time
   ([CWE-1333](https://cwe.mitre.org/data/definitions/1333.html) / ReDoS) on
   nested, overlapping, or ambiguous quantifiers over untrusted input. Regex
   allowlists and sanitizers for untrusted HTML, URLs, paths, or commands are
   bypassable; use dedicated parsers, serializers, canonicalizers, or
   parameterized APIs at trust boundaries.

## Keep legitimate uses bounded and explicit

Regexes fit genuinely lexical, bounded tasks when no structured format or
standard parser applies: validating a fixed-shape atomic token after structured
extraction (e.g., 40-hex commit SHA), explicit tokenizer rules, or narrow
search/replace on unstructured text. Enforce four local safeguards:

- **Operation-scoped anchors:** Whole-input validation uses a full-match API or
  full-string anchors (noting multiline mode and engines where `^`/`$` match
  internal line breaks while `\A`/`\z` anchor the full string) so an invalid
  value containing a matching substring cannot pass. Search, replacement, and
  tokenization omit full-string anchors and match explicit operation boundaries
  (word/delimiter or sticky/cursor anchors).
- **Linear-time bounds:** Avoid nested or overlapping quantifiers on untrusted
  input, bound input length where appropriate, or use a linear-time engine.
- **Explicit escaping and Unicode:** Escape literal metacharacters deliberately
  (especially dynamic inputs and double-escaped string literals) and handle
  Unicode, combining marks, and case folding explicitly—never assume ASCII.
- **Legibility and boundary tests:** Name non-trivial patterns, use named
  capture groups or verbose/commented syntax where supported, and test valid
  inputs, near-miss rejections, empty/malformed values, and boundary lengths.

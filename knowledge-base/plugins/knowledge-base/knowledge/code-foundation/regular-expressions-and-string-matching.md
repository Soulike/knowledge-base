# Regular expressions and ad-hoc string matching

## Scope

This document defines the boundary between structured data or established
parsers and bounded lexical matching when code consumes or exchanges text. It
explains why regular expressions, ad-hoc text scraping, hand-rolled format
parsers, and custom string-encoding protocols create statically unchecked,
high-maintenance failure modes, sets the default requirement and narrow exits
for code-consumed data, and defines safety and readability safeguards for
legitimate lexical uses.

## When to update

Update this document when evidence from parsing defects, ad-hoc string
serialization protocols, regular-expression maintenance, catastrophic
backtracking vulnerabilities, or standard-library and language text-processing
capabilities changes the boundary between structured handling, established
parsers, and bounded lexical matching.

## Default to structured data and established parsers for code-consumed text

Regular expressions, ad-hoc substring or split scraping, hand-rolled format
parsers, and custom string-encoding protocols embed implicit, statically
unchecked grammars inside opaque `string` values. Compilers, type checkers, and
ordinary linters cannot verify that a pattern or ad-hoc codec matches the
producer's actual output or survives ordinary changes—such as a fenced code
block containing a heading marker, shifted whitespace or quoting, renamed
fields, localization, or values containing delimiter or sentinel characters.
Empirical studies confirm that regular expressions are consistently difficult to
read, search, validate, and maintain, and that regex defects take longer and
require larger edits to fix than ordinary bugs—often breaking silently when
surrounding code evolves.

When broken parsing sits behind a fail-closed fallback or conservative default,
that safety net limits immediate blast radius without curing the defect; it
actively conceals breakage by routing valid inputs silently into the fallback
path while static checks and happy-path tests stay green, turning a fragile
grammar into recurring edge-case patches and brittle prose-scraping tests.

Whenever code programmatically consumes structured or multi-field data—across
production modules, scripts, CI step handoffs, persisted state files, or
automated tests—use structured representations (typed records, JSON, strict YAML
frontmatter, or separate structured fields) and language standard-library,
platform, or already-declared parsers. This default applies regardless of how
downstream code uses the result, whether inputs are internal or trusted, whether
the seam is test- or CI-only, or whether malformed input fails closed.

Accept ad-hoc text scraping, hand-rolled parsing of a structured format, or a
custom internal string-encoding protocol only under two narrow exits:

1. **Verified uncontrollable external constraint:** An external source outside
   the repository's control is verified (across documentation, APIs, flags,
   schemas, and established parsers) to expose no structured representation or
   parser. During authoring, stop, report the checked alternatives and fragility
   risks, and obtain explicit decision-owner authorization before committing to
   scraping unless an authoritative repository contract or ADR already records
   the constraint—the decision owner may know a structured alternative or prefer
   a different boundary contract; or
2. **Explicit decision-owner authorization:** When a structured option exists
   yet a concrete tradeoff warrants ad-hoc handling, the maintainer or decision
   owner explicitly selects that tradeoff after reviewing the structured
   alternatives and fragility cost.

Under either exit, record any non-obvious constraint or rationale absent from an
existing repository contract or ADR briefly in a maintained artifact, quarantine
the scraping or codec inside the single narrowest boundary or adapter seam,
decode immediately into validated structured values so no downstream caller or
test inspects raw text, and pin valid, malformed, and boundary cases with
adapter tests.

## Prefer structured data and established parsers over four traps

Before writing or keeping a regular expression, substring/split match, or custom
string codec, check whether it falls into one of four recurring failure modes:

1. **Scraping prose, formatted text, or custom internal string protocols instead
   of passing structured data:** Matching log lines, rendered summaries,
   stringified objects, or human-readable messages—including automated tests
   slicing or regex-matching rendered prose back into fields—couples consumers
   to incidental formatting instead of a checked contract. The same unchecked
   coupling arises when internally owned producers pack multiple fields,
   discriminated states, or lists into custom delimiter-joined, sentinel-mixed,
   or hybrid-escaped strings across steps, modules, or files instead of passing
   typed records, JSON, or separate structured fields. Update producers and
   intermediate interfaces to emit structured data alongside any human-readable
   rendering. When an existing internally owned artifact previously read only as
   human-readable prose gains its first programmatic consumer, do not treat its
   prior prose layout as an immutable external compatibility constraint forcing
   regex scraping: unless an authoritative external consumer requires that prose
   format, upgrade new writes to a structured representation (such as strict
   frontmatter plus Markdown body, or a dedicated JSON metadata artifact
   alongside readable summaries), handling pre-upgrade snapshots via a clean
   one-time fallback or—only when lossless reading of legacy data is genuinely
   required—a quarantined legacy-migration read shim. Error-message prose is
   not a programmatic failure signal; use the structured classification and
   external-boundary authorization rules in
   [Failure signals and handling in code](failure-signals-and-handling.md#classify-failures-through-structured-signals-not-message-strings).
2. **Hand-rolling parsers or validators for structured or non-regular
   formats:** Regular expressions cannot parse nested, recursive, or
   context-sensitive grammars (such as HTML, XML, JSON, YAML, SQL, Markdown, or
   balanced delimiters) and routinely mishandle specification edge cases in
   URLs, filesystem paths, email addresses, CSV, dates, semantic versions,
   network addresses, or CLI arguments. Prefer language standard-library,
   platform, or already-declared repository parsers first—never bypassing an
   available parser with a partial regex grammar because malformed input falls
   back safely; when no available parser fits, evaluate an established library
   and compare it with a custom implementation before presenting options and
   tradeoffs to the decision owner.
3. **Using a regular expression where simpler exact or structural primitives
   suffice:** Exact equality, prefix or suffix checks, membership lookups in a
   set or map, typed enums, and splitting an established, fixed single-delimiter
   external token (such as a repository `owner/repo` slug, rather than inventing
   a custom internal multi-field delimiter protocol) are easier to read, refactor,
   and test than a regular expression, and avoid accidental metacharacter,
   escaping, anchoring, and Unicode defects.
4. **Exposing untrusted input or security boundaries to regex hazards:**
   Backtracking regular-expression engines can degrade to polynomial or
   exponential worst-case time on crafted inputs (Regular Expression Denial of
   Service, ReDoS / CWE-1333) when patterns combine nested, overlapping, or
   ambiguous quantifiers. Similarly, enforcing security allowlists or
   sanitizing untrusted HTML, URLs, paths, or commands with regular expressions
   creates bypassable filters; rely on dedicated parsers, serializers,
   canonicalizers, or parameterized APIs at trust boundaries.

## Keep legitimate uses bounded and explicit

Regular expressions remain appropriate when no structured representation or
standard parser applies and the task is genuinely lexical and bounded—for
example, validating an atomic, fixed-shape token or identifier format (such as a
40-character hexadecimal commit SHA after structured extraction, rather than an
evolving or context-sensitive grammar), defining explicit lexical rules in a
tokenizer, or performing narrow text search or replacement over genuinely
unstructured text.

When a regular expression is justified, enforce four safeguards locally:

- **Scope boundary matching to the operation:** For whole-input validation,
  match the entire value using a full-match API or full-string start and end
  anchors appropriate to the engine (watching multiline mode and languages
  where `^` and `$` match internal line boundaries rather than full-string
  anchors such as `\A` and `\z`) so a matching substring inside invalid input
  does not pass silently. For bounded text search, replacement, or
  tokenization, omit full-string anchors and match explicit boundaries suited
  to the operation (such as word or delimiter boundaries, or sticky/cursor
  anchors at the current lexer position).
- **Guarantee bounded linear behavior:** Avoid nested or overlapping
  quantifiers on untrusted input, cap input length when appropriate, or use a
  linear-time regex engine where available.
- **Make escaping and Unicode explicit:** Escape literal metacharacters
  deliberately (especially dynamic inputs or string-literal patterns requiring
  double escaping) and account for Unicode characters, combining marks, and
  case-folding behavior rather than assuming ASCII.
- **Keep patterns legible and verified:** Give non-trivial patterns a
  descriptive name, named capture groups, or verbose/commented syntax where
  supported, and test valid inputs, near-miss rejections, empty or malformed
  values, and boundary lengths.

## Sources

- [Louis G. Michael IV, James Donohue, James C. Davis, Dongyoon Lee, and Francisco Servant, “Regexes are Hard: Decision-Making, Difficulties, and Risks in Programming Regular Expressions” (ASE 2019)](https://ieeexplore.ieee.org/abstract/document/8952499): empirical survey and interviews showing comprehension, maintenance, and ReDoS awareness gaps.
- [Peipei Wang, Chris Brown, Jamie A. Jennings, and Kathryn T. Stolee, “An Empirical Study on Regular Expression Bugs” (MSR 2020)](https://ieeexplore.ieee.org/document/10148781): analysis of regex defects, surrounding-code evolution breakage, and higher fix cost.
- [MITRE CWE-1333: Inefficient Regular Expression Complexity](https://cwe.mitre.org/data/definitions/1333.html): catastrophic backtracking and ReDoS failure conditions and mitigations.

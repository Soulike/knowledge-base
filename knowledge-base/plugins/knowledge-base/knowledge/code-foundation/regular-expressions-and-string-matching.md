# Regular expressions and ad-hoc string matching

## Scope

This document defines how to evaluate regular expressions and ad-hoc string
matching or splitting in code. It treats them as a high-signal design smell,
distinguishes the failure modes where structured data, simpler primitives, or
established parsers should replace them, and sets safety and readability
boundaries for legitimate lexical uses.

## When to update

Update this document when evidence from parsing defects, regular-expression
maintenance, catastrophic backtracking vulnerabilities, or standard-library and
language text-processing capabilities changes the boundary between structured
handling, established parsers, and bounded lexical matching.

## Treat regular expressions and ad-hoc string matching as a design smell

Writing a regular expression or an ad-hoc substring or split match to classify,
extract, or validate data is a high-signal prompt to pause and reconsider the
design. It is not a blanket ban on regular expressions; it is a verification
gate that requires confirming why a structured representation, a simpler exact
or structural primitive, or an established parser does not fit better.

Regular expressions and ad-hoc string matching encode implicit, unchecked
grammars into terse syntax. Compilers and type checkers cannot verify that the
pattern matches the producer's real output or survives ordinary changes such as
rewording, formatting shifts, escaping rules, or localization. Empirical studies
show that regular expressions are consistently difficult to read, search,
validate, and maintain, and that regex defects take longer and require larger
edits to fix than ordinary bugs—often breaking silently when surrounding code
evolves.

## Prefer structured data and established parsers over four traps

Before keeping a regular expression or ad-hoc string match, check whether it
falls into one of four recurring failure modes:

1. **Scraping prose or formatted internal text instead of passing structured
   data:** Matching log lines, rendered output, stringified objects, or
   human-readable messages couples consumers to incidental text formatting
   instead of a stable contract. Update the producer and intermediate
   interfaces to pass structured fields, typed records, or explicit enums
   rather than recovering structure from text downstream. When the text is an
   error message, apply the stricter structured-classification and
   external-boundary authorization rules in
   [Failure signals and handling in code](failure-signals-and-handling.md#classify-failures-through-structured-signals-not-message-strings).
2. **Hand-rolling parsers or validators for structured or non-regular
   formats:** Regular expressions cannot parse nested, recursive, or
   context-sensitive grammars (such as HTML, XML, JSON, YAML, SQL, Markdown, or
   balanced delimiters) and routinely mishandle specification edge cases in
   URLs, filesystem paths, email addresses, CSV, dates, semantic versions,
   network addresses, or CLI arguments. Prefer language standard-library or
   platform parsers first; when none fits, evaluate an established library and
   compare it with a custom implementation before writing a hand-rolled parser.
   Before introducing a new dependency or committing to custom parsing for a
   standard format, present the options and tradeoffs to the user rather than
   quietly shipping a partial grammar.
3. **Using a regular expression where simpler exact or structural primitives
   suffice:** Exact equality, prefix or suffix checks, membership lookups in a
   set or map, typed enums, and splitting on a single contract-guaranteed
   delimiter are easier to read, refactor, and test than a regular expression,
   and avoid accidental metacharacter, escaping, anchoring, and Unicode
   defects.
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
example, validating a simple fixed-shape, application-defined token or
identifier format (rather than an evolving or context-sensitive external
specification), defining explicit lexical rules in a tokenizer, or performing
narrow text search or replacement over genuinely unstructured text.

When a genuinely unstructured external text source would drive program behavior
and no structured API, flag, or schema exists, verify the upstream capabilities
first, then stop, inform the user of the checked alternatives and fragility
risks, and obtain explicit user authorization before committing to brittle text
scraping—the user may know a structured alternative or prefer a different
boundary contract.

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

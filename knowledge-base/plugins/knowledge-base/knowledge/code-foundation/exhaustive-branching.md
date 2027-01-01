# Exhaustive branching over finite variants

## Scope

This document defines dispatch heuristics for values whose language contract
and static tooling expose a complete, closed set of variants so variant
additions surface at every affected handler.

## When to update

Update this document when a recurring control-flow change exposes a missing
distinction between statically closed variants, open or evolvable domains, and
unchecked runtime values.

## Use multi-way branching for a closed set

A subject is closed only when language, type, module, and versioning contracts
rule out unnamed or future variants for checked code and the compiler or linter
can enumerate the complete set (closed enums, discriminated/tagged unions,
sealed hierarchies, algebraic data types). Representations admitting extra
runtime values or future cases are open.

Prefer the language's multi-way branch over an `if`/`else` chain on the
discriminator to keep the subject and alternatives explicit. Use `if` for
ranges, relational predicates, and independent conditions. When a variant set
can evolve independently of checked code, keep the multi-way branch and follow
the language's future-case convention.

## List every variant explicitly

Name every declared variant in an explicit case; grouped labels are fine when
each handled variant stays named.

Omit `default`, `else`, top-level `_`, or other catch-all arms that silently
absorb newly added variants so every dispatch site reconsiders added cases.
Where a language requires a statically checked unreachable or fail-closed
sentinel, use its standard idiom without accepting the new value.

Validate values from unchecked external sources before treating them as the
closed type. When "unknown" is a valid domain state, model and handle it as an
explicit variant by name.

# Composable ESLint policy rules

## Scope

This document defines how to represent reusable syntax and static-analysis policies in layered ESLint configurations without accidental option replacement, alongside custom-rule implementation and verification guardrails for ESLint and ESLint-compatible JS-plugin linters (such as Oxlint).

## When to update

Update this document when ESLint changes flat-configuration merging, plugin or preset interfaces, selector handling, option-schema or scope-analysis contracts, `RuleTester`, effective-configuration inspection, or suppression behavior, when ESLint-compatible plugin hosts (such as Oxlint) materially change custom-rule compatibility, or when a configuration-composition failure exposes an uncovered case.

## One rule key has one effective configuration

When multiple flat-config objects match a file ([ESLint config files](https://eslint.org/docs/latest/use/configure/configuration-files)), ESLint merges them in order: distinct rule IDs compose independently, while for the same rule ID a later **severity-only** entry keeps inherited options and any later entry with **options** replaces the entire option array. For example, after `semi: ["error", "never"]`, later `"warn"` or `["warn"]` yields `["warn", "never"]`, whereas `["warn", "always"]` yields `["warn", "always"]`.

Because [`no-restricted-syntax`](https://eslint.org/docs/latest/rules/no-restricted-syntax) stores every selector in one rule ID's option array, a later config object adding a selector replaces—never appends to—every inherited selector. This makes `no-restricted-syntax` fragile across base configs, multi-package workspaces, or downstream consumers.

## Keep `no-restricted-syntax` local and final

Reserve `no-restricted-syntax` for one-off restrictions owned at a single final configuration layer reviewed with the complete selector array. Promote a restriction to a dedicated plugin rule when any of these holds:

- multiple configurations or packages must compose it with other restrictions;
- it needs its own semantic name, documentation, options, or diagnostics;
- coverage spans multiple AST node kinds or parser versions;
- false positives and allowed exceptions require focused tests; or
- silent loss would weaken a correctness or security invariant.

## Give each invariant its own plugin rule

Give each independently maintained invariant a distinct rule ID (such as `policy/no-definite-assignment-assertion` covering `PropertyDefinition`, `AccessorProperty`, and `VariableDeclarator` definite nodes, separate from `policy/no-chained-type-assertions` for nested assertion expressions). Distinct rule IDs compose without collision while preserving explicit downstream disable or reconfiguration—preventing accidental replacement, not intentional override.

Avoid a configurable "all restrictions" meta-rule, which recreates the same option-replacement collision under a custom name. Separate rule IDs also give suppressions, diagnostics, docs, tests, and release notes a precise owner.

## Prefer existing rules before owning a plugin

Check host built-ins (ESLint core, native Oxlint plugins), the project's language plugin, and mature ecosystem plugins before writing a custom rule. For one repository or workspace, use a local flat-config plugin (a plain imported JS object, no publishing required; see [ESLint plugins](https://eslint.org/docs/latest/extend/plugins)); publish a package only when multiple independent repositories justify a shared release and compatibility lifecycle.

When authoring a [custom rule](https://eslint.org/docs/latest/extend/custom-rules), follow these invariants:

- **Use host AST, scope, and schema primitives:** Match parser AST nodes (never regex/source text); reuse built-in scope analysis (`context.sourceCode.getScope(node)`) over manual AST scope stacks; express structural and lexical option constraints in `meta.schema`, keeping runtime option parsing for schema-inexpressible semantic invariants (cross-option constraints, normalized duplicates).
- **Verify ESLint-compatible host support directly:** On hosts such as Oxlint, check which rule primitives and helpers the installed version supports rather than writing speculative defensive reimplementations; keep local helpers only for confirmed host gaps.
- **Keep rule scope tight:** Request type info only when syntax and scope cannot decide; report the smallest explanatory node; offer autofixes only when meaning-preserving; document supported parsers, hosts, and syntax versions; keep options small so composition stays clear.

## Export presets without hiding ownership

Reusable plugins may export named presets (`recommended`, `strict`) bundling plugin registration with rule enablement, assigning each config object a descriptive `name` so diagnostics and Config Inspector identify its source. Presets are defaults, not immutable layers—downstream severity changes or suppressions still require review under the consuming project's policy.

## Test behavior and composition

Unit-test each rule with [`RuleTester`](https://eslint.org/docs/latest/integrate/nodejs-api#ruletester) (or the target host's equivalent, such as Oxlint's), covering valid cases, every prohibited node shape, parser-specific syntax, allowed near misses, message locations, and fixes/suggestions.

Verify the composition seam: compose the exported preset with a later config adding an unrelated rule and assert both rule IDs remain enabled in the effective configuration, plus run an end-to-end lint fixture violating each policy on the target linter(s) so missing parser mappings, file globs, plugin registrations, or preset entries fail observably. Use `eslint --print-config` for manual diagnosis; automated tests must assert effective behavior or calculated configuration at the public seam rather than matching config-file source text.

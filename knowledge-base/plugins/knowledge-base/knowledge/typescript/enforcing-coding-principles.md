# Enforcing TypeScript and JavaScript coding principles

## Scope

This document provides a project-independent reference for selecting, configuring, and verifying compiler and ESLint correctness checks beyond a recommended baseline, primarily for TypeScript with explicit JavaScript applicability boundaries.

## When to update

Update this document when supported major versions, compiler defaults, ESLint presets, typescript-eslint rules, parser interfaces, or compatibility ranges change, or when observed configuration behavior changes the coverage or tradeoffs described here.

## Baseline and supported versions

Choose checks for catching common mistakes at reasonable cost; [Coding principles](coding-principles.md) owns the underlying rules, safe alternatives, and explicit user-approval gate before an Agent adds any suppression.

Support the latest two TypeScript and ESLint majors (latest stable in each), comparing defaults against the older major, and select plugin versions strictly within official compatibility ranges (never upgrading to unsupported compiler/plugin pairs). Recheck compatibility when shifting the two-major window.

**Verified baseline (2026-11-05):**

- **TypeScript:** Majors 6/7; defaults compared against 6, compiler checks verified on **6.0.3** and **7.0.2**. TS 6 defaults `strict` and `noUncheckedSideEffectImports` on ([TS 6 defaults](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-6-0.html)); keep `strict: true` explicit and inspect overrides.
- **ESLint:** Majors 9/10; recommended rules compared against 9 with matching `@eslint/js`. ESLint 10 adds `no-unassigned-vars`, `no-useless-assignment`, and `preserve-caught-error` to recommended ([ESLint 10 migration](https://eslint.org/docs/latest/use/migrate-to-10.0.0)).
- **typescript-eslint:** Verified on **8.72.1** ([compatibility](https://registry.npmjs.org/typescript-eslint/8.72.1): TS `>=4.8.4 <6.1.0`, ESLint `^8.57.0 || ^9.0.0 || ^10.0.0`). **TS 7 typed lint is not yet officially supported** by this release.

Comparison baseline: `strict: true`, `@eslint/js` `recommended`, and typescript-eslint `recommendedTypeChecked` with typed linting configured (distinct from bare TS defaults, `tsc --init`, or untyped `recommended`).

### Already covered by the baseline

Keep these baseline protections without recounting them as extra rules ([preset docs](https://typescript-eslint.io/users/configs/), [v8.72.1 preset source](https://github.com/typescript-eslint/typescript-eslint/tree/v8.72.1/packages/eslint-plugin/src/configs/flat)):

- **TS `strict`:** nullability, initialization, implicit `any`, `catch` variables—excludes `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`, and Promise `.catch()` callback parameters.
- **Explicit `any` & TS comments:** `no-explicit-any`, `ban-ts-comment` (bans `@ts-ignore`/`@ts-nocheck`, permits described `@ts-expect-error` by default).
- **`recommendedTypeChecked`:** `no-unsafe-{assignment,argument,call,member-access,return}` (cannot validate declarations/external data); `no-floating-promises` (default `ignoreVoid: true`, so bare `void task()` passes unhandled), `no-misused-promises`, `await-thenable`; unsafe optional chaining, switch fallthrough, async Promise executors, unbound methods, invalid `+`/template ops, and `no-unnecessary-type-assertion` (redundancy only, not assertion safety).

`strictTypeChecked` is more opinionated, is not a complete correctness superset, and can change outside major releases; adopt increments selectively.

## Recommended compiler increments

Add these to `strict: true` (TS 6 already defaults `noUncheckedSideEffectImports` on); compiler checks preserve declared-model distinctions, not model truth:

```json
{
  "compilerOptions": {
    "strict": true,
    "exactOptionalPropertyTypes": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitReturns": true,
    "noImplicitOverride": true,
    "allowUnreachableCode": false
  }
}
```

- [`exactOptionalPropertyTypes`](https://www.typescriptlang.org/tsconfig/exactOptionalPropertyTypes.html): May require fixing object-assembly/dependency types; cannot judge domain optionality.
- [`noUncheckedIndexedAccess`](https://www.typescriptlang.org/tsconfig/noUncheckedIndexedAccess.html): General `.length` checks do not always prove a specific indexed access safe.
- [`noImplicitReturns`](https://www.typescriptlang.org/tsconfig/noImplicitReturns.html): Neither forces every function to return nor proves switch exhaustiveness.
- [`noImplicitOverride`](https://www.typescriptlang.org/tsconfig/noImplicitOverride.html): Does not prove override correctness.
- [`allowUnreachableCode: false`](https://www.typescriptlang.org/tsconfig/allowUnreachableCode.html): Fills a real gap—typescript-eslint disables core `no-unreachable` for TS while TS defaults to editor suggestions (syntactic only, not type-dependent unreachability).

## Recommended ESLint increments

Additions beyond `recommendedTypeChecked` (v8.72.1); several are omitted even by `strictTypeChecked` (membership noted per rule):

- [`switch-exhaustiveness-check`](https://typescript-eslint.io/rules/switch-exhaustiveness-check/) _(not in `strictTypeChecked`)_: Set `considerDefaultExhaustiveForUnions: false` and `allowDefaultCaseForExhaustiveSwitch: false` to reject redundant catch-alls; external inputs still require validation.
- [`no-non-null-assertion`](https://typescript-eslint.io/rules/no-non-null-assertion/) _(in `strictTypeChecked`)_: Expression `value!` only; misses declaration assertions (`field!: T`, `let value!: T`).
- [`no-unsafe-type-assertion`](https://typescript-eslint.io/rules/no-unsafe-type-assertion/) _(not in `strictTypeChecked`, added 8.15.0)_: Bans narrowing assertions and common `as unknown/any/never as T` bridges while allowing safe widening; not a syntactic ban on every chain.
- [`strict-boolean-expressions`](https://typescript-eslint.io/rules/strict-boolean-expressions/) _(not in `strictTypeChecked`)_: Default options allow ordinary string/number truthiness and nullable-object presence while flagging nullable strings/numbers/booleans and `any`.
- [`no-unnecessary-condition`](https://typescript-eslint.io/rules/no-unnecessary-condition/) _(in `strictTypeChecked`)_: Requires accurate types and `noUncheckedIndexedAccess` first; wrong declarations otherwise misflag needed runtime guards as redundant.
- [`return-await`](https://typescript-eslint.io/rules/return-await/) _(in `strictTypeChecked`)_: `"error-handling-correctness-only"` requires `await` only inside error-handling scopes.
- [`use-unknown-in-catch-callback-variable`](https://typescript-eslint.io/rules/use-unknown-in-catch-callback-variable/) _(in `strictTypeChecked`)_: Covers Promise `.catch(...)` parameters missed by TS strict catch checking.

### Flat configuration example

Targets typescript-eslint 8.72.1, latest stable ESLint 9/10 with matching `@eslint/js`, a supported Node runtime with `import.meta.dirname`, and stable v8 `projectService` (files must belong to a TS project). Merge into existing config rather than replacing unrelated rules:

```js
import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig({
  files: ["**/*.{ts,tsx,mts,cts}"],
  extends: [js.configs.recommended, tseslint.configs.recommendedTypeChecked],
  languageOptions: {
    parserOptions: {
      projectService: true,
      tsconfigRootDir: import.meta.dirname,
    },
  },
  linterOptions: {
    reportUnusedDisableDirectives: "error",
  },
  rules: {
    "@typescript-eslint/switch-exhaustiveness-check": [
      "error",
      {
        allowDefaultCaseForExhaustiveSwitch: false,
        considerDefaultExhaustiveForUnions: false,
      },
    ],
    "@typescript-eslint/no-non-null-assertion": "error",
    "@typescript-eslint/no-unsafe-type-assertion": "error",
    "@typescript-eslint/strict-boolean-expressions": "error",
    "@typescript-eslint/no-unnecessary-condition": "error",
    "@typescript-eslint/return-await": [
      "error",
      "error-handling-correctness-only",
    ],
    "@typescript-eslint/use-unknown-in-catch-callback-variable": "error",
    "no-restricted-syntax": [
      "error",
      {
        selector:
          ":matches(TSAsExpression, TSTypeAssertion) > :matches(TSAsExpression, TSTypeAssertion).expression",
        message: "Do not use chained type assertions.",
      },
    ],
  },
});
```

The selector uses the TS parser's AST to ban directly nested `as`, angle-bracket, and `as const as T` assertions while allowing standalone `as const` and `satisfies`; `no-unsafe-type-assertion` adds type-aware coverage for indirect bridges via variables/expressions. Keep `no-restricted-syntax` at a final local layer (preserving existing selectors); across layered configs, use a dedicated named rule per [Composable ESLint policy rules](../eslint/composable-policy-rules.md).

## Optional stricter or project-dependent checks

- [`consistent-type-assertions`](https://typescript-eslint.io/rules/consistent-type-assertions/) (`assertionStyle: "never"`): Bans all ordinary `as`/angle-bracket assertions (keeps `as const`); increases exception churn; retain `no-unsafe-type-assertion`.
- [`noPropertyAccessFromIndexSignature`](https://www.typescriptlang.org/tsconfig/noPropertyAccessFromIndexSignature.html): Signals index-signature reads via brackets; misspelled keys stay possible (`noUncheckedIndexedAccess` owns missing-value safety).
- [`no-unnecessary-type-parameters`](https://typescript-eslint.io/rules/no-unnecessary-type-parameters/) _(in `strictTypeChecked`)_: Weigh public API compatibility and legitimate abstractions.
- [`no-floating-promises`](https://typescript-eslint.io/rules/no-floating-promises/) (`ignoreVoid: false`, _not in `strictTypeChecked`_): Rejects bare `void task()`—high value in Node.js services/CLIs where unhandled rejections crash/destabilize; pair with `allowForKnownSafeCalls`/`allowForKnownSafePromises`. Add `checkThenables: true` for custom `PromiseLike` APIs after verifying their contracts.
- [`noFallthroughCasesInSwitch`](https://www.typescriptlang.org/tsconfig/noFallthroughCasesInSwitch.html): Compiler redundancy for baseline `no-fallthrough`; empty grouped labels stay valid.

Adopt blanket return annotations, unused-symbol checks, or stricter primitive-to-string rules only for their own contract/maintenance value—several overlap existing lint coverage.

## JavaScript applicability

Maintain a separate JS config; widening the TS file glob does not give JS strict-TS checking ([JS checking](https://www.typescriptlang.org/docs/handbook/type-checking-javascript-files.html), [typed linting](https://typescript-eslint.io/getting-started/typed-linting/)):

- **Core syntax rules** (fallthrough, unsafe optional chaining): Match JS files; no type info needed.
- **Typed lint rules** (Promise misuse, `any` propagation, conditions): Need typescript-eslint parser/`projectService` plus inference or JSDoc; does not enable compiler diagnostics.
- **Compiler checks on JS:** Need `allowJs` + `checkJs` (or file-level `// @ts-check`) with JS in the TS project and JSDoc tags like `@override`; JS inference is more permissive, so verify representative cases.
- **TS assertion/property syntax:** JS lacks `as`/`!`/`override` AST nodes, so those rules do not guard JSDoc casts; optional/index guarantees depend on actual JSDoc/declarations.

## Keep exceptional suppression authorized and visible

An Agent requires explicit user approval before adding any diagnostic suppression—including described `@ts-expect-error` in negative type tests ([Coding principles](coding-principles.md#diagnostic-suppressions-require-explicit-user-approval) owns the full approval criteria).

`reportUnusedDisableDirectives: "error"` catches stale ESLint disable directives ([ESLint rule config](https://eslint.org/docs/latest/use/configure/rules)). `ban-ts-comment` checks TS directives (not ESLint comments), and its default described-`@ts-expect-error` allowance proves neither user approval nor description truth; no custom approval checker is required. ESLint [bulk suppressions](https://eslint.org/docs/latest/use/suppressions) apply via a separate file without inline rationale—never use them for assertion-policy rules.

## Verify the effective enforcement

Run `tsc --noEmit` and `eslint . --max-warnings 0` in CI. Inspect representative files across every file kind and config layer with `eslint --print-config` and run valid/invalid fixtures through both tools: ESLint 10 resolves config from the checked file's directory, so a green run can silently skip files or drop type info.

Verify project-owned custom rules with `RuleTester` plus a composition integration test (prohibited syntax, valid near misses, parser versions, preserved restrictions after composition); avoid writing custom rules just to chase exhaustive bridge coverage. Static checks never prove domain optionality, validator soundness, runtime assertion evidence, or explicit user approval—review still owns those decisions.

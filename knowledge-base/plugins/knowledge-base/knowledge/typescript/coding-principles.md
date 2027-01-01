# TypeScript and JavaScript coding principles

## Scope

This document defines project-independent correctness reminders for writing, modifying, and reviewing TypeScript and JavaScript code, separating runtime and control-flow principles shared with JavaScript from TypeScript-specific type modeling and diagnostic-suppression authorization.

## When to update

Update this document when language semantics change narrowing, assertions, initialization, control flow, or Promises, or when recurring defects reveal a missing distinction, safer modeling technique, or exception boundary.

## Principles shared with JavaScript

Apply these principles even without static checks; [the enforcement reference](enforcing-coding-principles.md) owns compiler and lint coverage, configuration, and limits. Prefer practical checks and explicit modeling over trying to prove the whole program statically. JavaScript applies runtime validation and explicit control flow directly, and can express parts of the TypeScript models below via [JSDoc](https://www.typescriptlang.org/docs/handbook/type-checking-javascript-files.html) within [JavaScript applicability](enforcing-coding-principles.md#javascript-applicability).

### Make runtime evidence visible

Type annotations emit no runtime checks. Parse and validate external inputs at entry (JavaScript requires the same check without static detection). In TypeScript, type uncertain inputs as `unknown` and narrow; avoid explicit `any` and `any` propagation from parsers or declarations.

Type predicates and [assertion functions](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-3-7.html#assertion-functions) are only as sound as their bodies: establish every promised property at runtime and test accepted and rejected inputs. Unvalidated generic returns (`decode<T>(input): T`) supply no runtime evidence for `T`.

### Preserve missing values and meaningful falsy values

Array and open-dictionary lookups can yield `undefined`: guard before use, or prefer `for...of` or presence-establishing models. Fail explicitly when absence violates the domain contract rather than inventing a silent default.

Separate presence from truthiness: `if (count)` conflates absence with `0`. Use `count !== undefined` when `0` is valid, `!= null` when both `null` and `undefined` are valid, and `enabled === true` when only `true` enables behavior; reserve truthiness for ordinary strings or numbers where `""` or `0` intentionally means false.

### Keep control flow and override intent explicit

Handle every member when dispatching over a statically closed variant set ([Exhaustive branching](../code-foundation/exhaustive-branching.md) owns closed-set criteria and exhaustiveness). On value-returning functions, return or fail explicitly on every path, leave no statements after unconditional exits, and terminate each implemented `switch` case (grouping empty labels deliberately). Mark intentional class overrides with `override` (checked JS: JSDoc `@override`) so base-class changes surface lost overrides.

### Give each Promise a responsible caller or failure handler

Await every Promise, return it to an owning caller, or attach a real rejection handler at an intentional background boundary. `void doWork()` drops rejections; fire-and-forget work needs `void doWork().catch(reportError)` with a real failure owner (an empty `.catch` hides failures). Never use a Promise as a condition or pass an `async` callback where synchronous `void` is expected unless the consumer handles async rejections; wrap with a rejection-handling adapter.

Inside `try`/`catch` or when `finally` owns post-settlement cleanup, use `return await` ([`return-await`](https://typescript-eslint.io/rules/return-await/))—returning an unawaited Promise exits `try`/`catch` before rejection and runs `finally` early (identical in JavaScript). Direct return is valid outside those scopes.

Treat caught and rejected values as `unknown` (a rejection need not be an `Error`). TypeScript's strict catch checking does not type `promise.catch(...)` callback parameters; annotate them `unknown` and narrow.

## TypeScript type modeling

### Prefer checked construction and narrowing

Before any type assertion, exhaust construction-boundary annotations, [`satisfies`](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-9.html#the-satisfies-operator) (validates shape while keeping inferred literals), control-flow/discriminant/predicate/assertion [narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html), runtime validation of `unknown`, and API redesign—using [modeling optionality and variants](optionality-and-variant-modeling.md) for independent absence versus coupled variants.

### Establish non-null and initialization facts at runtime

Avoid postfix `!` (`session.account!.id`): it erases `null`/`undefined` statically without emitting a runtime check. Establish presence where required (explicit `=== undefined`—and `null` when permitted—with a diagnostic throw, `node:assert`, or validator) so invalid state fails early and TypeScript narrows naturally.

Avoid definite-assignment `!` (`private connection!: Connection`): initialize in the constructor, model uninitialized state in the type, or redesign the lifecycle.

### Do not chain assertions to escape a type disagreement

Never chain assertions or bridge incompatible types through any intermediate type (`input as unknown as Request`, `input as never as Response`, or an equivalent bridge split across variables or helpers). Fix the model, adapt, validate at runtime, or revise the boundary contract. Keep `as const` standalone (optionally with `satisfies`), never followed by `as T`.

### Treat an ordinary assertion as a proof obligation

A single `value as T` performs no runtime check; use it only after checked alternatives fail for an invariant the program already guarantees:

- confine it to the smallest invariant-owning boundary;
- identify the concrete runtime guarantee and its source; and
- pair it with a failing-when-broken test—or, when untestable, a local comment recording the invariant, evidence, type-system limit, and why safer designs do not fit.

Tests, comments, and lint acceptance make the argument reviewable without proving soundness. If suppression is also needed, the [user-approval rule](#diagnostic-suppressions-require-explicit-user-approval) applies. Neither `as const` nor `satisfies` validates runtime data.

## Diagnostic suppressions require explicit user approval

An Agent must obtain explicit user approval before adding `eslint-disable`, `@ts-ignore`, `@ts-nocheck`, `@ts-expect-error`, bulk suppressions, or equivalent bypasses—including in negative type tests—and must not weaken or disable checks elsewhere to sidestep this gate.

Fix the code, model, or boundary first. If a suppression remains necessary, present the exact diagnostic, location, invariant and evidence, alternatives considered, and narrowest scope for explicit agreement (general task permission, safety comments, and passing tests are not approval). Keep approved suppressions minimal with a concrete reason, retain the [proof obligation](#treat-an-ordinary-assertion-as-a-proof-obligation) for ordinary assertions, and remember suppressions neither validate runtime data nor chained assertions; tooling detects stale directives, not approval.

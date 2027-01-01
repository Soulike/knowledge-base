# Modeling optionality and variants in TypeScript

## Scope

This document defines project-independent reminders for distinguishing independent domain absence from coupled variant shapes in TypeScript and JSDoc-checked JavaScript, guiding when optional syntax (`?`, `| undefined`, `Partial<...>`, `?.`) fits and when unions, overloads, separate operations, or explicit types preserve invariants.

## When to update

Update this document when TypeScript or JSDoc semantics change optional properties, `exactOptionalPropertyTypes`, discriminated unions, function overloads, conditional tuple arguments, or optional chaining, or when recurring defects reveal a missing optionality-bypass trap or modeling alternative.

## Use optionality only for independent domain absence

Optionality (`?`, `| undefined`, `Partial<...>`, `?.`) applies strictly when absence is independently permitted by the domain contract—never to satisfy a call site, defer initialization, simplify a test fixture, share an implementation signature, or silence a type error.

TypeScript and linters verify consistency against declared types, not domain truth: weakening a required type to optional makes rules like `@typescript-eslint/no-unnecessary-condition` treat `undefined` as expected, converting invariant violations into silent bugs or defensive fallbacks. Checked JavaScript (`[param]`, optional `@property`, union `@typedef`, [`/** @overload */`](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-0.html#overload-support-in-jsdoc)) follows the same rules within [JavaScript applicability](enforcing-coding-principles.md#javascript-applicability).

## Object fields and utility-type shortcuts

### Use optional only for independently optional fields

Reserve `field?: T` for fields valid to omit independently of sibling fields (`caseSensitive?: boolean`). When one field governs another's presence (`status` gating `value` or `error`), use a **discriminated union** (`{ status: "loading" } | { status: "ready"; value: T } | { status: "failed"; error: Error }`) so narrowing exposes only valid state fields.

`prop?: T` permits key omission, whereas `prop: T | undefined` requires key presence while permitting `undefined`—observable via `in`, `Object.keys()`, and object spread (`JSON.stringify` drops `undefined` keys, collapsing both). [`exactOptionalPropertyTypes`](https://www.typescriptlang.org/tsconfig/exactOptionalPropertyTypes.html) rejects assigning explicit `undefined` to `prop?: T` unless `| undefined` is declared, and the domain distinction holds even without that flag.

### Avoid `Partial<T>` on required contracts and closed mappings

`Partial<T>` erases required IDs, discriminators, and cross-field coupling:

- **Patch, creation, and fixture inputs:** Build explicit input types (`Pick`, `Omit`, or dedicated interfaces) rather than using `Partial<T>` when fields remain required.
- **Exhaustive closed-union tables:** Use `Record<Status, Handler>` over a [closed variant set](../code-foundation/exhaustive-branching.md); `Partial` allows missing handlers and `undefined` lookups.

### Split optional contract methods when capabilities differ

Avoid optional interface methods (`dispose?(): void`) so implementations or test doubles can omit them: callers resort to `adapter.dispose?.()`, converting a missing capability into a silent no-op. Split capability interfaces or model explicit capability variants.

## Function parameters and overloads

### Use optional parameters only for independent arguments

Reserve `param?: T` (or default parameters) for independently optional arguments. For coupled arguments or shape-dependent return types, pick the simplest invariant-preserving form:

- **Separate named functions** for distinct intents (`previewPublish()` / `applyPublish(target)`).
- **Discriminated union object parameter** for one shared return contract (`publish(req: { mode: "dry" } | { mode: "apply"; target: string })`), letting callers store and forward union-typed variables without overload-resolution failures.
- **[Function overloads](https://www.typescriptlang.org/docs/handbook/2/functions.html#function-overloads)** for distinct positional arities (1 or 3 args, never 2), coupled positional arguments, or narrower per-shape return types.

Overload resolution traps ([Declaration Do's and Don'ts](https://www.typescriptlang.org/docs/handbook/declaration-files/do-s-and-don-ts.html#function-overloads)):

- Write **at least two overload signatures** above the implementation signature (callers never see the implementation signature; narrow combined parameters in the body with runtime guards, never `!`).
- **Collapse trailing optionals and single-position unions** sharing a return type (`diff(a: string, b?: string): number`, `formatId(id: string | number): string`): TypeScript resolves each call to one overload and does not distribute union arguments across overloads (exception: separate object-type overloads specifically required for excess property checking).
- **Order specific overloads before general ones** (first match wins).

In checked JS, avoid optional `[param]` for coupled arguments; use separate functions, union `@typedef` objects, or `/** @overload */`.

## Callbacks, tuples, and generic arguments

### Keep callback parameters required when always supplied

In a callback type, `(item: T, index?: number) => void` means the _invoker_ may omit `index` (forcing callbacks to guard against `undefined`), not that callbacks may ignore it—TypeScript already accepts callbacks taking fewer parameters. Declare always-supplied callback parameters required. Avoid dual-optional error-first callbacks `(err?: Error, data?: T) => void` (admits neither or both); use a discriminated result or separate success/failure callbacks.

### Use union tuples for restricted or paired tuple shapes

Avoid optional tuple elements (`[number, number?, number?]`, `[tag: string, payload?: Payload]`) when only specific arities or paired variants are valid; use a union of fixed tuples (`[number] | [number, number, number]`, `["ping"] | ["upload", Uint8Array]`).

### Avoid optional generic parameters when keys dictate requirement

When a generic key governs payload presence, neither `payload?: Events[K]` nor keeping `event: K` outside a conditional rest parameter (`...args: Events[K] extends void ? [] : [payload: Events[K]]`) stays sound for union keys (`K = keyof Events`), because `Events[K]` collapses to `void | Payload` and admits invalid pairings (`("ping", payload)` or `("created", undefined)`). Model the full argument list as a distributive mapped union of tuples—or accept one discriminated union object when callers construct and forward events:

```ts
type Events = { ping: void; created: { id: string } };
type EventArgs = {
  [K in keyof Events]: Events[K] extends void
    ? [event: K]
    : [event: K, payload: Events[K]];
}[keyof Events];

function emit(...args: EventArgs): void {}
```

## Optional chaining on required values

Never use `?.` (`session.account?.id`, `onCommit?.()`), with or without `??`, to silence `strictNullChecks` or `noUncheckedIndexedAccess` when the contract requires the value or callback. Validate presence and fail explicitly; reserve `?.` for valid absence where skipping the access is the intended outcome.

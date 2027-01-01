# JavaScript Promise coordination

## Scope

This document defines project-independent principles for coordinating JavaScript and TypeScript Promises when selecting failure-aggregation semantics, enforcing quiescence before dependent side effects, or managing externally settled Promises and test barriers.

## When to update

Update this document when ECMAScript changes the relevant Promise semantics, target runtimes or TypeScript library definitions materially change available standard operations, or a recurring Promise-coordination failure exposes a missing completion, compensation, or external-settlement rule.

## Choose aggregation by failure policy

Choose between [`Promise.all()`](https://tc39.es/ecma262/multipage/control-abstraction-objects.html#sec-promise.all) and [`Promise.allSettled()`](https://tc39.es/ecma262/multipage/control-abstraction-objects.html#sec-promise.allsettled) by required outcome shape and the completion boundary the next phase assumes—neither cancels sibling work on rejection:

- **`Promise.all()`:** Fulfills only when every input fulfills; rejects on the first observed rejection without waiting for siblings. Use when rejection handling does not assume siblings have finished.
- **`Promise.allSettled()`:** Fulfills with status-bearing outcome objects once every input settles. Use when every outcome is needed or the next phase requires quiescence; inspect rejections and apply the owning error policy explicitly.

## Wait for started work before dependent side effects

Because `Promise.all()` rejects while siblings stay in flight, starting cleanup, rollback, compensation, retry, or state restoration inside its `catch` races with live sibling mutations. Separate result policy from the completion barrier whenever the next phase requires quiescence:

- **Quiescence barrier:** Retain every started Promise and await full settlement (typically `Promise.allSettled()`) before propagating failures or running dependent side effects. When an operation-specific cancellation protocol stops siblings early, still await their retained completion Promises.
- **Per-operation boundary:** `Promise.allSettled()` waits only for its input Promises; each operation must settle after its own relied-upon side effects and cleanup finish.
- **Safe compensation invariant:** Re-read mutable external state when other actors can invalidate the dependent effect, restore existing values from known prior state, and undo only proven self-owned effects after verifying current identity and authorization (such as an exclusively created temporary resource; a pathname precheck alone proves neither identity nor ownership).

## Prefer `Promise.withResolvers()` to handwritten deferreds

When an external lifecycle owns settlement (event/callback adapters, controlled test barriers), use [`Promise.withResolvers<T>()`](https://tc39.es/ecma262/multipage/control-abstraction-objects.html#sec-promise.withresolvers) (`const { promise, resolve, reject } = Promise.withResolvers<T>()`) over mutable resolver variables, definite-assignment assertions, or ad-hoc deferred helpers. Keep internal settlement in ordinary `async` functions or direct Promises.

Verify runtime support independently of TypeScript library declarations (types check syntax without supplying runtime methods); fall back to the project's compatibility layer or one narrow typed helper when either side lacks support.

## Force ordering with Promise barriers in tests

Use `Promise.withResolvers<void>()` barrier pairs (`started` / `release`) to hold an operation at a concrete interleaving boundary, assert the dependent phase has not run, then release and await completion—directly exercising races such as a sibling still in flight on failure. `await Promise.resolve()` flushes only queued Promise reactions and is not a completion barrier for events, I/O, timers, or external releases.

Treat every externally settled barrier as a test-owned async resource: register cleanup at creation so every exit settles outstanding barriers per contract and awaits consuming operations before discarding handles or resetting fixtures. Dropping resolver references does not settle the Promise and leaves later work waiting on an abandoned operation.

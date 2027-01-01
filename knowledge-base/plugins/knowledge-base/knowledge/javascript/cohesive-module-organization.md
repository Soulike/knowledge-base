# Cohesive JavaScript and TypeScript module organization

## Scope

This document defines default organization reminders for JavaScript and TypeScript modules whose operations share mutable state and one semantic responsibility, covering aggregate encapsulation, instance lifetime, and bounded testing access.

## When to update

Update this document when JavaScript or TypeScript module, class, closure, or access-control semantics change, or when maintenance evidence changes the conditions for aggregation, helper extraction, instance sharing, or testing access.

## Make the functional unit visible

For cohesive operations sharing mutable state, prefer a **class** or **factory function** (closure state plus returned method object) keeping state, operations, and internal helpers together behind a named surface (`taskQueue.enqueue(...)`) rather than scattered file-level exports and mutable module variables.

Establish boundaries per [Module responsibility and interfaces](../code-foundation/module-responsibility-and-interfaces.md): the aggregate owns one semantic decision (queue operations belong together; an independently changing product rule belongs in its own module even if the queue is its sole caller). Keep independent stateless utilities as ordinary functions, and continue reviewing class or factory responsibilities as they grow.

Unexported ES module declarations already have [module-local scope](https://www.typescriptlang.org/docs/handbook/2/modules.html) (classes do not newly create external privacy), and `import * as taskQueue` groups calls only at the consumer without organizing module internals.

## Keep the implementation inside its aggregate

Keep state and internal helpers inside the class or factory closure by default. In TypeScript classes, mark roles explicitly (`public`/`private`), remembering that TypeScript `private` is compile-time only whereas JavaScript `#` private elements enforce runtime privacy ([TS class caveats](https://www.typescriptlang.org/docs/handbook/2/classes.html#caveats)).

Helpers implementing the unit's own rules (such as trimming a queue's task IDs) stay internal even when pure, stateless, or independent of `this`; moving them to module scope makes private choices look reusable. Extract only for a distinct semantic owner or confirmed reuse.

## Choose instance lifetime separately

Separate aggregate ownership from instance lifetime: export the class or factory so callers owning independent tasks, sessions, or tests create isolated instances.

Export an eager instance (`export const taskQueue = new TaskQueue()`) only for intentionally shared state. Wrapping file-level state in an eager exported instance changes neither sharing nor lifetime, and does not guarantee process-wide uniqueness: Node.js caches ES modules by [resolved URL](https://nodejs.org/api/esm.html#urls), so distinct query strings or fragments instantiate separate copies.

## Add explicit testing extensions when needed

Prefer normal production interfaces when they construct and observe the test scenario. Add a testing extension only for concrete observation, state setup, or process access that production interfaces cannot serve, exposing stable semantic capabilities rather than mirroring private fields or call sequences. Real production inputs (such as an injectable `now = Date.now` clock) are ordinary production dependencies, not testing extensions.

Choose the narrowest seam packaging allows: prefer a separate test-only adapter or export unavailable to production consumers. When a cross-package exported aggregate cannot cleanly expose a separate test-only surface, keep internals private and add bounded `ForTesting`-suffixed methods (following Chromium's [`ForTesting` convention](https://chromium.googlesource.com/chromium/src/+/HEAD/docs/patterns/fortesting-methods.md)):

- **Naming convention only:** Public `ForTesting` methods stay type- and runtime-callable by production code unless a separate check blocks them.
- **No production coupling or forked logic:** Production callers and internal execution paths must never call `ForTesting` methods; extensions may inspect private state or forward to real private methods, never duplicate logic or branch production behavior for tests.
- **Capability design:**
  - _Observation:_ return needed values or an isolated snapshot (such as a fresh array of task IDs, not backing entries). [`Readonly<T>`](https://www.typescriptlang.org/docs/handbook/2/objects.html#readonly-properties) provides no runtime isolation, and shallow copies still alias nested mutable objects.
  - _State setup:_ expose a bounded semantic setter (`setRetryExhaustedForTesting()`) only for reachable production states that normal APIs cannot practically construct, translating to private representation internally; never makes unreachable states supported or creates production guarantees.
  - _Process access:_ expose a thin forwarding method (`dispatchReadyTasksForTesting()`) calling the existing private method while normal execution keeps calling it directly.

Adapt or remove testing extensions with their owning tests as internals change; test visibility never elevates internal details into production guarantees.

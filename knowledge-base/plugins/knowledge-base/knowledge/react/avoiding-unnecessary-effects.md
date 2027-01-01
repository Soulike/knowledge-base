# Avoiding unnecessary React Effects

## Scope

This document defines project-independent React decision boundaries and traps
for judging when logic belongs in an Effect (`useEffect`, `useLayoutEffect`)
versus idiomatic React alternatives (render derivation, prop-keyed resets, event
handlers, unidirectional data flow, external-store subscriptions, and race-safe
fetching). Isolating non-reactive callbacks inside a warranted Effect, linter
configuration, and choosing specific state or fetching libraries are outside its
scope.

## When to update

Update this document when React changes Effect, rendering, state-preservation,
`useMemo`, React Compiler, `useSyncExternalStore`, Strict Mode, or built-in
data-fetching semantics in ways that alter when Effects are warranted or which
built-in alternatives replace them.

## Decide whether an Effect is needed

React Effects (`useEffect`, `useLayoutEffect`) synchronize a component with an
**external system**—non-React UI widgets, network endpoints, or browser
APIs—while displayed (see
[You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect)
and [Synchronizing with Effects](https://react.dev/learn/synchronizing-with-effects)).
Without an external system, an Effect is usually unnecessary.

Apply the user-perspective test:

- Runs **because the component was displayed** (or must stay synchronized with
  an external system while displayed) → **Effect**.
- Runs **because of a specific user interaction** → **event handler**.

Two failure modes make unnecessary Effects harmful: deriving state in an Effect
commits stale DOM output first and triggers a second render-and-commit pass, and
routing interactions through Effects loses action provenance because an Effect
sees only rendered state and cannot distinguish a fresh user action from initial
mount, page reload, or restored state.

## Render derivation, `useMemo`, and prop-change state traps

- **Derive directly during render:** Compute formatted values, filtered lists,
  and derived JSX during render rather than syncing redundant `useState` in an
  Effect.
- **Measure before memoizing:** Avoid wrapping every derivation in
  [`useMemo`](https://react.dev/reference/react/useMemo). Measure pure render
  work in a **production build** under realistic or CPU-throttled conditions
  (development Strict Mode double-renders and skews timings; `~1ms+` total
  calculation time during an interaction is a practical check threshold). When
  confirmed expensive on unrelated updates, isolate the fast-changing unrelated
  state into a child component or cache with `useMemo` (`Object.is` dependency
  check; skips update recalculation only—never speeds initial render; pure
  functions only). React Compiler automates memoization for many pure cases.
- **Prop-change state preference order:**
  1. _Derive partial state from a stored ID during render_ (for example,
     `items.find((item) => item.id === selectedId) ?? null` stays valid when the
     item remains and becomes `null` automatically when removed).
  2. _Reset a full subtree with `key`_ on an inner component wrapped by an
     exported outer component so DOM and descendant state reset in one pass
     while `key` stays an internal implementation detail.
  3. _Last resort — guarded state adjustment during render:_ Only when neither
     ID derivation nor `key` reset fits—because render-time state resets are
     harder to trace and discard a retry render:

     ```tsx
     const [prevItems, setPrevItems] = useState(items);
     const [selection, setSelection] = useState<Item | null>(null);
     if (items !== prevItems) {
       setPrevItems(items);
       setSelection(null);
     }
     ```

     React discards the returned JSX and retries rendering the component
     immediately before rendering children or committing DOM, so children never
     render stale state. **Hard constraints:** store `prevItems` in `useState`
     (never `useRef`, because reading or writing `ref.current` during render
     violates purity), update only the **same** component's state (updating
     another component during render throws), guard with a convergence condition
     (`items !== prevItems`) to prevent infinite retries, and keep render pure
     (no DOM mutations, timers, or side effects).

## Event handlers, Effect chains, and unidirectional data flow

- **Shared interaction logic:** Extract plain helper functions called by each
  event handler rather than watching derived flags in an Effect (watching
  `product.isInCart` re-fires cart notifications on every page reload when
  persisted state already has `isInCart === true`).
- **Display vs. action boundary:** Page-view analytics belong in a mount Effect;
  click analytics and form `POST` submissions belong in event handlers, never in
  Effects watching state flags such as `jsonToSubmit` or `!showForm`.
- **Effect-chain and state-snapshot traps:** Chained Effects trigger an extra
  full re-render per link and break non-linear transitions (such as restoring a
  historical state snapshot, which inadvertently re-fires the chain). Derive
  what you can during render and compute all coupled next-state updates in the
  triggering event handler—remembering that React state inside a handler is a
  **snapshot** of the current render (`setRound(round + 1)` leaves `round`
  unchanged in later lines, so compute `const nextRound = round + 1` locally).
  _Exception:_ async chains remain valid when later steps genuinely synchronize
  with an external system (such as fetching dependent dropdown options after an
  upstream selection).
- **Parent–child flow and batching:** Call parent `onChange` in the same event
  handler as local `setState` so React batches both into one render pass
  (calling `onChange` in an Effect forces a child commit and second pass).
  Prefer lifting state up to a controlled component over dual-state syncing, and
  fetch data in the common parent or shared data owner rather than pushing child
  fetches upward via `useEffect`.

## Once-per-app initialization traps

`useEffect(..., [])` runs on every component **mount**, never once per
application lifetime—development Strict Mode intentionally mounts, cleans up,
and remounts components, and production code can remount top-level trees.
Non-idempotent startup (such as consuming a one-time authentication token) fails
in an unguarded mount Effect.

For browser initialization that must run once per application load:

- guard root-Effect startup with a module-level flag outside the component
  (`let didInit = false`); or
- execute at module top level in the application entry point or root module,
  guarded by `typeof window !== "undefined"` so SSR does not run browser-only
  work.

**Traps:** Never place top-level initialization side effects in arbitrary
reusable component modules (they execute on import even if the component never
renders), and remember that module-level flags persist across remounts within
the same JS module instance—including across tests unless explicitly reset.

## External stores and race-safe data-fetching Effects

### External stores (`useSyncExternalStore`)

For mutable external or browser state (`navigator.onLine`, `matchMedia`,
third-party stores), wrap React 18+'s
[`useSyncExternalStore`](https://react.dev/reference/react/useSyncExternalStore)`(subscribe, getSnapshot, getServerSnapshot)`
in a custom Hook rather than manually wiring `useState` and `useEffect`
listeners. Three contract invariants prevent bugs:

- **Stable `subscribe` reference:** Define outside the component (or memoize)
  and return an unsubscribe cleanup; a new function reference on re-render
  re-subscribes on every render.
- **Immutable or cached `getSnapshot`:** Must return the same value by
  `Object.is` while the store is unchanged; returning a fresh object or array
  each call triggers repeated re-renders.
- **Consistent `getServerSnapshot`:** Required whenever SSR or hydration is
  possible, matching between server render and initial client hydration
  (omitting it throws during server rendering).

### Data-fetching Effects

Fetching view data from reactive inputs (typing, initial URL parameters,
Back/Forward navigation) is legitimate external-system synchronization, yet a
naive Effect fetch suffers **out-of-order response race conditions** where an
earlier slow request overwrites a newer response. Pair every Effect fetch with
cleanup that ignores stale responses—a closure-scoped `let ignore = false`
flipped in cleanup works for any Promise, and `AbortController`
(`controller.signal` + `controller.abort()` in cleanup) additionally cancels
avoidable in-flight transport work while still ignoring aborted or stale
completions:

```tsx
useEffect(() => {
  let ignore = false;
  fetch(url)
    .then((r) => r.json())
    .then((json: unknown) => {
      if (!ignore) setData(json);
    });
  return () => {
    ignore = true;
  };
}, [url]);
```

**Architectural boundary:** Raw Effect fetching does not supply Back/Forward
response caching, server-side initial-HTML loading, network-waterfall avoidance,
or unified loading/error state. Prefer framework built-ins or an established
data-fetching library; when fetching in Effects directly, encapsulate the fetch
and cleanup in a declarative custom Hook so components stay free of raw
`useEffect` calls and migration remains localized.

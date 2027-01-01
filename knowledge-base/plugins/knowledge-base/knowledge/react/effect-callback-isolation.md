# Isolating non-reactive callbacks in React Effects

## Scope

This document defines project-independent React boundaries for invoking
non-reactive callbacks inside `useEffect` and `useLayoutEffect` without infinite
re-render loops or stale closures, covering reactive-input separation, React
version and `peerDependencies` mechanism selection, render purity, and Hook-test
verification. General state architecture, `useInsertionEffect`, and linter
configuration are outside its scope.

## When to update

Update this document when React changes Effect, `useEffectEvent`, `useRef`, or component-purity semantics, introduces a replacement Effect-event primitive, or changes the React version boundary where `useEffectEvent` is available.

## Separate reactive inputs from non-reactive callbacks

Before isolating a callback inside `useEffect`, check whether the
[Effect is needed at all](avoiding-unnecessary-effects.md): compute derived
state directly during render (or with `useMemo` when caching expensive pure
work) rather than pairing `useState` with `useEffect`, and invoke completion
callbacks directly from event handlers or operation owners when work starts from
a user event or imperative handler rather than a synchronization lifecycle.

React re-runs an Effect whenever any dependency changes by `Object.is`. Inline
caller callbacks (`onSuccess`, `onError`, completion handlers) receive a fresh
function reference on every render; listing them in the dependency array of a
state-updating Effect triggers an infinite loop or repeated side effects (Effect
calls `setState` → rerender creates a new inline callback → Effect re-runs).

Partition values inside a warranted Effect into two roles (see
[Separating Events from Effects](https://react.dev/learn/separating-events-from-effects)):

- **Reactive inputs** define _what_ the Effect synchronizes with (such as
  `roomId`, query parameters, or record inputs); keep them in the dependency
  array.
- **Non-reactive callbacks** react _when_ an Effect event or async settlement
  occurs; they need the latest render values without re-triggering the Effect
  when only function identity changes.

## Choose the isolation mechanism by React version

Select the mechanism from the **lowest React runtime version** the code must
support, including any published library's `peerDependencies.react` range.

### React 19.2 and newer: `useEffectEvent`

[React 19.2](https://react.dev/blog/2025/10/01/react-19-2#use-effect-event)
stabilized [`useEffectEvent`](https://react.dev/reference/react/useEffectEvent)
for isolating non-reactive event logic:

```tsx
const handleMessage = useEffectEvent((payload: Message) => {
  onMessage?.(payload);
});

useEffect(() => {
  const sub = subscribe(channelId, (payload) => handleMessage(payload));
  return () => sub.unsubscribe();
}, [channelId]);
```

`handleMessage` reads the latest committed `onMessage` without appearing in
`useEffect` dependencies, intentionally changes identity on every render (so it
cannot be treated as a stable dependency), and rejects render-time calls at
runtime (with static checks covering remaining call-site and dependency rules).

**Hard constraints:**

- **Top-level only:** Declare `useEffectEvent` only at the top level of a
  component or custom Hook—never inside loops, conditions, or nested functions.
- **Effect-only call sites:** Call the returned Effect Event only inside Effects
  (`useEffect`, `useLayoutEffect`, `useInsertionEffect`) or other Effect Events
  in the same component or Hook; never call it during render or pass it to child
  components or other Hooks.
- **Keep reactive inputs reactive:** Never read genuine synchronization inputs
  (such as `channelId`) through `useEffectEvent` to bypass dependency rules.
- **Package `peerDependencies`:** Libraries adopting `useEffectEvent` require
  `peerDependencies.react >= 19.2.0` (or a compatible fallback), because earlier
  React releases do not export stable `useEffectEvent`.

### Before React 19.2: `useLayoutEffect`-synchronized `useRef`

When supporting React `< 19.2.0` (including any library whose
`peerDependencies.react` permits `< 19.2.0`), store the callback in a `useRef`
and synchronize `.current` inside `useLayoutEffect` (with no dependency array):

```tsx
const onMessageRef = useRef(onMessage);
useLayoutEffect(() => {
  onMessageRef.current = onMessage;
});

useEffect(() => {
  const sub = subscribe(channelId, (payload) =>
    onMessageRef.current?.(payload),
  );
  return () => sub.unsubscribe();
}, [channelId]);
```

Omit both `onMessage` and `onMessageRef` from the consuming `useEffect`
dependency array. `onMessageRef` keeps stable identity while `useLayoutEffect`
updates `onMessageRef.current` synchronously after DOM mutations and **before**
any `useEffect` runs.

**Render-purity warning:** Never write `onMessageRef.current = onMessage` in the
render body. Per React's
[`useRef` caveats](https://react.dev/reference/react/useRef#caveats), reading or
mutating `ref.current` during rendering (except lazy one-time initialization)
violates component purity under Strict Mode double-rendering and discarded or
replayed Concurrent renders, leaking an uncommitted callback into committed
Effects or other renders. Prefer `useEffectEvent` once minimum supported React
reaches `19.2.0`.

## Verify callback isolation with Hook tests

Test callback-bearing custom Hooks (via `renderHook` or a minimal host
component) against both failure boundaries:

- **Inline callback stability after settlement:** Rerender with a fresh inline
  callback while reactive inputs stay unchanged; assert that the Effect does not
  re-run and the callback is not invoked again.
- **Latest callback delivery before async settlement:** Hold an async operation
  pending (such as with a controlled Promise barrier), rerender with a
  replacement callback before settlement, then resolve; assert that **only** the
  replacement callback—never the stale initial callback—is invoked.

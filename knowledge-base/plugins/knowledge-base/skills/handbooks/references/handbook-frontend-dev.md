# Frontend-development Handbook

## Conditional packages

### Avoiding unnecessary React Effects

When designing, writing, reviewing, refactoring, or diagnosing React components
or custom Hooks that manage state, respond to prop changes or user
interactions, synchronize with external systems, or use Effects (`useEffect`,
`useLayoutEffect`), or when directly learning or explaining when a React Effect
is needed and what alternatives replace unnecessary Effects, read
[Avoiding unnecessary React Effects](../../../knowledge/react/avoiding-unnecessary-effects.md)
in full.

### Non-reactive callbacks in React Effects

When writing, reviewing, diagnosing, or testing React components or custom
Hooks that invoke callbacks or non-reactive logic inside React Effects
(`useEffect`, `useLayoutEffect`), or when directly learning or explaining how
to isolate non-reactive callbacks from React Effect dependencies across React
versions, read
[Isolating non-reactive callbacks in React Effects](../../../knowledge/react/effect-callback-isolation.md)
in full.

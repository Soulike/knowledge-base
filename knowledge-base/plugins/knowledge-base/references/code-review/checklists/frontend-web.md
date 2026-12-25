# Frontend web checklist

Evaluate browser, DOM, CSS, UI framework, and Chrome Extension engineering for
modern platform usage, predictable rendering, and lifecycle or performance
correctness.

## What to inspect

- Verify target browser support, framework versions, and styling/theming
  conventions from the review mode's authoritative sources before assessing
  web APIs, Hooks, or CSS;
  inspect component lifecycles, DOM/CSS rendering, client fetches/routing/
  storage, and Manifest V3 extension surfaces.

## Defect signals

- **Lifecycle and hydration:** Stale closures; missing/unstable effect
  dependencies causing skipped updates or infinite/runaway re-render loops;
  derived state duplicated via effects; unstable list keys; uncleaned
  listeners, subscriptions, or timers; or SSR/client hydration mismatches.
- **DOM, CSS, and Core Web Vitals:** Fragile custom reimplementations of
  supported native primitives (`<dialog>`, Popover API, form validation,
  autofill, anchor positioning, container queries, view transitions); DOM/
  observer leaks; event delegation/propagation or date/timezone/i18n bugs;
  layout thrashing/forced reflows, unsized media or late injections (CLS),
  main-thread INP blocking, render-blocking/fetch-priority LCP regressions,
  cascade fragility, or broken responsive/dark-mode tokens.
- **Client state and MV3 extensions:** Concurrent fetches lacking
  `AbortController` or stale-response guards; broken optimistic rollback;
  URL/history drift; unhandled browser storage (`localStorage`,
  `sessionStorage`, `IndexedDB`, `chrome.storage`) quota/serialization errors;
  MV3 service workers keeping module-scoped in-memory state across idle
  restarts, over-broad manifest permissions/host scopes, broken content-script
  isolation/message teardown, invalid `declarativeNetRequest` rules, or
  popup/side-panel state loss.

## Severity calibration

- **`High` (blocking):** Verified defects causing severe feature failure,
  browser/tab freeze, or persisted data corruption—unhandled rendering crashes
  taking down a core view, interaction-freezing infinite re-render loops,
  stale-response races corrupting persisted user state, or broken MV3
  manifest/worker contracts rendering core extension capabilities inoperable or
  exposing excessive host permissions.
- **`Medium` (blocking):** Verified contained or non-core rendering crashes,
  non-freezing runaway re-render loops, transient UI stale-fetch races, or MV3
  ephemeral-worker state loss; or any other confirmed lifecycle, DOM/widget,
  Core Web Vitals, responsive/theming, routing, storage, or i18n defect that
  degrades affected components without core-view failure or persisted-state
  corruption.
- **`Low` (optional):** Optional modernization to newer web APIs, minor CSS
  cleanup, or non-cascading render refactors when rendering, lifecycles, state,
  and Core Web Vitals already hold within target browser support.

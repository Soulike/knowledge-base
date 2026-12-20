# Frontend web checklist

Evaluate browser, DOM, CSS, UI framework, and Chrome Extension engineering so
client-side web code uses modern platform capabilities cleanly, renders
predictably, and avoids lifecycle or performance defects.

## What to inspect

- **Target browser, framework, and styling baselines:** Verify target browser
  support, framework versions, and styling/theming conventions from the target
  repository before assessing modern versus legacy web platform APIs,
  framework Hooks, or CSS features.
- **Component lifecycle, Hooks, and hydration:** Inspect component state
  ownership, effect dependency lists and cleanup functions, list identity keys,
  memoization/callback stability, and server-to-client hydration boundaries.
- **HTML, DOM, and web platform APIs:** Inspect markup semantics, native
  platform primitives (`<dialog>`, Popover API, form constraint validation,
  autofill attributes, anchor positioning, container queries, view
  transitions), DOM event delegation/propagation, and date/timezone or
  internationalization usage.
- **CSS, theming, and rendering performance (Core Web Vitals):** Inspect
  DOM read/write interleaving, media sizing and dynamic layout injections
  (CLS), main-thread interaction work (INP), render-blocking assets and fetch
  priority (LCP), CSS specificity/cascade boundaries, responsive breakpoints,
  and dark-mode/theming tokens.
- **Client-side data, state, routing, and storage:** Inspect asynchronous fetch
  lifecycles, optimistic updates and rollback paths, URL/history
  synchronization, and browser storage (`localStorage`, `sessionStorage`,
  `IndexedDB`, `chrome.storage`) quota and serialization boundaries.
- **Chrome Extensions (Manifest V3):** Inspect `manifest.json` permissions and
  host scopes, ephemeral service-worker state and restart lifecycles,
  content-script isolation, message-passing lifecycles, `declarativeNetRequest`
  rules, side panel/popup state, and `chrome.*` API constraints.

## Defect signals

- Stale closures, missing or unstable effect dependencies causing skipped
  updates or infinite/cascading re-render loops, derived state duplicated from
  props or source state via effects, unstable list keys, uncleaned event
  listeners, subscriptions, or timers, and SSR/client hydration mismatches.
- Fragile custom reimplementations of native HTML/DOM primitives supported by
  target browsers, DOM node or observer leaks, broken event delegation or
  propagation stops, and date/timezone or locale/i18n formatting/parsing
  errors.
- Layout thrashing or forced synchronous reflows inside loops/handlers,
  unsized images or late DOM injections causing CLS, heavy synchronous
  main-thread work degrading INP, render-blocking resources or missing fetch
  priority degrading LCP, brittle cascade/specificity overrides, or broken
  responsive and dark-mode/theming tokens.
- Concurrent client fetches missing `AbortController` or stale-response guards
  (allowing out-of-order responses to overwrite newer state), optimistic
  updates that fail to roll back cleanly on error, history/URL state drifting
  from rendered state, or unhandled browser storage quota/serialization
  exceptions.
- MV3 service workers relying on module-scoped in-memory state across idle
  restarts, over-broad manifest permissions or host scopes, broken
  content-script isolation or message-channel teardown, invalid
  `declarativeNetRequest` constraints, or popup/side-panel state loss on
  lifecycle transitions.

## Severity calibration

- **`High` (blocking):** Verified frontend defects causing severe feature
  failure, browser/tab freeze, or client/persisted data corruption—such as
  unhandled rendering crashes taking down a core view, infinite re-render loops
  freezing interaction, stale-response data races overwriting or corrupting
  persisted user state, or broken MV3 manifest/service-worker contracts
  rendering core extension capabilities inoperable or exposing excessive host
  permissions.
- **`Medium` (blocking):** Verified rendering crashes, infinite or runaway
  re-render loops, stale-response fetch races, or MV3 ephemeral-worker
  in-memory state defects; stale closures, missing effect cleanup/resource
  leaks, hydration mismatches, or unstable keys corrupting component state;
  broken optimistic rollback, URL/history desynchronization, or unhandled
  storage quota/serialization errors; concrete Core Web Vitals (CLS, INP, LCP),
  layout-thrashing, or responsive/dark-mode token regressions; date/timezone,
  i18n, or event-propagation bugs; or brittle custom DOM widgets failing where
  supported native platform primitives apply.
- **`Low` (optional):** Optional modernization to newer web APIs or minor CSS
  refactoring and non-cascading render cleanups when current behavior renders
  correctly within target browser support and introduces no lifecycle, state,
  or measurable Core Web Vitals defect.

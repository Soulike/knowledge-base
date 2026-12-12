# Frontend web checklist

Evaluate browser, DOM, CSS, UI framework, and Chrome Extension engineering so
client-side web code uses modern platform capabilities cleanly, renders
predictably, and avoids lifecycle or performance defects.

## Focus areas

- **UI framework components and Hooks:** Catch stale closures, missing or
  unstable effect dependencies, unnecessary or infinite re-render loops,
  derived state duplicated from props/source state, unstable list keys,
  uncleaned event listeners/subscriptions/timers, and hydration mismatches.
- **HTML, DOM, and modern web platform APIs:** Prefer standard HTML/DOM
  primitives (native `<dialog>`, Popover API, form constraint validation,
  autofill attributes, anchor positioning, container queries, view transitions)
  over fragile custom reimplementations. Check DOM lifecycle leaks, event
  delegation/propagation bugs, and date/timezone or internationalization API
  misuse.
- **CSS and rendering performance (Core Web Vitals):** Identify layout
  thrashing, forced synchronous reflows, cumulative layout shift (CLS) from
  unsized media or late injections, main-thread blocking impacting INP,
  render-blocking assets or missing fetch priority impacting LCP,
  specificity/cascade fragility, and broken responsive or dark-mode/theming
  tokens.
- **Client-side data, state, and routing:** Check race conditions in client
  fetches (missing abort/stale-response guards), broken optimistic update
  rollback, history/URL state desynchronization, and browser storage quota or
  serialization edge cases.
- **Chrome Extensions (Manifest V3):** Verify manifest permissions and host
  scopes, ephemeral service-worker lifecycle assumptions (no relied-upon
  in-memory state across restarts), content-script isolation, message-passing
  lifecycle, `declarativeNetRequest`, side panel/popup state, and `chrome.*`
  API constraints.

## Evidence and verification bar

- Trace every framework, DOM, CSS, or extension defect to a concrete browser
  lifecycle step, render cycle, layout behavior, or API constraint shown in the
  changed component or stylesheet.
- Confirm target browser/framework versions and styling conventions from the
  target repository before flagging newer or legacy web APIs.

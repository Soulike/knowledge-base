# Testing web user interfaces through accessible semantics

## Scope

This document defines semantic query priority for automated web UI component and
browser tests, the dual behavioral and accessibility protection those queries
provide, and the evidence limits of headless or accessibility-tree tests
relative to visual layout, keyboard navigation, and assistive-technology checks.

## When to update

Update when W3C accessibility specs, browser or headless-DOM accessibility-tree
engines, or Testing Library and Playwright query guidance change semantic query
priority, exposed role/name/state guarantees, or UI test evidence limits.

## Query and interact through user-perceivable semantics

Prefer queries matching user and assistive-technology perception per
[Testing Library query priority](https://testing-library.com/docs/queries/about/#priority)
and [Playwright locators](https://playwright.dev/docs/locators), grounded in
computed [WAI-ARIA 1.2](https://www.w3.org/TR/wai-aria-1.2/) roles and
[AccName 1.2](https://www.w3.org/TR/accname-1.2/):

1. **Role + accessible name or label:** Default for interactive controls,
   landmarks, headings, inputs, and live regions (`role="status"`,
   `role="alert"`).
2. **Visible text, `alt` text, or placeholder:** Non-interactive copy or plain
   feedback lacking a distinguishing role/name, informative images (`alt`), or
   placeholders only when no proper label exists.
3. **Explicit test hooks (last resort):** Dedicated test IDs only for elements
   with no stable user-perceivable semantic (dynamic formatted values,
   non-landmark structural containers). **Trap:** before adding a test hook to
   an interactive control, verify the missing role or accessible name is not an
   accessibility defect in the UI.

Avoid DOM hierarchy, tag nesting, `nth-child`, and CSS styling classes.

## Verify both behavior and exposed accessibility

Querying by role/name and asserting standard exposed states (`aria-current`,
`aria-disabled`, `aria-expanded`, `aria-invalid`, checked/selected, live
regions) gives one test dual protection: it survives harmless DOM wrapper,
nesting, and styling refactors while failing immediately on missing accessible
names, non-semantic interactive elements lacking roles, or omitted state
updates—defects structural CSS selectors silently pass.

## Recognize what semantic tests do not prove

Headless-DOM and accessibility-tree tests establish DOM presence, computed
native/ARIA roles, accessible names/labels, semantic state transitions, and
triggered application logic. They do **not** establish:

- **Visual presentation and layout resilience:** Visibility, color contrast,
  typography scaling, responsive reflow, truncation, clipping, or overlap (needs
  a real rendering engine and visual/geometry checks).
- **Unobscured pointer reachability:** Programmatic clicks and runner
  auto-scroll in headless/simulated DOMs can activate clipped, zero-sized, or
  sticky-bar/overlay-covered controls.
- **Keyboard and assistive-technology behavior:** Tree lookup/click does not
  verify logical `Tab` focus order, focus visibility, absence of keyboard traps,
  or actual screen-reader announcements (needs keyboard-driven browser and
  assistive-technology checks).

Report semantic or component tests as evidence for behavior and exposed
accessible semantics; rendered and assistive-technology outcomes need separate
checks.

## Example: semantic queries versus structural hooks

In a paginated view with page-size selection and delete confirmation:

- **Structural hooks:** Clicking `.pagination-item-2`, `.select-dropdown`, and
  `.popconfirm-primary-btn` and asserting `.pagination-item-active` breaks on
  wrapper-class or listener-node moves yet passes without `aria-label` or
  `aria-current`.
- **Accessible semantics:** Activating `button` `"Page 2"`, `combobox`
  `"Page Size"`, and `button` `"OK"`, then asserting `aria-current="page"` and
  updated items, protects behavior and exposed semantics—leaving clipping and
  `Tab` focus order to real-browser checks.

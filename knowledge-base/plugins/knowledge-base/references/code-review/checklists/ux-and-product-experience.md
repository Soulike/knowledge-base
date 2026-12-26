# UX and product experience checklist

Evaluate how people perceive, navigate, understand, and recover within scoped
user-facing surfaces—Web, mobile, desktop, or CLI/TUI—so flows stay usable,
accessible, and clear.

## What to inspect

- Walk end-to-end user tasks across in-scope screens, dialogs, forms, and
  CLI/TUI prompts, tracing WCAG keyboard/focus/assistive-technology and
  constrained-terminal operability, operational states, error/recovery
  diagnostics, and terminology/unit/locale consistency across adjacent controls.

## Defect signals

- **Flow friction and unsafe actions:** Task dead ends lacking escape or
  recovery, ambiguous controls, hidden prerequisites, risky defaults,
  unconfirmed/unrecoverable destructive actions, or blocking cognitive load.
- **Accessibility barriers:** Keyboard-inoperable controls, broken tab order,
  focus traps or lost focus after modal/drawer/popover dismissal, missing
  visible focus indicators, unlabeled controls or invalid ARIA, unannounced
  async status/errors, color-only signaling, insufficient contrast or ignored
  reduced motion, or CLI/TUI breaking in non-color, narrow-width, or
  screen-reader terminals.
- **Feedback, diagnostics, and copy:** Swallowed failures, missing empty/
  loading/partial-progress/stale-offline/permission-denied states, misleading
  success while pending/failed, raw stack traces or vague errors lacking cause
  and next recovery step, contradictory terminology, misleading labels hiding
  side effects, or inconsistent units/locales/formatting.

## Severity calibration

- **`High` (blocking):** Verified UX or accessibility defects causing
  irreversible user harm (e.g., unconfirmed, unrecoverable destructive actions
  easily triggered or disguised behind misleading labels) or total
  inoperability of a primary user flow for general, keyboard-only, or
  assistive-technology users.
- **`Medium` (blocking):** Verified bounded or recoverable destructive actions
  lacking confirmation/undo, localized or secondary-flow task dead ends, hidden
  prerequisites, concrete WCAG or constrained-terminal barriers impairing
  rather than totally blocking a primary flow, swallowed failure feedback or
  misleading states, unactionable error diagnostics, or contradictory
  labeling/formatting across adjacent controls.
- **`Low` (optional):** Subjective visual polish, brand-style preferences, or
  optional copy refinements when task completion, recovery clarity,
  consistency, and WCAG accessibility already hold.

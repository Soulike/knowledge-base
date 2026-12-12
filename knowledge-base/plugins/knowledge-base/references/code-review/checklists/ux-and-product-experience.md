# UX and product experience checklist

Evaluate how real people perceive, navigate, understand, and recover within
changed user-facing surfaces—whether Web, mobile, desktop, or CLI/TUI—so
interaction flows remain usable, accessible, and clear.

## Focus areas

- **Task flows, discoverability, and friction:** Trace end-to-end user tasks
  across changed screens, dialogs, forms, or CLI/TUI prompts. Spot dead ends,
  ambiguous controls, hidden prerequisites, surprising defaults, missing
  confirmation or undo for destructive actions, and unnecessary cognitive load.
- **Accessibility and inclusive interaction (WCAG):** Check keyboard-only
  operability, logical tab order, focus restoration after modal/drawer/popover
  dismissal, visible focus indicators, accessible names/roles/labels,
  live-region status and error announcements, color-independent state
  signaling, contrast/reduced-motion respect, and CLI/TUI usability under
  non-color, narrow-width, or screen-reader terminals.
- **States and feedback clarity:** Verify empty, loading, partial-progress,
  stale/offline, permission-denied, and success states so users always know
  what happened and what remains in progress.
- **User-facing errors and recovery guidance:** Inspect error text, validation
  messages, and CLI failure diagnostics for plain language, specific cause, and
  a concrete next recovery action—avoiding raw stack traces, internal codes, or
  vague failures that strand the user.
- **Consistency and copy precision:** Flag contradictory terminology across
  adjacent controls, misleading button labels that hide side effects, or
  inconsistent formatting/units/locales presented to users.

## Evidence and verification bar

- Anchor every UX or accessibility finding to a concrete user task step,
  interaction state, or assistive-technology failure visible in the diff
  (such as an unlabeled interactive control, trapped or lost focus, silent
  failure state, or misleading error message).
- Distinguish genuine usability or WCAG barriers from subjective visual polish
  or brand-style preferences.

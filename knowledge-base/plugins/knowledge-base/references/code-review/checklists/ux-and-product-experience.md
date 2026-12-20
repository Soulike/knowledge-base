# UX and product experience checklist

Evaluate how real people perceive, navigate, understand, and recover within
changed user-facing surfaces—whether Web, mobile, desktop, or CLI/TUI—so
interaction flows remain usable, accessible, and clear.

## What to inspect

- **End-to-end task journeys and safety:** Walk complete user tasks across
  changed screens, dialogs, forms, and CLI/TUI prompts—covering entry points,
  prerequisites, defaults, destructive actions, and escape or recovery paths.
- **Keyboard and assistive-technology accessibility (WCAG):** Trace
  keyboard-only operability, focus flow across overlays and dismissals,
  accessible semantics and announcements, visual and motion accessibility
  constraints, and constrained-terminal CLI/TUI rendering.
- **Interaction states and operational feedback:** Inspect empty, loading,
  partial-progress, stale/offline, permission-denied, failure, and success
  states across changed views and command outputs.
- **User-facing error and recovery diagnostics:** Inspect error text, inline
  validation messages, and CLI failure diagnostics for plain-language cause
  and actionable recovery guidance.
- **Terminology, labeling, and formatting consistency:** Compare labels,
  action verbs, units, locales, and status vocabulary across adjacent controls
  and related surfaces.

## Defect signals

- Task dead ends with no escape or recovery path, ambiguous controls, hidden
  prerequisites, surprising or risky defaults, unconfirmed or unrecoverable
  destructive actions, or unnecessary cognitive load blocking task completion.
- Interactive elements unreachable or inoperable via keyboard, broken tab order,
  focus traps or missing focus restoration after modal/drawer/popover
  dismissal, missing visible focus indicators, unlabeled interactive controls
  or invalid ARIA roles, unannounced async errors/status changes via live
  regions, color-only state signaling, insufficient contrast or ignored
  reduced-motion preferences, or CLI/TUI output breaking under non-color,
  narrow-width, or screen-reader terminals.
- Swallowed failures, missing loading/empty/partial-progress/stale-offline/
  permission-denied states, or success indicators displayed while work failed
  or remains pending.
- User-facing errors exposing raw stack traces, cryptic internal codes, or
  vague messages lacking specific cause and a concrete next recovery action.
- Contradictory terminology across adjacent controls, misleading button or
  command labels hiding side effects, or inconsistent units, locales, or
  formatting shown to users.

## Severity calibration

- **`High` (blocking):** UX or accessibility defects causing irreversible user
  harm (such as unconfirmed, unrecoverable destructive actions triggered easily
  or disguised behind misleading labels) or total inoperability of a primary
  user flow for general, keyboard-only, or assistive-technology users.
- **`Medium` (blocking):** Task dead ends or hidden prerequisites that strand
  users; unconfirmed or unrecoverable destructive actions; concrete WCAG
  keyboard, focus, semantic-labeling, live-region, contrast, reduced-motion,
  color-only, or constrained-terminal CLI/TUI blockers; swallowed failure
  feedback or missing operational states that misrepresent progress or outcome;
  raw stack traces or unactionable error diagnostics; or misleading labels and
  contradictory terminology or formatting across adjacent controls.
- **`Low` (optional):** Subjective visual polish, brand-style preferences, or
  optional copy refinements when task completion, recovery clarity,
  consistency, and WCAG accessibility are already intact.

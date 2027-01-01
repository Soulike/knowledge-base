# Baseline accessibility for web interfaces

## Scope

This document defines baseline web accessibility invariants, WCAG 2.2
thresholds and exceptions, semantic-control traps, and verification boundaries
for web interfaces, plus how accessible semantics relate to Agent browser
automation.

## When to update

Update when W3C web accessibility standards, ARIA authoring guidance, or
evidence from browsers, assistive technologies, or Agent automation tools
changes these thresholds, exceptions, traps, or verification boundaries.

## Scope conformance to complete task paths

Select the project's conformance target from the
[WCAG 2.2 Recommendation](https://www.w3.org/TR/WCAG22/); the decisions below
are frequent starting points, never an exhaustive checklist. Conformance applies
to full pages and
[complete processes](https://www.w3.org/TR/WCAG22/#conformance-reqs)—including
steps outside an individual component. Evaluate continuously as structure and
interaction evolve, and involve disabled users when barrier consequences matter
([W3C involving users](https://www.w3.org/WAI/test-evaluate/involving-users/)):
standards checks miss real barriers, while individual participants add evidence
without representing every person with the same disability.

## Prefer native HTML semantics and complete custom widgets

- **Native structure and controls:** Use native HTML matching purpose (links for
  navigation, buttons for actions, labelled inputs for entered data), declare
  page `lang`, organize with headings, lists, and landmarks, and provide a way
  to bypass repeated navigation ([Bypass Blocks](https://www.w3.org/TR/WCAG22/#bypass-blocks)
  does not prescribe a skip link specifically).
- **Text alternatives and naming:** Match image `alt` to context—conveyed
  information for informative images, action name for image controls, and empty
  `alt=""` for purely decorative images
  ([Non-text Content](https://www.w3.org/TR/WCAG22/#non-text-content)). Keep a
  control's visible wording inside its accessible name
  ([Label in Name](https://www.w3.org/TR/WCAG22/#label-in-name)).
- **ARIA widget trap:** An ARIA role alone adds neither keyboard operability nor
  state transitions. When a native control cannot serve, implement role, name,
  state, and keyboard behavior together per the
  [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/practices/read-me-first/)
  and verify the live interaction.

## Connect inputs, errors, status updates, and focus

- **Labels and errors:** Give every input a visible, programmatically associated
  label, disclose required formats or constraints before submission, identify
  automatically detected errors in text linked to the affected input, and offer
  known correction suggestions **except** when doing so jeopardizes security or
  the content's purpose
  ([Error Suggestion](https://www.w3.org/TR/WCAG22/#error-suggestion)).
- **Dynamic feedback and focus traps:** Expose important non-focus-moving UI
  updates programmatically
  ([Status Messages](https://www.w3.org/TR/WCAG22/#status-messages)). For
  focus-changing widgets such as
  [modal dialogs](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/), plan
  explicit focus entry, containment, and return, keeping visible state and
  assistive-technology-exposed state consistent.

## Meet keyboard, pointer, contrast, and display thresholds

- **Keyboard and focus:** Every task must operate via keyboard without specific
  keystroke timing, **except** where the underlying function depends on the
  movement path rather than endpoints (such as freehand drawing)—remaining task
  steps still require keyboard access
  ([Keyboard](https://www.w3.org/TR/WCAG22/#keyboard)). Verify four distinct
  focus invariants: [No Keyboard Trap](https://www.w3.org/TR/WCAG22/#no-keyboard-trap),
  [Focus Order](https://www.w3.org/TR/WCAG22/#focus-order),
  [Focus Visible](https://www.w3.org/TR/WCAG22/#focus-visible), and
  [Focus Not Obscured (Minimum)](https://www.w3.org/TR/WCAG22/#focus-not-obscured-minimum)
  (sticky bars, dialogs, and overlays must never completely cover the focused
  control).
- **Pointer target size:** Meet the `24×24 CSS px` floor for pointer controls
  (especially in dense toolbars or lists), applying the stated spacing, inline,
  equivalent, user-agent, and essential exceptions in
  [Target Size (Minimum)](https://www.w3.org/TR/WCAG22/#target-size-minimum).
- **Color and contrast:** Never use color alone to convey an error, selection,
  or state. Meet [Contrast (Minimum)](https://www.w3.org/TR/WCAG22/#contrast-minimum)
  at **4.5:1** for ordinary text and **3:1** for large text, plus **3:1**
  [Non-text Contrast](https://www.w3.org/TR/WCAG22/#non-text-contrast) for
  required visual information in UI controls and graphics (each with stated
  exceptions).
- **Independent display criteria:** [Resize Text](https://www.w3.org/TR/WCAG22/#resize-text)
  (up to 200%), [Reflow](https://www.w3.org/TR/WCAG22/#reflow) (320 / 256 CSS px
  equivalents), [Orientation](https://www.w3.org/TR/WCAG22/#orientation), and
  [Text Spacing](https://www.w3.org/TR/WCAG22/#text-spacing) overrides are
  separate outcomes—one narrow screenshot or browser text-size setting cannot
  establish them; apply
  [Web layout mapping](content-resilient-layouts.md#apply-the-display-criteria-separately)
  for exact conditions, exceptions, and browser mechanisms.

## Separate semantic automation benefit from conformance

Accessible roles, names, labels, and states also help browser Agents locate and
operate controls through semantic channels such as
[Playwright role and label locators](https://playwright.dev/docs/locators) and
[Playwright MCP](https://github.com/microsoft/playwright-mcp) accessibility
snapshots. Treat that benefit strictly as an inference about those automation
channels—never as a WCAG requirement or a guarantee that an Agent can complete
the task.

## Verify the rendered task path

Markup inspection alone does not establish accessibility. Exercise rendered task
paths across keyboard focus, text enlargement and reflow, form errors, dynamic
status feedback, and relevant assistive technology, and record the supported
browser, input, and assistive-technology paths, actual observations, and
coverage gaps.

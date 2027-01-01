# Interaction clarity in user interfaces

## Scope

This document explains how to make choices, available actions, and the path
through an interface understandable from the user's task. It covers meaningful
alternatives, recognizable action labels, perceivable controls, input
expectations, and feedback so people can proceed without guessing how the
interface works. It applies to user interfaces and multi-step flows without
prescribing a platform, widget, or visual style.

## When to update

Update when evidence changes how user expectations, choice effort, action
naming, control recognition, input interpretation, flow orientation, action
feedback, and task-based observation contribute to an understandable
interaction path.

## Design for first-pass recognition and orientation

At each step, users must recognize available actions, distinguish them from
inert content, anticipate their effect, and tell whether input was accepted;
showing the right facts still fails when people must guess how to act.

- **Satisficing trap:** Users typically take the first plausible route rather
  than comparing every option, and can finish a task while misunderstanding the
  interface. Eventual completion after guessing, backtracking, or habitual
  workarounds does not prove the path is clear.
- **Flow orientation:** After every transition, confirm advancement and make
  current place and available next steps recognizable without introducing
  unexplained categories; provide a clear path back whenever revisiting an
  earlier choice is part of the task.
- **Deliberation boundary:** Remove interpretation that serves only the
  interface while preserving explanation, risk disclosure, and confirmation for
  consequential choices. Time spent on a necessary decision is not a usability
  defect merely because it is measurable.

## Name actions and frame answerable choices

- **Predictive labels:** Name actions by user-recognizable destination or
  effect, disambiguating similar controls with different consequences (such as
  whether proceeding saves entered data). Avoid clever names, internal jargon,
  and unexplained abbreviations; keep terms for the same action and object
  consistent across the flow; verify domain wording with task-familiar
  outsiders.
- **Answerable branches:** Base choices on facts users know at the decision
  point rather than internal categories where one user fits multiple options
  (for example, asking which support contract covers a device—and how to
  identify it—rather than "personal" vs. "business" when a personal device is
  used for work). Make destinations predictable and wrong-turn recovery
  recognizable.
- **Step-count tradeoff:** Judge flows by per-choice uncertainty alongside step
  count. Several clear steps beat one crowded screen of irrelevant comparisons,
  whereas repeated use, slow transitions, costly wrong turns, or irreversible
  outcomes raise the value of fewer steps or earlier clarification. Disclose
  branch-specific questions when relevant without concealing material terms or
  consequences before commitment.

## Make actions recognizable and operable

Distinguish interactive controls from inert content through visual treatment,
placement, and available state (a label alone cannot rescue an inert-looking
control), backed by platform semantic elements and accessible names across
supported keyboard, touch, and assistive-technology paths. Never rely on hover
or color alone to reveal a necessary action.

Reuse familiar patterns when they fit, verifying comprehension in the composed
context rather than assuming familiarity reads clearly. Depart only when the
alternative is self-explanatory or earns its learning cost; targeted
inconsistency is justified when it removes a material ambiguity.

## Clarify inputs, validation timing, and feedback

- **Labels and identification:** Give inputs short, visible user-language labels
  and disclose required formats or restrictions before avoidable errors; never
  use placeholder text as a label or hint. When the system needs an internal
  identifier users know by name, let them pick from distinguishing context (such
  as similarly named teams) with apparent accepted selection—while preserving
  free-text entry whenever genuinely accepted rather than forcing selection for
  consistency.
- **State and delayed actions:** Surface unrecognized or unselected values
  before users proceed as though accepted. For delayed operations, distinguish
  acceptance from completion and show when the next action is available; never
  imply completion while pending.
- **Validation timing:** Match timing to correctability—state known constraints
  up front, let users finish an answer before enforcing whole-answer rules,
  attach rejected-submission errors where affected inputs can be found and
  corrected, and retain usable answers rather than forcing reconstruction.
  Submit-time form validation is not a universal rule for delayed or multi-step
  operations.
- **Consequential feedback:** Keep multi-step or delayed feedback attached to
  the affected work until users can understand and act; distinguish completed,
  failed, pending, and unconfirmed parts; match notification interruption and
  persistence to consequence rather than funneling every failure into identical
  transient notices.
- **Point-of-decision help:** For genuinely unfamiliar or complex steps, pair
  clear labels and structure with brief, specific help at the decision point
  across supported interaction paths, ahead of avoidable errors and with
  material consequences visible. Cut generic instructions repeating clear
  labels; extra prose never repairs a confusing label or unexpressed input rule.

## Validation and evidence boundaries

Screenshots and author inspection expose visual defects, yet cannot establish
that people can proceed through an interaction. Validating an interaction path
requires uncoached, realistic goals across every supported input and
assistive-technology path—observing first plausible choices, option
discrimination, operability recognition, effect prediction, accepted input,
post-transition orientation, delayed-state comprehension, and recovery cost.
Uncertainty, guesses, attempts to act on inert content, wrong turns, and late
corrections locate avoidable ambiguity without prescribing a widget or step
count.

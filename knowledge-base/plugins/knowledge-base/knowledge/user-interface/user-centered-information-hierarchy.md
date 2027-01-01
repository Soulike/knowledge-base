# User-centered information hierarchy

## Scope

This document explains how to select, relate, and emphasize information so a
user interface supports the user's current task, question, or decision through a
coherent visual and semantic hierarchy.

## When to update

Update when evidence changes how user tasks, context boundaries, causal
framing, reading and scanning behavior, visual and semantic hierarchy,
progressive disclosure, or task-based validation interact within this scope.

## Select minimum complete task context

Derive visible facts from the user's current target, context, and decision—never
from field availability in an API response, domain object, manifest, execution
plan, or diagnostic record. A fact belongs on the surface when it alters
understanding of the target object, action, or state; a cause, consequence, or
required side effect; authorization, permissions, risk, or recovery;
disambiguating identity; or an available or required next action.

- **Minimal-complete visibility gate:** Minimal never means vague—preserve
  disambiguating identity, current state, and action consequences. Keep required
  consequences, dependencies, permissions, warnings, and recovery conditions
  visible whenever they affect consent, risk, or the outcome of proceeding. Move
  diagnostics, provenance, and internal execution ordering to secondary surfaces
  or progressive disclosure only when they do not change interpretation or
  choice, using predictive labels so users can tell whether opening serves their
  task.
- **Direct cause-and-consequence framing:** When an action triggers secondary
  installations, mutations, permission grants, or persistent side effects, state
  cause, affected objects, and consequence in user language rather than an
  unexplained flat list or internal execution sequence (for example, state that
  installing the selected item also installs its listed dependencies, present
  requested permissions separately, and keep cache state, plan IDs, and
  execution order secondary).

## Establish hierarchy before styling

Rank by task role—surface purpose, decision-changing conditions or consequences,
required related objects, and supporting identity or diagnostics—before choosing
typography, color, borders, icons, or containers; task context sets the order.
Express structure first through proximity, alignment, whitespace, and reading
order: headings must reveal their content, distinguish levels visually, sit
closer to what they introduce than to preceding content, and never span
unrelated areas.

- **Visual-channel traps:** Uniform cards, borders, badges, headings, or strong
  type and color flatten hierarchy by eliminating signal. Establish message,
  grouping, and typographic hierarchy before adding color; assign channels
  consistent roles and use strong treatments sparingly. Icons reinforce
  recognition without replacing necessary labels; muted metadata must retain
  required readability and contrast; reduce competing animation, promotions, and
  decoration; never make color, shape, size, location, or icons the sole carrier
  of required meaning.

## Support scanning, deliberate reading, and purposeful copy

Match presentation to expected reading mode—task-oriented scanning (seeking
goal-matching words and regions while skipping the rest) versus sustained
reading of long-form articles—verifying what users actually notice rather than
assuming everything or nothing is read closely. Use recognizable region labels
and familiar layout conventions when they fit the audience and device context,
making departures unmistakable. Break dense prose at topic boundaries, use lists
for parallel comparisons, and highlight only a few discriminating terms (uniform
highlighting destroys scannability, and scannability never justifies dropping
decision-critical detail).

Cut empty greetings, promotional filler, and announcements of already-visible
content, replacing praise with decision-useful facts. Never substitute a
word-count quota for user need: keep time estimates, eligibility conditions,
material consequences, and alternative routes adjacent to and ahead of the
choice they inform, judging long-form explanations by reading purpose rather
than task-surface limits.

## Preserve semantic parity outside visual presentation

Visual and semantic hierarchy are separate contracts that must convey the same
relationships, states, and consequences via headings, lists, groups, labels,
descriptions, and logical reading and focus order—making every visually conveyed
relationship or distinction programmatically determinable or available in text.

## Validation and evidence boundaries

Screenshots and author inspection expose appearance defects, yet cannot
establish that users can find, understand, or act on the hierarchy. Validating
hierarchy requires uncoached, realistic tasks targeting competing failure modes
(over-exposed implementation fields, actions carrying side effects or
permissions, uniform emphasis, and safe-disclosure versus mandatory-visibility
cases, alongside an ordinary control) to confirm first-scan noticeability and
accurate identification of purpose, state, consequences, permissions or risks,
and next action without reconstructing the implementation model.

Verify the composed surface under realistic content, constrained width,
supported themes, text enlargement, keyboard navigation, and relevant assistive
technology (readable muted metadata, genuine emphasis contrast, logical reading
and focus order, and non-color/non-icon distinctions). Record the environments,
participants or reviewers, tasks, and observed decisions backing any validation
claim.

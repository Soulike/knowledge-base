# Resilient interface layouts

## Scope

This document explains how user interfaces preserve usable layout and access to
required information and actions as valid content, available rendering space,
and supported user text preferences vary. It supplies a cross-platform model
for designing, implementing, diagnosing, testing, and reviewing those outcomes.

## When to update

Update when evidence changes how content and text presentation determine space
requirements, how available space constrains an interface, or how presentation
choices and observations establish continued information access and operation.

## Treat content, space, and text presentation as joint state

- **Content envelope vs. data contract:** Data contracts define admitted values
  and cardinalities, never rendered dimensions. Character count cannot establish
  text width: fonts, glyphs, casing, spacing, wrapping opportunities, and
  localization (which changes both width and height, with no single script
  always widest) govern space needed. Derive an envelope spanning ordinary
  controls and adverse valid cases—long labels, unbroken identifiers or paths,
  localized or mixed-script text, supported text directions, ordinary and large
  valid collections, plus competing icons, indicators, actions, padding, and
  indentation. **Hard boundary:** layout repairs accommodate the accepted
  contract; shortening that contract requires a separate product decision.
- **Independent space axes:** Use the actual space available to the window or
  owning surface—never device names or physical screen dimensions, because
  windowing, multitasking, surrounding chrome, and overlays reduce usable area.
  Width and height constrain independently: a wide, short window fails
  differently from a narrow, tall one.
- **User text preferences as layout inputs:** Honor supported text-size, font,
  and spacing settings while keeping content readable and controls operable.
  Text can grow without its container growing by the same factor, and platform
  scaling can vary across text styles; validate rendered output rather than
  assuming one uniform multiplier.
- **Joint-state failure trap:** Conditions that pass individually fail together
  (such as many long labels in a large list, or a short window paired with
  enlarged text hiding an input or action). Select reachable combinations that
  challenge distinct assumptions alongside an ordinary control—omitting
  redundant exhaustive products—by applying
  [fault-revealing scenario selection](../software-testing/test-effectiveness.md#select-fault-revealing-scenarios).

## Adapt the whole surface and preserve the task

Exercise layout transitions—window resize, orientation or text-setting changes,
and opening constrained panels during a task—as well as their endpoints,
preserving reachable capabilities, input, selection, focus, and task progress.

Trace space from the owning surface through containers, rows or tracks,
interactive controls and adjacent actions, text containers, and rendered
content, applying only the sizing, placement, and overflow constraints each
wrapper's role requires. **Composed-surface traps:** a shortened label does not
establish that its menu, indentation, icons, and actions fit; a reasonably sized
panel can still sit beyond an available edge; fixed or persistent regions can
starve the rest of the task surface.

Choose wrapping, restructuring, resizing, truncation, or deliberate scrolling
from the user's task. Wrap or expand explanatory text needed before an action;
shorten compact labels only when items remain distinguishable (identical visible
prefixes make contained lists unusable) and full values remain inspectable when
needed.

Select large-collection treatments by user task:

- **Consequence check before acting:** bounded preview with an accurate total
  and a direct route to the complete set.
- **Browsing the full set:** deliberate scrolling, pagination, or
  virtualization. Growth alone does not require virtualization, and scrolling
  does not restore context pushed off-screen; decide which regions may grow or
  scroll so task-critical warnings, permissions, relationships, recovery info,
  and actions remain accessible.
- **Locating, comparing, or selecting:** grouping, filtering, or search.
- **Summary-driven decision:** an aggregate preserving access to underlying
  items that remain material.

**Represented-scope invariant:** When a surface promises or users need the
complete collection, keep remaining items discoverable and reachable. When an
aggregate, top-ranked, or policy-filtered view intentionally represents less,
state that scope explicitly so it does not read as the complete underlying set.

**Three separate access outcomes:** Visual containment, programmatic
identification, and human access to a visually shortened value are independent
contracts. Preserving full accessible semantics does not let sighted keyboard or
touch users inspect truncated text; provide an input-appropriate, discoverable
way to reveal essential full values on supported paths.

## Carry the model through design, testing, and review

- **Scope and scenario boundaries:** A design or prototype establishes only the
  behavior it actually represents. Test around layout transitions and
  constrained widths and heights—not only popular device presets—using the
  smallest fault-exposing adverse content or large collection (never a blanket
  large-fixture requirement for every collection), and account for untested
  environments or settings before claiming completion.
- **Independent-oracle and environment boundaries:** Use
  [independent oracles](../software-testing/test-effectiveness.md#use-an-independent-oracle)—a
  chosen style, constraint, or semantic property does not establish that the
  composed interface fits or operates. Semantic and interaction checks prove
  identifiers, totals, ordering, states, disclosure, and routes to promised
  complete sets; font measurement, intrinsic sizing, placement, clipping, and
  scrolling require an environment that actually lays out and renders the target
  interface (the narrowest fault-exposing renderer, plus a composed task when
  application wiring or surrounding chrome participates).
- **Verification traps:**
  - _Bounded views:_ verify total, represented scope, initial bound and
    ordering, route to the promised complete set, and state after expansion,
    filtering, paging, or scrolling.
  - _Constrained surfaces:_ check full bounds, adjacent controls, and actual
    reachability; partial intersection with the visible surface does not prove
    usability.
  - _Overflow metrics:_ interpret against intended presentation policy; a
    deliberately shortened label legitimately has hidden overflow.
  - _Observation channels:_ screenshots establish appearance in one captured
    state; geometry establishes measured containment or placement; actual input
    and result observations establish operation on that path; programmatic
    semantics alone do not establish assistive-technology behavior.
- **Claim discipline:** Record the rendered environment, available dimensions,
  content and text settings, starting state, attempted task, observed result,
  emulation, and untested gaps. Passing the default presentation or one text
  setting supports only that evidence, never all supported presentations,
  settings, or task paths.

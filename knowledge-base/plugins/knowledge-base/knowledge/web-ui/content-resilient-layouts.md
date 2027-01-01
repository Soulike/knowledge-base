# Content-resilient web layouts

## Scope

This document explains the browser, CSS, and accessibility decisions that keep
web layouts and required information and actions usable across valid content,
viewport dimensions, and user text settings. It maps those outcomes to Web
mechanisms, applicable standards, and browser verification.

## When to update

Update when CSS sizing, overflow or text semantics, browser settings and
rendering behavior, HTML disclosure or accessible-name semantics, or Web
accessibility standards and their implementation guidance change these choices
or the evidence needed to verify them.

## Choose browser display and text conditions

Browser layouts must preserve information and control access when valid content,
available space, and text presentation change together; apply the
[cross-platform joint-state model](../user-interface/layout-resilience.md#treat-content-space-and-text-presentation-as-joint-state)
by pairing adverse valid content (such as long filenames or large collections)
with constrained viewports and supported text settings.

Size from CSS viewport width and height—never physical pixels or device
names—covering narrow, wide, tall, and short presentations (desktop windows,
portrait monitors, phones and tablets in both orientations, split and resized
windows). Derive breakpoints from layout needs, test immediately around each
transition, and verify that mid-task resizing and orientation changes preserve
input, selection, focus, and access to the next action.

Treat browser and OS text-scaling mechanisms separately—passing one does not
establish another:

- **Browser default font size:** Shifts the user-agent baseline; author-fixed
  root or text sizes block it. Verify representative text responds.
- **Browser minimum font size:** Enlarges smaller text without scaling all text
  or font-relative container sizes proportionally. Verify text and surrounding
  layout together.
- **Text-only resizing:** Enlarges text via a browser facility while available
  layout space differs from full-page zoom. Exercise directly where supported.
- **Full-page zoom:** Changes both presentation scale and effective CSS layout
  space. Check enlargement, reflow, breakpoints, and composed tasks at actual
  zoom settings.
- **OS text preferences:** Browser and platform support determine whether and
  how OS settings reach Web content; verify on the target environment rather
  than assuming pass-through.

## Preserve the user's text-size baseline

- **User-relative root:** Preserve the root's default font size, use relative
  sizes, and let text-bearing regions wrap or grow. Pinning root font size
  (such as `html { font-size: 16px }`) fixes `rem` so `rem` elsewhere cannot
  restore the user's default
  ([CSS Fonts 3](https://www.w3.org/TR/css-fonts-3/#font-size-prop),
  [CSS Values 4](https://www.w3.org/TR/css-values-4/#font-relative-lengths)).
  Check form-control font inheritance alongside body copy.
- **Minimum-font vs. `rem` trap:** Per
  [CSS Values 4](https://www.w3.org/TR/css-values-4/#font-relative-lengths),
  minimum-font limits apply to _used_ sizes without changing how `rem` or `em`
  resolve on container properties, so a fixed `rem` height container can still
  clip enlarged text. Use content-driven heights or an intentional usable
  scrolling region.
- **Fluid typography traps:** Pure viewport units counteract zoom
  ([WCAG F94](https://www.w3.org/WAI/WCAG22/Techniques/failures/F94)). Even a
  mixed formula such as `font-size: clamp(1rem, 0.75rem + 1vw, 2rem)` can fall
  short of 200% enlargement: at 800 CSS px width, root sizes of 16px and 32px
  yield 20px and 32px (160%). Verify bounds, media-query overrides, and actual
  scaling across the supported range.
- **OS text-scale opt-in:** `<meta name="text-scale" content="scale">`
  ([Chrome guidance](https://developer.chrome.com/docs/modern-web-guidance/guides/accessibility/respect-os-text-scale),
  [MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name/text-scale),
  work-in-progress [CSS Fonts 5](https://www.w3.org/TR/css-fonts-5/)) alters
  automatic text-sizing behavior. Check current target-browser support and the
  maximum effective setting before adopting; continued manual zoom access on
  unsupported browsers does not establish OS-preference support.

## Apply the display criteria separately

Treat these WCAG 2.2 AA criteria as independent baseline outcomes (distinct from
broader engineering support for every browser text setting):

- **[Resize Text, 1.4.4](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html):**
  Enlarge text up to **200%** without assistive technology and without losing
  content or function; **exceptions:** captions and images of text. Satisfying
  via one scaling mechanism does not prove support for every text preference.
- **[Reflow, 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html):**
  Vertical-scroll content works at **320 CSS px** equivalent width and
  horizontal-scroll content at **256 CSS px** equivalent height without loss or
  2D scrolling; **exception:** content requiring 2D layout for usage or meaning
  (such as maps or data tables).
- **[Orientation, 1.3.4](https://www.w3.org/WAI/WCAG22/Understanding/orientation.html):**
  Do not lock to one orientation unless essential; independently verify usable
  layout at both resulting width and height combinations.
- **[Text Spacing, 1.4.12](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html):**
  Override-only check (never prescribed defaults): line height **1.5×**,
  paragraph-after **2×**, letter spacing **0.12×**, word spacing **0.16×** font
  size (relevant properties for the language/script) without losing content or
  function.

**Display-criteria traps:**

- Reflow is **not** a universal 320×256 test rectangle: a 1280 CSS px viewport
  at 400% page zoom equals 320 CSS px wide, and text enlargement stays a
  separate check.
- Reflow's 2D-layout exception does not exempt surrounding page regions or
  ordinary content inside individual table cells; keep 2D scrolling local where
  practical and verify surrounding reflow.
- Apply Text Spacing overrides **simultaneously** across every materially
  different responsive layout ([WCAG C36](https://www.w3.org/WAI/WCAG22/Techniques/css/C36)).
- A narrow viewport never substitutes for a text-setting test, and a passing
  zoom test never establishes default- or minimum-font behavior.

## Constrain CSS boundaries and preserve information access

Apply the
[whole-surface and collection-access model](../user-interface/layout-resilience.md#adapt-the-whole-surface-and-preserve-the-task)
through composed DOM and CSS boundaries. In small or zoomed viewports, adapt
persistent chrome (for example, normal flow or an accessible display toggle) so
it does not starve task space.

**CSS containment traps:**

- **Flex automatic minimum:** Flex items default to a content-based minimum on
  the main axis ([CSS Flexbox 1](https://www.w3.org/TR/css-flexbox-1/#min-size-auto)).
  Setting `min-inline-size: 0` (or the shrinking axis equivalent) allows
  shrinking without itself choosing how overflow is presented.
- **Grid `1fr` floor:** Bare `1fr` carries an automatic content minimum
  ([CSS Grid 2](https://www.w3.org/TR/css-grid-2/#track-sizes)). `minmax(0, 1fr)`
  removes the track floor, while item minimums and content overflow still apply.
- **Composed popups:** A child max-width or ellipsis neither caps the composed
  popup (including padding, indentation, icons, and actions) nor keeps anchor
  placement inside the viewport.
- **`text-overflow: ellipsis`:** Affects rendering only inside a block container
  whose overflow is not `visible`
  ([CSS Overflow 3](https://www.w3.org/TR/css-overflow-3/#text-overflow)); it
  does not constrain ancestors or prevent wrapping.

**Web previews, disclosure, and accessible names:**

- Select bounded preview items via
  [user-centered information hierarchy](../user-interface/user-centered-information-hierarchy.md),
  displaying an accurate total and a usable route to remaining items. Use
  pagination when dividing the set improves usability or performance, and follow
  the [WAI-ARIA disclosure pattern](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/)
  with preserved state for expand/collapse.
- CSS-only ellipsis usually keeps full unchanged DOM text in the accessible
  name, **except** role-specific rules, hidden content, or overriding naming
  sources can alter it ([AccName 1.2](https://www.w3.org/TR/accname-1.2/#computation-steps)).
  Preserve visible label wording per
  [Label in Name](https://www.w3.org/TR/WCAG22/#label-in-name).
- The HTML
  [`title` attribute](https://html.spec.whatwg.org/multipage/dom.html#the-title-attribute)
  is advisory and its tooltip presentation is browser- and input-dependent
  (often unavailable on keyboard-only or touch paths); never rely on `title` or
  a pointer-only tooltip as the sole carrier for essential visually shortened
  values, and verify discoverability and operation across supported input and
  assistive-technology paths.

## Verify browser rendering and the actual task

Apply
[layout-stage and evidence criteria](../user-interface/layout-resilience.md#carry-the-model-through-design-testing-and-review)
with browser-specific measurement boundaries:

- **Renderer boundary:** DOM/ARIA and component tests establish exposed
  semantics (such as names, roles, states, content, ordering, and disclosure)
  and exercised behavior, while intrinsic sizing, fonts, composed height,
  scrolling, clipping, popup placement, and responsive layout require a real
  rendering engine (plus an application journey when wiring or surrounding
  chrome participates).
- **Real browser preferences vs. substitutes:** Test font preferences through a
  supported browser setting or isolated profile with a control confirming the
  setting took effect—changing author CSS does not test UA default- or
  minimum-font mechanisms. Exercise actual browser zoom when claiming zoom
  support; viewport resizing, CSS `zoom`, and device pixel ratio changes supply
  different evidence and must be identified separately.
- **Geometry and overflow traps:** Check full bounds against the owning surface
  and adjacent controls (partial viewport intersection proves neither
  containment nor operability). Interpret `scrollWidth > clientWidth` against
  intended policy, since deliberately truncated labels legitimately have hidden
  overflow.
- **Automation and AT limits:** Account for test-tool automatic scrolling when
  evaluating pointer reachability—confirm the user's real supported path exposes
  and operates the control. Browser accessibility-tree snapshots do not
  establish real assistive-technology behavior. Record browser and platform, CSS
  dimensions, content, text and zoom settings, input paths, emulation, observed
  outcomes, and coverage gaps.

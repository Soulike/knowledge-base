# Chromium iOS feature and shared-library layout

## Scope

This document defines Chromium iOS feature directory conventions (`model/`, `coordinator/`, `ui/`, `public/`, `test/`, and legacy `ui_bundled/`), cross-feature shared-library placement under `ios/chrome/browser/shared/`, and their relationship to `BUILD.gn` and `DEPS` boundaries. It supports placing, moving, reviewing, and navigating code in Chromium and Chromium-derived iOS browsers.

## When to update

Update this document when Chromium changes `ios/chrome/browser/` feature directory conventions, retires `ui_bundled/` layouts, or reorganizes consumer-based directories under `ios/chrome/browser/shared/`.

## Build boundaries before directory names

Directory names locate responsibilities, but each feature's local `BUILD.gn` and `DEPS` files define its actual build-target and dependency graph; directory conventions do not establish one global dependency graph. Existing features sit at different migration stages, so inspect the target feature's `BUILD.gn` and `DEPS` before placing or moving code. Follow a legacy feature's current structure unless the task includes a deliberate migration; do not bundle an unrelated behavior change with a partial directory reorganization.

## Current feature layout

Migrated features expose [architectural ownership](ios-ui-architecture.md#core-objects-and-interfaces) at the feature root under `ios/chrome/browser/<feature>/`:

- **`model/`:** Non-UI state, services, factories, persistence, rules, and model-facing value or adapter utilities.
- **`coordinator/`:** Coordinators, mediators, and private protocols or bridges.
- **`ui/`:** UIKit or SwiftUI presentation, observable UI state, and UI-facing protocols (consumers, mutators) using UI-ready values.
- **`public/`:** Minimal API deliberately exposed outside private implementation directories or across feature boundaries; implementation convenience alone does not justify public API.
- **`test/`:** Integration or end-to-end tests (such as EarlGrey) and test-only support outside production API; unit tests may remain beside covered code, and some features retain `eg_tests/`.

Define consumer and mutator protocols in `ui/` so UI code imports them without depending on mediator implementations in `coordinator/`.

## Reading a legacy layout

Legacy features commonly separate `model/` from an aggregate `ui_bundled/` holding coordinators, mediators, view controllers, views, UI-facing protocols, resources, and tests together. Legacy paths do not move model access into the UI—follow [object roles](ios-ui-architecture.md#core-objects-and-interfaces)—and placement inside `ui_bundled/` does not relax `DEPS` boundaries. Features may also have feature-specific directories; treat this layout as a convention, not an exhaustive inventory.

## Cross-feature shared code

`ios/chrome/browser/shared/` holds cross-feature libraries classified strictly by **consumers** (see Chromium's [shared-library README](https://chromium.googlesource.com/chromium/src/+show/1b33fac500b1e2524813c1ccd5dbaee342e1af9d/ios/chrome/browser/shared/README.md)):

- **`shared/model/`:** Model objects only (e.g., `application_context/`, `browser/`, `profile/`, `prefs/`, `web_state_list/`).
- **`shared/coordinator/`:** Coordinators or mediators only (e.g., `chrome_coordinator/`, `root_coordinator/`, `scene/`, `alert/`, `layout_guide/`).
- **`shared/ui/`:** UI elements, including UI-related code also used by coordinators or mediators (e.g., `elements/`, `table_view/`, `symbols/`, `resources/`, `util/`), not `shared/coordinator/`.
- **`shared/public/`:** API shared across all architectural audiences (e.g., `commands/`, `features/`, `metrics/`, `snackbar/`).

Treat these directories as cross-feature consumer buckets, not a template for a feature's business-code directories. Keep a helper in its owning feature until multiple features share the abstraction, and never move code into `shared/public/` merely to bypass a `DEPS` boundary.

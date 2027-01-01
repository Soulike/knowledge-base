# Chromium iOS UIKit, SwiftUI, and UI synchronization

## Scope

This document defines Chromium's iOS rules for choosing Objective-C++, Swift, UIKit, or SwiftUI, implementing UIKit view-controller and SwiftUI observable-state boundaries, and using `ChromeBroadcaster` for fullscreen UI-property synchronization. It supports implementing or reviewing the UI-framework layer of Chromium and Chromium-derived iOS browsers, assuming familiarity with iOS UI development and Chromium's coordinator–mediator role separation.

## When to update

Update this document when Chromium changes its iOS Swift or SwiftUI adoption rules, language best practices, SwiftUI observable-state mediator guidance, or `ChromeBroadcaster`, `FullscreenController`, and `FullscreenBrowserAgent` ownership, availability, and cleanup behavior.

## UIKit implementation

### Language and view-controller boundary

Swift is a language; UIKit and SwiftUI are UI frameworks. A UIKit view controller written in Swift keeps the exact same architectural role as one written in Objective-C++.

Upstream Chromium defaults to Objective-C++ (`.mm`) for UIKit UI, coordinators, mediators, and inter-layer protocols ([language choice best practices](https://chromium.googlesource.com/chromium/src/ios/+/c6fc20a5949f63b1577d3c0b0d386a2717083f0c/best_practices.md#language-choice)). Swift may be used for isolated `UIView` and `UIViewController` subclasses where C++ interoperability permits; coordinate with Chromium's iOS owners before introducing Swift into a new target because it affects build time and binary size. These are upstream adoption rules, not a requirement for every Chromium-derived browser to use the same approval process.

A UIKit view controller renders UI-ready values and forwards gestures through protocols under [UI-layer ownership](ios-ui-architecture.md#core-objects-and-interfaces); consumer, mutator, and command interfaces express UI state or user intent, not a mediator's internal API. The view controller remains the UIKit composition primitive—a container view controller may place supplied children while the [coordinator owns their composition](ios-ui-architecture.md#coordinators). Keep all UIKit work and consumer updates on the main thread.

### Specialized UI-property synchronization

Ordinary model observation uses [mediator-to-UI state delivery](ios-ui-architecture.md#core-objects-and-interfaces). [`ChromeBroadcaster`](https://chromium.googlesource.com/chromium/src/+show/341a2ce649d7971be32a549389dee5f24d3c2755/ios/chrome/browser/broadcaster/ui_bundled/chrome_broadcaster.h) serves a narrower role: synchronizing a restricted set of UI-layer properties (bounded by its observer protocol) while hiding the producing object's identity. It is not a general-purpose observation or notification bus and must not carry commands or model events.

- **Fullscreen availability and access:** `FullscreenControllerImpl` creates and strongly owns fullscreen's broadcaster. Its [`FullscreenController`](https://chromium.googlesource.com/chromium/src/+show/341a2ce649d7971be32a549389dee5f24d3c2755/ios/chrome/browser/fullscreen/ui_bundled/fullscreen_controller.h) interface attaches to a `Browser` as `BrowserUserData` (binding its lifetime to that browser). Obtain it with `FullscreenController::FromBrowser(browser)` and call `broadcaster()`; `Browser` has no direct broadcaster accessor. Standard browser-agent setup installs `FullscreenController` only for **regular and incognito** browsers—not **inactive or temporary** browsers—so never assume a broadcaster exists on every `Browser`.
- **Cleanup hard gate:** `FullscreenController` is destroyed only when its `BrowserUserData` is removed or its `Browser` is destroyed. Stopping a feature's UI does not destroy the controller; UI participants must explicitly stop broadcasts and remove observations when they disconnect.
- **Alternate fullscreen path:** When fullscreen refactoring is enabled, `BrowserViewController` bypasses broadcasting and uses `FullscreenBrowserAgent`. Check the target feature's active fullscreen path before choosing `ChromeBroadcaster`; use broadcaster-based synchronization only for UI properties on an existing broadcaster-based fullscreen path, not as the default for new UI state.

## SwiftUI implementation

### Supported scope

Chromium uses SwiftUI where system frameworks require it (such as WidgetKit). Within the main app, upstream permits only simple, self-contained UI surfaces without complex cross-feature interactions and requires coordination with iOS owners before starting ([language choice best practices](https://chromium.googlesource.com/chromium/src/ios/+/c6fc20a5949f63b1577d3c0b0d386a2717083f0c/best_practices.md#language-choice)). Upstream also timeboxes intractable SwiftUI framework bugs: after **1–2 engineer-days** without resolution, rebuild the view in UIKit. These upstream constraints bound adoption; [architecture ownership](ios-ui-architecture.md#core-objects-and-interfaces) still applies.

### Observable UI state and actions

SwiftUI views observe a UI-layer state object (`ObservableObject` or `@Observable`) defined in the [feature's active UI location](ios-feature-layout.md#build-boundaries-before-directory-names)—`ui/` for migrated UI, or alongside existing UI code in a legacy layout when migration is out of scope ([mediators for unusual UI implementations](https://chromium.googlesource.com/chromium/src/ios/+/c6fc20a5949f63b1577d3c0b0d386a2717083f0c/architecture/mediators.md#mediators-for-unusual-ui-implementations)). The mediator holds a reference to that object and updates its properties on the main sequence as model events arrive:

- **UIKit:** model event → mediator → consumer method → view controller renders values.
- **SwiftUI:** model event → mediator → observable UI state properties → SwiftUI view renders values.

Although SwiftUI terminology often calls this object a model, it is strictly presentation state (titles, item identifiers, button enabled flags), distinct from Chromium's domain model and services. It must contain only UI-ready data—never expose domain model objects, access model services, or hold a reference to its mediator.

Keep user actions separate from the observable state object: route model-dependent actions through a **mutator** and UI-only work through a **command handler** ([the action decision](ios-ui-architecture.md#decide-from-the-action)). For example, deleting a displayed item passes its identifier through the mutator; the mediator updates the model, observes the deletion, and updates the observable display items on the main sequence so SwiftUI redraws.

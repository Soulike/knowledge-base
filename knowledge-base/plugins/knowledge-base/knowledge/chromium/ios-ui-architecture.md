# Chromium iOS UI architecture

## Scope

This document defines Chromium's shared Coordinator–Mediator–Model–UI architecture on iOS: role and model-to-UI boundaries, application-context lifetimes, consumer, observable-state, mutator, and command routing, and mediator and coordinator lifecycle invariants. It supports feature design, code review, and architectural analysis in Chromium and Chromium-derived iOS browsers, assuming familiarity with iOS UI development and protocol-based interfaces.

## When to update

Update this document when Chromium changes its iOS architectural guidance, model-to-UI or command boundaries, application-context lifetimes (`ApplicationContext`, `ProfileIOS`, `SceneState`, `Browser`, `WebState`), or `ChromeCoordinator` and `CommandDispatcher` lifecycle contracts.

## Core objects and interfaces

Chromium's [iOS architecture](https://chromium.googlesource.com/chromium/src/+/a53841c09ccfc5acb903bf002dd201f64a845ee0/ios/architecture/README.md) separates model access, UI rendering, mediator adaptation, and coordinator composition. A **protocol** defines how one object calls another without adding an extra intermediary object. The coordinator creates feature objects and injects narrow protocol-typed dependencies; collaborators never fetch services or construct concrete feature peers.

| Object           | Responsibility                                                                                    |
| ---------------- | ------------------------------------------------------------------------------------------------- |
| Model or service | Owns domain state, rules, persistence, and non-UI behavior.                                       |
| UI objects       | Render display-ready state and own local presentation, accessibility, and interaction.            |
| Mediator         | Observes model state, adapts it to UI-ready values, and maps model-dependent intent to model ops. |
| Coordinator      | Creates and wires feature objects, presents or embeds UI, and manages lifecycle (`start`/`stop`). |

Interfaces across the boundary separate state delivery, model actions, and UI requests:

- **Consumer protocol / observable UI state (state delivery):** In UIKit, the view controller normally implements a consumer protocol for imperative display-ready updates (such as titles and stable item identifiers) without exposing model objects. In SwiftUI, an **observable UI state object** fills the same role: the mediator updates its properties and views observe them.
- **Mutator protocol (model-dependent actions):** Implemented by the mediator; UI calls it to request model changes or resolve model data for a UI request. Changing how views observe state never moves model operations into the UI.
- **Command protocol and handler (UI work):** Requests UI actions such as presenting or dismissing a flow. A **local command handler** is the feature's own coordinator, injected directly; a **shared command handler** routes cross-feature work through `CommandDispatcher` (see [communication rules](#communication-and-choosing-a-path)).

Strong decoupling, strong encapsulation, and layer separation operate together. Protocol typing alone does not satisfy layer separation: a view controller or SwiftUI view calling a model service through a protocol still leaks model access into the UI layer. When ownership feels ambiguous, follow lifetime and responsibility: behavior surviving without UI belongs below the UI layer, model-to-UI translation belongs to a mediator, and flow assembly or presentation belongs to a coordinator.

## Application context and lifetimes

Choose each dependency by how long its state must live ([iOS application objects](https://chromium.googlesource.com/chromium/src/+show/1b33fac500b1e2524813c1ccd5dbaee342e1af9d/docs/ios/objects.md)):

| Context              | State and lifetime                                                                                                          |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `ApplicationContext` | Process-wide singleton for global objects and device-local settings.                                                        |
| `ProfileIOS`         | Browsing-session context owning profile state and keyed services (regular and off-the-record (OTR) lifetimes are separate). |
| `SceneState`         | Application scene context corresponding to one window.                                                                      |
| `Browser`            | UI-facing tab container; one window can hold regular, incognito, inactive, and temporary browsers.                          |
| `WebState`           | Single tab wrapping its web view and tab helpers.                                                                           |

[`Browser`](https://chromium.googlesource.com/chromium/src/+show/341a2ce649d7971be32a549389dee5f24d3c2755/ios/chrome/browser/shared/model/browser/browser.h) owns its ordered tabs via `WebStateList`, which owns and observes individual `WebState` instances; a coordinator owns the `Browser` used by its UI. [`BrowserList`](https://chromium.googlesource.com/chromium/src/+show/1b33fac500b1e2524813c1ccd5dbaee342e1af9d/ios/chrome/browser/shared/model/browser/browser_list.h) is a profile-keyed service that weak-tracks registered browsers without owning them, and a regular profile shares one `BrowserList` with its OTR counterpart. Place state in the matching context and inject the narrowest dependency needed: pass a specific profile service to a mediator, not an aggregate `Browser` for service lookup.

## Communication and choosing a path

Runtime state updates, model-dependent intent, and UI requests follow five distinct paths:

| Sender              | Receiver                 | Interface or mechanism                       | Purpose                                                   |
| ------------------- | ------------------------ | -------------------------------------------- | --------------------------------------------------------- |
| Model or service    | Mediator                 | Model observer                               | Report model changes.                                     |
| Mediator            | UI layer                 | UIKit consumer or SwiftUI observable state   | Deliver display-ready state.                              |
| UI code             | Mediator                 | Mutator protocol                             | Apply model-dependent intent or resolve data for UI work. |
| UI code or mediator | Own coordinator          | Injected local command handler               | Request UI work within the feature.                       |
| UI code or mediator | Another feature's target | Shared command handler (`CommandDispatcher`) | Request cross-feature or application-level UI work.       |

Coordinator creation, dependency injection, and teardown stay outside these runtime paths; once wired, the coordinator leaves ongoing model interaction and state updates to the mediator and UI objects and never acts as a permanent conduit for model changes.

### Decide from the action

Route each user action by whether carrying it out requires model knowledge:

- **Requires model mutation or model-data lookup:** UI sends intent (such as an item identifier) through the **mutator**. The mediator applies the model change—or resolves the needed model record (for example, looking up an item to open a detail flow) and issues a local or shared command. Needing model data changes the first hop, not which coordinator presents the resulting flow.
- **Fully specifiable by UI without model lookup:** UI invokes a **command handler** directly—its injected local coordinator for in-feature UI work (such as dismissing a panel) or a shared `CommandDispatcher` handler across feature boundaries (such as opening application settings). Do not route a UI-only request that the UI can fully specify through a mutator.

### Connect command handlers

- **Local commands:** Define the protocol in the [feature's active UI location](ios-feature-layout.md#build-boundaries-before-directory-names): `ui/` for migrated UI, or alongside existing UI code in a legacy layout when migration is out of scope. Inject the owning coordinator directly as an `id<Protocol>` handler; do not register it with `CommandDispatcher` or obtain it with `HandlerForProtocol`.
- **Shared commands:** Coordinators register targets with the browser's [`CommandDispatcher`](https://chromium.googlesource.com/chromium/src/+show/1b33fac500b1e2524813c1ccd5dbaee342e1af9d/ios/chrome/browser/shared/public/commands/command_dispatcher.h) for selectors or required protocol methods ([commands guidance](https://chromium.googlesource.com/chromium/src/+/a53841c09ccfc5acb903bf002dd201f64a845ee0/ios/architecture/commands.md)). Callers receive an `id<Protocol>` via `HandlerForProtocol`, which enforces compile-time protocol typing and verifies at runtime that the dispatcher handles that protocol. **Regular, incognito, and inactive browsers own a dispatcher; temporary browsers do not.**
- **Command scope gate:** Commands request UI work only. Do not use `CommandDispatcher` for state observation, data binding, callbacks, arbitrary notifications, or feature-local mutations.
- **Observed codebase deviations:** Upstream guidance warns that existing implementations can predate or deviate from design intent—for example, Omnibox and Manual Fill use mediator delegates for composition events. Treat observed legacy wiring as version-specific behavior, not automatic precedent for new work: route new requests from a feature's view controller or mediator to its own coordinator through a directly injected local command protocol, not a generic mediator delegate or global dispatcher registration.

## Implementing the roles and lifecycle

### Mediators

A [mediator](https://chromium.googlesource.com/chromium/src/+/a53841c09ccfc5acb903bf002dd201f64a845ee0/ios/architecture/mediators.md) observes explicitly supplied services and converts model state into UI-ready values. Neither consumer methods nor observable UI state properties may expose model objects whose identity, lifetime, threading, or representation would leak across the UI boundary. Deliver UI updates on the main sequence, consolidating callbacks there when a model can notify elsewhere.

Inject each required service, browser agent (a helper associated with one `Browser`), consumer, and command handler explicitly—never discover collaborators via global singletons or retain an aggregate `Browser` merely to reach capabilities. A mediator may resolve data and issue a command, but must not take over presentation, navigation, or child-flow lifecycle. Disconnect observations and clear weak relationships when the coordinator stops the feature.

### Coordinators

[`ChromeCoordinator`](https://chromium.googlesource.com/chromium/src/+show/1b33fac500b1e2524813c1ccd5dbaee342e1af9d/ios/chrome/browser/shared/coordinator/chrome_coordinator/chrome_coordinator.h) is the common base, exposing a base view controller, `Browser`, `ProfileIOS`, and `SceneState` context, `start`/`stop` lifecycle hooks, and child-coordinator ownership ([coordinators guidance](https://chromium.googlesource.com/chromium/src/+/a53841c09ccfc5acb903bf002dd201f64a845ee0/ios/architecture/coordinators.md)).

- **`start` (composition):** Creates UI and mediator objects, extracts specific profile/browser services and shared command handlers from the dispatcher, injects `self` directly as the local command handler (plus any legacy-required delegates), wires consumer or observable-state, mutator, and command links, and presents or embeds the UI and child coordinators.
- **`stop` (teardown hard gate):** Stops child coordinators, disconnects observers and mediators, clears delegates and handlers, releases owned objects and UI, and unregisters every command target registered for the feature. Neither observers nor registered command targets may survive `stop`.
- **Ownership boundary:** Coordinators own composition (creating, starting, stopping, presenting, dismissing, and replacing flows). Domain rules, ongoing model manipulation, and service-locator pass-through belong outside the coordinator.

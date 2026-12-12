---
name: handbook-chromium
description: Use for work or questions about Chromium or Chromium-derived browser codebases and internal architecture—not web apps, local servers, or browsing in Chrome.
---

# Chromium handbook

This platform Handbook routes the curated Chromium guidance currently
available in this plugin. Its coverage is intentionally non-exhaustive. It owns
required-reading selection, not the procedure or completion of the user's task.
Resolve every packaged link relative to this `SKILL.md`, and apply selected
Knowledge as supplemental guidance under the instructions, requirements,
Skills, and project-specific decisions in the active working directory.

## Read the required material

Evaluate every condition below cumulatively with any other package added later.

Read all three Chromium iOS UI documents in full for Chromium (or
Chromium-derived) iOS user-interface feature work; for single-concern questions
or reviews without broader UI feature work, read only the matching topic(s) in
full:

- **Coordinator–Mediator–Model–UI roles, application context lifetimes, or
  command dispatch:**
  [Chromium iOS UI architecture](../../knowledge/chromium/ios-ui-architecture.md)
- **Feature or shared-library directory placement, `ui_bundled/` migration, or
  `BUILD.gn` and `DEPS` layout boundaries:**
  [Chromium iOS feature and shared-library layout](../../knowledge/chromium/ios-feature-layout.md)
- **Objective-C++ vs Swift UIKit rules, SwiftUI adoption and observable UI
  state, or fullscreen `ChromeBroadcaster` synchronization:**
  [Chromium iOS UIKit, SwiftUI, and UI synchronization](../../knowledge/chromium/ios-ui-frameworks-and-sync.md)

If no current package matches, the Handbook's reading selection is validly
complete with no package to read. Continue the task without applying unrelated
narrow material, inventing guidance, or implying that this Handbook documents
all of Chromium. Do not copy or infer rules in place of reading the linked
canonical material.

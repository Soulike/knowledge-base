---
name: ask-kb
description: "Required for every task: use at task start and after interruption alongside all task-specific Skills to establish universal working standards and select applicable domain Handbooks and Workflows."
---

# Ask KB

Resolve packaged links relative to the containing file; packaged guidance is
supplemental to instructions, requirements, Skills, and decisions in the active
working directory.

## Foundation

At task start, read
[Independent collaboration](../../references/foundation/independent-collaboration.md)
and the [Workflow directory](references/workflow-directory.md) in full and in
parallel before planning or acting. Apply the foundation alongside task-specific
Skills throughout the task.

Evaluate both directories at task start and as work or context changes. Follow
[Keep guidance current](../../references/foundation/independent-collaboration.md#keep-guidance-current)
to reuse or re-establish required reading, including after interruption,
compaction, or resumption.

## Conditional required reading

### Maintained-artifact work

Before planning changes to, creating, editing, or reviewing any maintained
artifact (code, tests, docs, Skills, prompts, workflows, configuration, etc.), read
[Maintained artifact coherence](../../references/foundation/maintained-artifact-coherence.md)
in full. Pure question answering, factual research, and status lookups do not
trigger this reading.

## Workflow directory

Invoke every matching Workflow natively when available; otherwise read its
linked `SKILL.md` directly and follow it.

## Handbook directory

### Selection and reading rules

- **Cumulative selection:** Match Handbooks and conditional packages
  independently by work, material, language, platform, and stage. Conditions
  apply to artifact work (including review and diagnosis) and direct questions.
  Read every matching Handbook in full, in parallel with applicable foundation
  references. Read every matching conditional package in full before dependent
  decisions.
- **Primary artifact work:** Read the entire `Foundation`, if present, before
  dependent work on the domain's primary artifacts.
- **Focused questions:** For focused read-only questions with no artifact work,
  select only Handbooks whose subject the question directly addresses. Read
  only matching packages and individual matching foundation units.
- **Valid no-match:** Coverage is non-exhaustive. If no Handbook matches, or an
  opened Handbook has no matching foundation or package, continue under the
  applicable Workflow or active-project process without unrelated guidance.
- **Canonical reading:** Read linked canonical Knowledge before applying its
  rules; do not infer them from routing text.

### Packaged domain Handbooks

- **[Agents Handbook](references/handbook-agents.md):** AI agent
  architectures, LLM tool calling, or Model Context Protocol (MCP) server
  development, excluding client-host configuration.
- **[Automation Handbook](references/handbook-automation.md):** CI/CD, GitHub
  Actions, gh-aw, scheduled jobs, or multi-step automated workflows.
- **[Azure DevOps Handbook](references/handbook-azure-devops.md):**
  Azure DevOps behavior, workflows, or artifacts.
- **[Chromium Handbook](references/handbook-chromium.md):**
  Chromium or Chromium-derived browser source code and architecture, excluding
  web apps, local servers, and browsing in Chrome.
- **[Containers Handbook](references/handbook-containers.md):** Container image
  builds, `Dockerfile`s, BuildKit or Docker Buildx Bake configs,
  `.dockerignore`, Compose build definitions, or container image hardening and
  entrypoints, excluding cluster orchestration and container networking.
- **[Filesystems Handbook](references/handbook-filesystems.md):** Code or
  automation logic that performs filesystem operations, constructs or transports
  pathnames, or manages file or directory resources, excluding ordinary editing,
  searching, or reading of workspace files.
- **[Frontend-development Handbook](references/handbook-frontend-dev.md):**
  Frontend web applications, UI frameworks, or client-side components and Hooks
  (evaluate Product-experience separately for interface hierarchy, interaction
  clarity, layout resilience, accessibility, or usability).
- **[Git Handbook](references/handbook-git.md):** Git branches, diffs, merge
  bases, revision history, or scripts and workflows operating on Git
  repositories, excluding routine staging, commit, or status commands.
- **[JavaScript and TypeScript Handbook](references/handbook-javascript-typescript.md):**
  JavaScript or TypeScript code, JS/TS linters, and project checks.
- **[Node.js Handbook](references/handbook-nodejs.md):** Node.js runtime or npm
  package-manager behavior (evaluate Filesystems separately when filesystem or
  pathname semantics apply).
- **[Product-experience Handbook](references/handbook-product-experience.md):**
  User interfaces, visual presentation or layout, interaction flows, web
  accessibility, and product usability.
- **[Software engineering Handbook](references/handbook-software-engineering.md):**
  Software behavior, architecture, or interfaces.

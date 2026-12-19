---
name: ask-kb
description: "Required for every task: use at task start and after interruption alongside all task-specific Skills to establish universal working standards and select applicable domain Handbooks and Workflows."
---

# Ask KB

This entrypoint Skill supplies the universal working foundation for every task,
routes the domain Handbooks packaged in this plugin, and links this plugin's
Workflow directory. It owns required-reading and Workflow routing selection, not
the procedure or completion of the user's task. Resolve packaged links in this
file relative to this `SKILL.md` and links inside each referenced directory or
domain Handbook relative to that file. Apply all selected guidance as
supplemental to instructions, requirements, Skills, and project-specific
decisions in the active working directory.

## Foundation

At the beginning of every task, read
[Independent collaboration](../../references/foundation/independent-collaboration.md)
and [Workflow directory](references/workflow-directory.md) in full in parallel
before planning or acting. Apply them throughout the task alongside every
task-specific Skill and other applicable guidance.

Re-establish this foundation—and any matching conditional reading, Workflows, or
domain Handbooks below—after interruption, compaction, or resumption when the
complete earlier reading is no longer available. Reread a unit when its content
changed or its necessary basis cannot otherwise be established.

## Conditional required reading

### Maintained-artifact work

Whenever creating, modifying, planning changes to, refactoring, or reviewing
any maintained artifact (code, tests, documentation, Skills, prompts,
workflows, configuration, or any other authored asset expected to be read,
executed, or maintained over time), read
[Maintained artifact coherence](../../references/foundation/maintained-artifact-coherence.md)
in full before designing, editing, or judging it.

Do not load this reference for purely read-only question answering, factual
research, or runtime status lookup. If a read-only session transitions into
planning, editing, refactoring, or reviewing a maintained artifact, load it
before dependent decisions or changes.

## Workflow directory

Evaluate [Workflow directory](references/workflow-directory.md) at task start
and whenever work, material, or task stage changes per
[Independent collaboration](../../references/foundation/independent-collaboration.md#keep-guidance-current).
When a listed Workflow matches, invoke it through the client's native Skill
mechanism if available there; otherwise read its linked `SKILL.md` directly and
follow its instructions.

## Handbook directory

Evaluate every domain below from observable work, material, language, platform,
and task stage—at task start and whenever work or context changes per
[Independent collaboration](../../references/foundation/independent-collaboration.md#keep-guidance-current).

### Selection and reading rules

- **Cumulative, independent selection:** Domains and their conditional packages
  are independent and cumulative. Every domain entry and conditional package
  condition applies equally across creating, changing, reviewing, diagnosing,
  and answering questions directly unless a `Foundation` section below states a
  primary-artifact scope. Select **every** matching domain Handbook (never only
  the closest match) and read all matches in parallel alongside applicable
  foundation references above. Inside each matched domain Handbook, read its
  complete `Foundation` (when present; no `Foundation` section means no common
  domain foundation) for primary domain artifact work and every matching
  conditional package in full before making dependent decisions.
- **Focused learning and explanation:** For a focused read-only explanation or
  learning question with no artifact work, open only the domain Handbook(s)
  whose subject the question directly addresses (do not also open broader
  language or software-engineering Handbooks solely because the subject
  involves code), and read only the matching conditional package(s) or
  individual matching foundation unit(s) unless that Handbook explicitly marks
  its foundation as indivisible or bundles it with a package.
- **Non-exhaustive coverage and valid no-match:** Domain coverage is
  intentionally non-exhaustive. If no directory entry matches—or no foundation
  or conditional package matches inside an opened domain Handbook—reading
  selection is validly complete with nothing further to read there. Continue
  the user's task under the applicable Workflow or active-project process
  without applying unrelated narrow material, implying complete domain
  coverage, or inferring rules in place of reading linked canonical Knowledge.

### Packaged domain Handbooks

- **[Agents Handbook](references/handbook-agents.md):** AI agent
  architectures, LLM tool calling, or Model Context Protocol (MCP) server
  development, excluding client-host configuration.
- **[Automation Handbook](references/handbook-automation.md):** CI/CD, GitHub
  Actions, gh-aw, scheduled jobs, or multi-step automated workflows.
- **[Containers Handbook](references/handbook-containers.md):** Container image
  builds, `Dockerfile`s, BuildKit or Docker Buildx Bake configs,
  `.dockerignore`, Compose build definitions, or container image hardening and
  entrypoints, excluding cluster orchestration and container networking.
- **[Filesystems Handbook](references/handbook-filesystems.md):** Software or
  workflow behavior operating on files, directories, or pathname-based
  resources.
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
  Interfaces, websites, interaction flows, and product usability.
- **[Software engineering Handbook](references/handbook-software-engineering.md):**
  Software behavior, architecture, or interfaces.

## Reading availability

If any required reference, Workflow directory, matched Workflow, domain
Handbook, or canonical Knowledge unit cannot be read, report the gap and how it
limits the next dependent step. Preserve decisions that depend on the missing
guidance, continue independent work that does not depend on it, and restore the
reading route when possible. Do not invent missing instructions, silently omit
required reading, or claim that reading completed.

Required reading is established only when each applicable complete reference,
Workflow directory, matched Workflow, domain Handbook, and required Knowledge
unit has been read and remains available for the current work. Loading this
entrypoint Skill does not complete the user's task or create a separate approval
step.

---
name: handbooks
description: "Required for every task: use at task start and after interruption alongside all task-specific Skills to establish universal working standards and select applicable domain Handbooks."
---

# Handbooks

This Handbook Skill supplies the universal working foundation for every task
and routes the base domain Handbooks packaged in this plugin. It owns
required-reading selection, not the procedure or completion of the user's task.
Resolve every packaged link in this file relative to this `SKILL.md` (and links
inside each domain Handbook relative to that Handbook file), and apply selected
guidance as supplemental to instructions, requirements, Skills, and
project-specific decisions in the active working directory.

## Foundation

At the beginning of every task, read
[Independent collaboration](../../references/foundation/independent-collaboration.md)
in full before planning or acting. Apply it throughout the task alongside every
task-specific Skill and other applicable guidance.

Re-establish this foundation—and any matching conditional reading or domain
Handbooks below—after interruption, compaction, or resumption when the complete
earlier reading is no longer available. Reread a unit when its content changed
or its necessary basis cannot otherwise be established.

## Conditional required reading

### Maintained-artifact work

Whenever creating, modifying, planning changes to, refactoring, or reviewing
any maintained artifact—such as code, tests, documentation, Skills, prompts,
workflows, configuration, or other maintained artifacts—read
[Maintained artifact coherence](../../references/foundation/maintained-artifact-coherence.md)
in full before designing, editing, or judging the artifact. Treat these
examples as representative rather than a closed list: any authored artifact
expected to be read, executed, or maintained over time matches this condition.

Do not load this reference for purely read-only question answering, factual
research, or runtime status lookup that involves no creation, modification,
change planning, refactoring, or review of a maintained artifact. If a
read-only session later transitions into planning, editing, refactoring, or
reviewing a maintained artifact, load this reference before making dependent
decisions or changes.

## Handbook directory

Evaluate every row below from observable work, material, language, platform,
and task stage—at task start and whenever task stage, scope, artifact,
language, platform, or context changes per
[Independent collaboration](../../references/foundation/independent-collaboration.md#keep-guidance-current).
Matching rows are cumulative: whenever work spans multiple domains, select
**every** matching domain Handbook rather than picking only the single closest
match, read all matching domain Handbooks in parallel alongside applicable
foundation references above, and then read all canonical Knowledge required by
each matched domain Handbook before making dependent decisions. For a focused
read-only explanation or learning question scoped to one specific framework,
tool, or domain, open only the domain Handbook(s) whose subject the question
directly addresses rather than also opening broader language or general
software-engineering Handbooks solely because that subject involves code.

If no domain row matches the current work, the Handbook directory selection is
validly complete with no domain Handbook to read; continue using only the
applicable foundation above without force-loading unrelated domain Handbooks.

| Domain Handbook                                                                    | When to read                                                                                                                                                                                             |
| ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Agents Handbook](references/handbook-agents.md)                                   | When designing, implementing, reviewing, diagnosing, or understanding AI agent architectures, LLM tool calling, or Model Context Protocol (MCP) server development, excluding client-host configuration. |
| [Automation Handbook](references/handbook-automation.md)                           | When working with or understanding CI/CD, GitHub Actions, gh-aw, scheduled jobs, or multi-step automated workflows.                                                                                      |
| [Filesystems Handbook](references/handbook-filesystems.md)                         | When designing, implementing, reviewing, diagnosing, testing, or understanding software or workflow behavior that operates on files, directories, or pathname-based resources.                           |
| [Frontend-development Handbook](references/handbook-frontend-dev.md)               | When engineering, maintaining, reviewing, diagnosing, or understanding frontend web applications, UI frameworks, or client-side components and Hooks.                                                    |
| [JavaScript and TypeScript Handbook](references/handbook-javascript-typescript.md) | When developing, maintaining, reviewing, diagnosing, configuring, or understanding JavaScript or TypeScript code and project checks.                                                                     |
| [Node.js Handbook](references/handbook-nodejs.md)                                  | When developing, maintaining, reviewing, configuring, diagnosing, or understanding Node.js runtime or npm package-manager behavior.                                                                      |
| [Product-experience Handbook](references/handbook-product-experience.md)           | When designing, implementing, reviewing, diagnosing, evaluating, or understanding interfaces, websites, interaction flows, and product usability.                                                        |
| [Software engineering Handbook](references/handbook-software-engineering.md)       | When designing, implementing, reviewing, testing, or analyzing software behavior, architecture, interfaces, or semantic changes between revisions.                                                       |

## Reading availability

If any required reference, domain Handbook, or canonical Knowledge unit cannot
be read, report the gap and how it limits the next dependent step. Preserve
decisions that depend on the missing guidance, continue independent work that
does not depend on it, and restore the reading route when possible. Do not
invent missing instructions, silently omit required reading, or claim that
reading completed.

Required reading is established only when each applicable complete reference,
domain Handbook, and required Knowledge unit has been read and remains
available for the current work. Loading this Handbook Skill does not complete
the user's task or create a separate approval step.

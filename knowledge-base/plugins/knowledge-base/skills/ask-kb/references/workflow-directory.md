# Workflow directory

Evaluate every Workflow below from observable work, requested outcomes, current
material, and task stage—at task start, after interruption or compaction, and
whenever the task enters a new stage.

## Selection and activation rules

- **Cumulative evaluation:** Evaluate every entry below independently; select
  every Workflow whose boundary matches the current work or newly entered stage.
- **Native-first activation with direct-read fallback:** When a matching
  Workflow is available through the client's native Skill mechanism, invoke it
  natively. When it is omitted or truncated from the client's initial Skill list
  (unavailable through the native Skill mechanism), read its linked `SKILL.md`
  directly and follow its instructions.
- **Valid no-match:** If no Workflow matches the current task or stage,
  continue under applicable Handbooks and active-project instructions without
  forcing an unrelated Workflow.

## Packaged Workflows

- **[`workflow-contribute-to-knowledge-base`](../../workflow-contribute-to-knowledge-base/SKILL.md):** Use when preparing or publishing a sanitized knowledge-base contribution proposal from outside its canonical source checkout.
- **[`workflow-design-operation-failure-recovery`](../../workflow-design-operation-failure-recovery/SKILL.md):** Use when designing, implementing, or reviewing consumer recovery or failure-prone, multi-state, or background operations, even if only success is described.
- **[`workflow-evaluate-library-adoption`](../../workflow-evaluate-library-adoption/SKILL.md):** Use before implementing or extending reusable technical mechanisms, custom host-plugin or harness helpers, or external integrations—or when repeatedly patching edge cases in custom helpers—to check host-runtime, stdlib, or package solutions first.
- **[`workflow-handle-code-review-feedback`](../../workflow-handle-code-review-feedback/SKILL.md):** Use when deciding whether and how to address received code-review feedback for work under change, with or without a pull request.
- **[`workflow-maintain-agent-guidance`](../../workflow-maintain-agent-guidance/SKILL.md):** Use when creating, updating, auditing, or refactoring Agent Skills, project Agent instructions (such as AGENTS.md or CLAUDE.md), or Agent system and workflow prompts, excluding media-generation prompts.
- **[`workflow-maintain-documentation`](../../workflow-maintain-documentation/SKILL.md):** Use when creating, updating, auditing, or improving maintained documentation or source commentary, or assessing documentation impact from changes.
- **[`workflow-manage-automated-tests`](../../workflow-manage-automated-tests/SKILL.md):** Use when deciding whether automated tests are owed, planning or designing automated tests or test seams, writing new tests, or reviewing, diagnosing, or changing existing or proposed tests or test execution.
- **[`workflow-prepare-engineering-report`](../../workflow-prepare-engineering-report/SKILL.md):** Use when drafting, reviewing, or revising an engineering accomplishment report, impact summary, or promotion self-assessment for decision-makers.
- **[`workflow-probe-web-usability-with-agents`](../../workflow-probe-web-usability-with-agents/SKILL.md):** Use when Agents should probe an interactive web task path for usability risks, or when a critical flow under design or change has become operable end to end.
- **[`workflow-remediate-npm-security`](../../workflow-remediate-npm-security/SKILL.md):** Use when remediating a security finding in an npm dependency graph.
- **[`workflow-review-code-diff`](../../workflow-review-code-diff/SKILL.md):** Use when reviewing local or Git diffs—uncommitted or staged edits, commits, commit ranges, or branch changes.
- **[`workflow-review-pull-request`](../../workflow-review-pull-request/SKILL.md):** Use when reviewing one or more pull requests or merge requests to evaluate their changes, including follow-up re-reviews and explicitly authorized review publication.
- **[`workflow-review-security`](../../workflow-review-security/SKILL.md):** Use when conducting a security review, investigating a suspected vulnerability or trust-boundary failure, or validating a security remediation.
- **[`workflow-watch-pull-request`](../../workflow-watch-pull-request/SKILL.md):** Use when watching or resuming a pull request through ongoing review and CI activity.

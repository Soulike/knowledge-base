# Automation Handbook

## Foundation

Read this document in full for primary automation work, including localized
edits to CI/CD pipelines, GitHub Actions or gh-aw workflows, scheduled jobs, or
multi-step automated workflows; for a scoped question, match the relevant topic:

- **Outcome and completion justification** (required work, execution evidence,
  applicability decisions, skips, and missing check results):
  [Outcome integrity in automated
  workflows](../../../knowledge/automation/workflow-outcome-integrity.md)

## Conditional packages

### Failure diagnostics for automated checks

Failure reporting or diagnostics for automated checks, or post-failure cleanup:
[Evidence for investigating check findings and failures](../../../knowledge/software-design/failure-diagnostic-evidence.md).

### GitHub Actions concurrency and cancellation

New GitHub Actions workflows, or changes to triggers, `concurrency`,
cancellation, `workflow_call`, external writes, or supersession behavior:
[Concurrency and cancellation in GitHub Actions](../../../knowledge/github-actions/concurrency-and-cancellation.md).

### GitHub Actions permissions

New GitHub Actions workflows or jobs, `permissions`, or GitHub API steps:
[GitHub Actions permissions](../../../knowledge/github-actions/permissions.md).

### GitHub Actions versions

New GitHub Actions workflows or adding or changing Action, runtime, or tool
versions:
[Version selection in GitHub Actions workflows](../../../knowledge/github-actions/version-selection.md).

### Agent run state and reruns in GitHub Actions

An Agent in GitHub Actions whose decision or requested action affects later
work, external state, publication, or reruns:
[Agent run state and reruns in GitHub
Actions](../../../knowledge/github-actions/agent-run-state-and-reruns.md).

### gh-aw Copilot model compatibility

Model configuration, upgrades, or execution compatibility in a gh-aw workflow
using the Copilot engine:
[gh-aw Copilot model
compatibility](../../../knowledge/github-actions/gh-aw-copilot-model-compatibility.md).

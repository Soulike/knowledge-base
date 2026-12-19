# Automation Handbook

## Foundation

Read all three documents in full for primary automation work (CI/CD pipelines,
GitHub Actions or gh-aw workflows, scheduled jobs, or multi-step automated
workflows); for a scoped question with no concrete automation artifact, match
only the relevant topic(s):

- **Outcome and completion justification** (required work, execution evidence,
  applicability decisions, skips, and missing check results):
  [Outcome integrity in automated
  workflows](../../../knowledge/automation/workflow-outcome-integrity.md)
- **Non-success effects and recovery** (partial or unconfirmed external effects,
  retained work, safe retry, continuation, reconciliation, or repair):
  [Failure and recovery in externally observable
  operations](../../../knowledge/software-design/operation-failure-and-recovery.md)
- **Diagnostic evidence preservation** (evidence an automated check or workflow
  must preserve for later investigation):
  [Evidence for investigating check findings and
  failures](../../../knowledge/software-design/failure-diagnostic-evidence.md)

## Conditional packages

### GitHub Actions permissions

`GITHUB_TOKEN` permissions or permission scopes for a GitHub API operation:
[GitHub Actions permissions](../../../knowledge/github-actions/permissions.md).

### Version selection in GitHub Actions workflows

Declaring or selecting third-party Action, runtime, or tool versions in GitHub
Actions workflows:
[Version selection in GitHub Actions
workflows](../../../knowledge/github-actions/version-selection.md).

### Concurrency and cancellation in GitHub Actions workflows

GitHub Actions workflow triggers, concurrency or cancellation configuration,
reusable (`workflow_call`) workflows, or GitHub Actions release and deployment
jobs:
[Concurrency and cancellation in GitHub
Actions](../../../knowledge/github-actions/concurrency-and-cancellation.md).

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

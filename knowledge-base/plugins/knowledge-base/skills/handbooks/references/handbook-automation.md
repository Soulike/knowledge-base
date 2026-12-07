# Automation Handbook

## Foundation

For primary automation work—including building, maintaining, reviewing, or
diagnosing a CI/CD pipeline, GitHub Actions or gh-aw workflow, scheduled job,
or other multi-step automated workflow—read all three documents in full:

- [Outcome integrity in automated
  workflows](../../../knowledge/automation/workflow-outcome-integrity.md)
- [Failure and recovery in externally observable
  operations](../../../knowledge/software-design/operation-failure-and-recovery.md)
- [Evidence for investigating check findings and
  failures](../../../knowledge/software-design/failure-diagnostic-evidence.md)

For focused learning or explanation without a concrete automation artifact,
match each foundation document individually:

- Whether an automated, GitHub Actions, or gh-aw workflow's reported completion
  or authorization is justified by required work and execution
  evidence—including applicability decisions, skips, and missing check
  results: [Outcome integrity in automated
  workflows](../../../knowledge/automation/workflow-outcome-integrity.md).
- An externally observable automated operation's effects or retained work after
  non-success, or safe retry, continuation, reconciliation, or repair: [Failure
  and recovery in externally observable
  operations](../../../knowledge/software-design/operation-failure-and-recovery.md).
- Which evidence an automated check or workflow must preserve for later
  investigation: [Evidence for investigating check findings and
  failures](../../../knowledge/software-design/failure-diagnostic-evidence.md).

## Conditional packages

### Git change-comparison semantics

When an automated decision compares branches, pull requests, or Git revisions,
or when learning or explaining how such a comparison should work, read [Git
change-comparison
semantics](../../../knowledge/git/change-comparison-semantics.md) in full.

### GitHub Actions permissions

When choosing or diagnosing `GITHUB_TOKEN` permissions or permission scopes for
a GitHub API operation, or when learning or explaining those permissions, read
[GitHub Actions permissions](../../../knowledge/github-actions/permissions.md)
in full.

### Version selection in GitHub Actions workflows

When a GitHub Actions workflow declares a third-party Action, runtime, or tool
version, or when learning or explaining how to select those versions, read
[Version selection in GitHub Actions
workflows](../../../knowledge/github-actions/version-selection.md) in full.

### Agent run state and reruns in GitHub Actions

When an Agent in GitHub Actions inspects a target and its decision or requested
action affects later work, external state, publication, or reruns, or when
learning or explaining that lifecycle, read [Agent run state and reruns in
GitHub Actions](../../../knowledge/github-actions/agent-run-state-and-reruns.md)
in full.

### gh-aw Copilot model compatibility

When configuring, changing, reviewing, upgrading, or diagnosing model execution
in a gh-aw workflow that uses the Copilot engine, or when learning or
explaining that model compatibility, read [gh-aw Copilot model
compatibility](../../../knowledge/github-actions/gh-aw-copilot-model-compatibility.md)
in full.

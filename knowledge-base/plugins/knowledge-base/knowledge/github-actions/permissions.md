# GitHub Actions permission sources

## Scope

This document routes GitHub Actions `GITHUB_TOKEN` permission decisions to the
current GitHub-owned sources defining workflow configuration, operation-specific
access, and authorization diagnostics.

## When to update

Update when GitHub moves or replaces an authoritative source, adds another
permission system applicable to GitHub Actions workflows, or changes how its
documentation exposes operation-specific permission requirements.

## Verify permissions from current sources

Open current official documentation during the task before writing, retaining,
or recommending workflow `permissions`. Never derive access from memory, SDK
method names, REST path categories, or existing workflows.

| Question                                                                                                               | Authoritative source                                                                                                                                                                                                                                                              |
| ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Which permission keys and access levels can a workflow or job declare, and how does GitHub calculate effective access? | [Workflow syntax for `permissions`](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#permissions)                                                                                                                                               |
| Which permission and access level does a REST operation accept?                                                        | The operation's current page in the [GitHub REST API reference](https://docs.github.com/en/rest), plus [Permissions required for GitHub Apps](https://docs.github.com/en/rest/authentication/permissions-required-for-github-apps) when the operation page references that matrix |
| What token access does a third-party action require?                                                                   | The action publisher's current docs, cross-checked against GitHub docs for every GitHub operation the action performs                                                                                                                                                             |
| Why did GitHub reject an authenticated REST request?                                                                   | [Troubleshooting the REST API: Resource not accessible](https://docs.github.com/en/rest/using-the-rest-api/troubleshooting-the-rest-api#resource-not-accessible) and the failed response metadata                                                                                 |

Enumerate every GitHub operation a job can perform, verify each against its
owning source, and grant only the combined access required. When authoritative
sources cannot establish a permission, report the unresolved requirement
without guessing or widening token scope until requests succeed.

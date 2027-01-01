# Concurrency and cancellation in GitHub Actions

## Scope

This document defines design decisions and boundary traps for `concurrency`
groups and cancellation in GitHub Actions: active cancellation versus
serialization from external side-effect safety, key isolation across direct and
reusable (`workflow_call`) triggers, and gate integrity across cancellation.
Platform syntax, expression contexts, and queuing options belong to GitHub's
official workflow documentation.

## When to update

Update when GitHub Actions changes `concurrency` semantics, default
`pending`-run replacement or queuing behavior, `workflow_call` context
inheritance, or cancellation status propagation, or when workflow incidents
expose an unhandled concurrency or cancellation trap.

## Design concurrency from side-effect and supersession safety

Configure concurrency from external side-effect safety and whether a newer run
subsumes older work; consult
[GitHub's workflow concurrency guide](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency)
for current syntax, job- versus workflow-level scope, and `queue` options.

- **Side-effect-free validation (e.g., `pull_request` CI):** Key to the logical
  change unit with `cancel-in-progress: true` so follow-up commits terminate
  superseded runs and save runners and cache writes.
- **Non-idempotent external writes (releases, deployments, package/container
  publications):** Serialize on the target branch, environment, or resource
  with `cancel-in-progress: false`. Enable `cancel-in-progress: true` on a
  state-changing workflow only when interruption cannot strand inconsistent
  external state and a newer run reconciles or subsumes all pending mutations;
  after any interrupted or unconfirmed write, reconcile uncertain effects and
  verify safe repetition before retrying.
- **Default `pending`-run replacement trap:** Under `cancel-in-progress: false`,
  a newly queued run cancels and replaces an existing `pending` run in the same
  group while the active run finishes. Safe for cumulative head-state work
  (e.g., deploying a branch tip), but drops intermediate runs carrying distinct
  per-event tags, targets, or inputs—key groups to the distinct target/input
  unit or configure multi-run queuing per GitHub's documentation.
- **Mixed read-only and write jobs:** Scope serialization to the write job via
  `jobs.<job_id>.concurrency` so independent build or validation jobs are not
  blocked workflow-wide.

## Isolate groups across triggers and reusable workflows

Check every `concurrency.group` expression against every trigger that can enter
the workflow:

- **`pull_request_target` and fork collisions:** On `pull_request_target`,
  `github.ref` resolves to the default branch, causing unrelated PRs to cancel
  each other; `github.head_ref` alone collides across forks sharing a branch
  name. Key PR events on `github.event.pull_request.number` paired with a
  non-empty fallback (`github.ref` for branch pushes or `github.run_id` for
  unkeyed manual runs) when non-PR triggers also apply.
- **`workflow_call` inheritance and self-cancellation:** Per
  [GitHub's reusable workflow reference](https://docs.github.com/en/actions/reference/workflows-and-actions/reusing-workflow-configurations),
  a called (`workflow_call`) workflow inherits its caller's `github` context
  (`github.workflow`, `github.event`, `github.ref`, `github.run_id`). Matching
  `concurrency.group` keys (such as reusing `${{ github.workflow }}`) with
  `cancel-in-progress: true` makes the called workflow cancel its running
  caller. Leave pure `workflow_call` workflows without workflow-level
  `concurrency` so callers own the boundary; when a dual-mode (direct +
  `workflow_call`) workflow must declare concurrency, use prefixes distinct
  from callers and isolate calls from `pull_request` callers or multiple
  jobs/matrix entries in one caller run via explicit caller `inputs` or
  job-level context (PR-number or `github.run_id` fallbacks alone do not
  isolate them).

## Preserve gate integrity across cancellation

Apply
[workflow gate integrity](../automation/workflow-outcome-integrity.md#separate-protected-work-from-status-reporting)
when a final required status job uses `if: ${{ always() }}` or inspects
`needs.<job>.result`: fail on `cancelled` prerequisites and require positive
`success` outcomes rather than `!= 'failure'`, so PR-level cancellation never
turns a cancelled upstream job green on the current head commit.

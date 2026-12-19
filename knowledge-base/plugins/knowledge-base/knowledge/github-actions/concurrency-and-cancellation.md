# Concurrency and cancellation in GitHub Actions

## Scope

This document defines the design decisions and boundary traps for configuring
`concurrency` groups and cancellation behavior in GitHub Actions workflows. It
covers choosing between active-run cancellation and serialization from external
side-effect safety, isolating concurrency keys across direct triggers and
reusable (`workflow_call`) invocations, and preserving status-gate integrity when
runs or upstream jobs are cancelled. Platform syntax, allowed expression
contexts, and queuing options remain owned by GitHub's official workflow
documentation.

## When to update

Update this document when GitHub Actions changes `concurrency` semantics,
default `pending`-run replacement or queuing behavior, `workflow_call` context
inheritance, or cancellation status propagation, or when real workflow incidents
expose an unhandled concurrency or cancellation trap within this scope.

## Design concurrency from side-effect and supersession safety

Treat concurrency configuration as part of initial workflow design rather than
omitting it on validation workflows or applying `cancel-in-progress: true`
uniformly across a repository. Consult [GitHub's workflow concurrency
guide](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency)
for current `concurrency` syntax, job-level versus workflow-level scope, and
`queue` options.

Choose between active cancellation and serialization by whether interrupting an
in-flight run can strand external state and whether a newer run completely
subsumes the work of an older one:

- **Cancel obsolete validation runs:** For side-effect-free validation
  workflows (such as `pull_request` CI checks), key the concurrency group to the
  logical change unit and set `cancel-in-progress: true` so follow-up commits
  terminate superseded runs instead of consuming runners and cache writes.
- **Protect active external writes:** For workflows that perform releases,
  deployments, package or container publications, or other non-idempotent
  external mutations, serialize on the target branch, environment, or resource
  with `cancel-in-progress: false` rather than cancelling active mutations
  mid-flight. Enable `cancel-in-progress: true` on a state-changing workflow
  only when partial interruption cannot leave inconsistent external state and a
  newer run reconciles or subsumes all pending mutations; when an external write
  is interrupted or left unconfirmed, follow [operation failure and recovery](../software-design/operation-failure-and-recovery.md#make-recovery-a-supported-path)
  before retrying.
- **Check `pending`-run superseding semantics:** Under GitHub Actions' default
  `cancel-in-progress: false` behavior, a new queued run cancels and replaces
  an existing `pending` run in the same group while letting the active run
  finish. That replacement is safe when the latest run evaluates cumulative
  head state (such as deploying a branch tip), but drops intermediate work when
  each queued run carries distinct per-event tags, targets, or inputs—in those
  cases, key groups to the distinct target or input unit or configure multi-run
  queuing per GitHub's documentation.

When a workflow mixes read-only build or validation jobs with a serialized
publish or deploy job, consider placing serialization at the write job via
`jobs.<job_id>.concurrency` instead of blocking independent validation work at
the workflow level.

## Isolate groups across triggers and reusable workflows

Design every concurrency group expression against all triggers that can enter
the workflow:

- **Avoid cross-PR or missing-property collisions:** On `pull_request_target`,
  `github.ref` resolves to the repository's default branch rather than a
  pull-request merge ref, so keying on `github.ref` makes separate pull requests
  cancel one another;
  keying on `github.head_ref` alone can also collide across forks with matching
  branch names. Prefer the pull-request identifier (such as
  `github.event.pull_request.number`) for pull-request events, paired with a
  non-empty fallback (such as `github.ref` for branch pushes or `github.run_id`
  for unkeyed manual runs) whenever the workflow also supports non-PR events.
- **Prevent `workflow_call` inheritance collisions and self-cancellation:** Per
  [GitHub's reusable workflow reference](https://docs.github.com/en/actions/reference/workflows-and-actions/reusing-workflow-configurations),
  a called (`workflow_call`) workflow inherits its caller's `github` context,
  including `${{ github.workflow }}`, `github.event`, `github.ref`, and
  `github.run_id`. Reusing `${{ github.workflow }}` in both caller and called
  `concurrency.group` definitions with `cancel-in-progress: true` causes the
  called workflow to cancel its already-running caller. Prefer leaving pure
  `workflow_call` workflows free of workflow-level `concurrency` so each caller
  owns its concurrency boundary; when a workflow supports both direct triggers
  and `workflow_call` and must declare concurrency itself, keep prefixes
  distinct from callers and do not assume PR-number or `github.run_id`
  fallbacks alone isolate calls made from `pull_request` callers or from
  multiple jobs or matrix entries within one caller run (distinguish via
  explicit caller `inputs` or job-level context instead).

## Preserve gate integrity across cancellation

When a final required status gate uses `if: ${{ always() }}` (or inspects
`needs.<job>.result`) to aggregate upstream checks, keep `cancelled`
prerequisites explicitly failing the gate—require positive `success` outcomes
rather than only checking `!= 'failure'`—and coordinate PR-level concurrency
cancellation with [workflow outcome integrity](../automation/workflow-outcome-integrity.md#separate-protected-work-from-status-reporting)
so cancellation supersedes obsolete commits cleanly without turning a
cancelled upstream job into a passing gate on the current head commit.

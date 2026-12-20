# Automation and CI checklist

Evaluate CI/CD pipelines, GitHub Actions and agentic workflows (such as
`gh-aw`), and build or release automation for outcome integrity,
least-privilege configuration, determinism, and safe reruns.

## What to inspect

- **Workflow job graphs and gate wiring:** Trace triggers, event/branch/draft
  guards, `needs:` chains, `if:` expressions (`always()`, `failure()`,
  `cancelled()`, skipped-job propagation), matrix `fail-fast` settings, and
  required-check or release-gate aggregation jobs.
- **Permissions, credentials, and checkout topology:** Inspect workflow- and
  job-level `permissions:` scoping, explicit checkout `persist-credentials`,
  ref pinning, `checkout: false` paired with explicit checkouts, and path
  resolution for reusable or cross-repository callers.
- **Concurrency and cancellation boundaries:** Inspect both workflow-level and
  `jobs.<job_id>.concurrency` settings across every trigger (PR, `merge_group`,
  push, tag, manual dispatch, `pull_request_target`, and `workflow_call`)
  against whether each job is side-effect-free or performs external writes.
- **Compiled workflows, artifacts, caches, and runner preconditions:** Check
  source-vs.-compiled workflow lockfile parity (such as `gh-aw` workflows),
  shared import consistency across entry workflows, runtime mounts and path
  assumptions, safe-output configuration, build determinism, cache key scoping
  and invalidation, artifact upload/download contracts (`if-no-files-found`),
  and steps running before package installation. Check comparison-base
  repository compiler/tooling contracts and accepted ADRs before judging
  intentional version pins or compiled lockfile conventions.
- **PR diff-base calculation and rerun state:** Inspect scripts or steps
  computing changed files or diffs, checkout fetch depth for `merge-base`
  resolution, baseline metadata ref alignment, shell failure propagation
  (`set -e`/`pipefail`), and transient directory or generated-artifact state
  across failed-job reruns.

## Defect signals

- Gate or release jobs using `if: always()`, `!= 'failure'`, or incomplete
  `needs.<job>.result` checks where a skipped, cancelled, or failed upstream
  job still yields a green status or executes a release step.
- Overly broad workflow- or job-level `permissions:`, missing event/branch/
  draft guards, missing `persist-credentials: false` leaving credentials on
  disk for subsequent steps, or unpinned mutable refs where pinning applies.
- Side-effect-free validation workflows or jobs (PR, `merge_group`, read-only
  branch checks) omitting `concurrency` or leaving `cancel-in-progress` unset
  (`false`), allowing superseded runs to keep consuming runners and caches.
- Misconfigured concurrency: `cancel-in-progress: true` interrupting
  non-idempotent external writes, deployments, or releases mid-flight; default
  `pending`-run replacement dropping distinct queued tags or inputs;
  `pull_request_target` keying on `github.ref` or unisolated `github.head_ref`
  causing cross-PR collisions; `workflow_call` inheriting caller `github.*`
  context (such as `github.workflow`) into collisions or self-cancellation; or
  workflow-level serialization blocking independent read-only jobs that belong
  outside a job-scoped `jobs.<job_id>.concurrency` write lock.
- Source-vs.-compiled lockfile drift, mismatched shared imports across entry
  workflows, broken runtime mount or caller-relative paths in reusable or
  cross-repository invocations, mismatched artifact names or missing
  `if-no-files-found` handling, unscoped or non-invalidating cache keys, or
  pre-install steps importing workspace packages before installation.
- PR diff computation using two-dot `target_tip..head` ranges (surfacing
  post-fork target commits as phantom deletions), shallow checkouts unable to
  resolve `merge-base`, silent fallback from failed `merge-base` resolution to
  a two-dot diff, or baseline metadata read from a different ref than the
  diff comparison.
- Reruns leaving stale staged directories or generated artifacts, duplicating
  external side effects, or swallowing shell exit codes without `set -e` /
  `pipefail`.

## Severity calibration

- **`High` (blocking):** False-green required checks or release gates (where
  failed, skipped, or cancelled upstream stages still pass or release);
  workflow privilege escalations or unguarded write permissions on untrusted
  triggers; `cancel-in-progress: true` cancelling non-idempotent external
  writes, releases, or deployments mid-flight; or broken PR diff-base
  calculations (two-dot target diffs, shallow `merge-base` silent fallbacks, or
  mismatched baseline refs) that corrupt diff inputs or gates.
- **`Medium` (blocking):** Missing safe cancellation concurrency on
  supersedable validation workflows or jobs; misconfigured concurrency causing
  cross-PR collisions, `workflow_call` self-cancellation, dropped distinct
  queued inputs, or workflow-level blocking of independent read-only jobs;
  compiled workflow or lockfile drift and shared-import divergence;
  non-idempotent reruns or swallowed step/shell failure exit codes; broken
  artifact (`if-no-files-found`, naming), cache-invalidation, build-determinism,
  cross-repository caller path, or pre-install dependency contracts; or missing
  `persist-credentials: false` / trigger guards expanding unnecessary
  credential or execution scope.
- **`Low` (optional):** Optional runner-time or cache-efficiency tweaks and
  stylistic YAML reorganization when gate integrity, least-privilege scoping,
  concurrency safety, lockfile parity, diff-base accuracy, and rerun
  idempotency are already satisfied.

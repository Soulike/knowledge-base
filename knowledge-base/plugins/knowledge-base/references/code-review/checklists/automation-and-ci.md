# Automation and CI checklist

Evaluate CI/CD pipelines, GitHub Actions and agentic workflows (such as
`gh-aw`), and build or release automation for outcome integrity,
least-privilege configuration, determinism, and safe reruns.

## Focus areas

- **Workflow outcome and gate integrity:** Inspect `needs:`, `if:` conditions
  (especially `always()`, `failure()`, `cancelled()`, and skipped-job
  propagation), matrix `fail-fast`, and required-check or release-gate wiring.
  Catch false-green traps where a skipped, cancelled, or failed upstream stage
  still allows a gate or release job to succeed.
- **Least-privilege permissions and trigger hygiene:** Verify job- and
  workflow-level `permissions:` scoping, event/branch/draft guards, and explicit
  checkout `persist-credentials: false` and ref pinning where appropriate.
- **Concurrency and cancellation:** Check both missing and misconfigured
  controls separately:
  - _Missing cancellation on safely supersedable work:_ Side-effect-free
    validation workflows or jobs (such as PR, `merge_group`, or read-only
    branch checks) that omit `concurrency` or leave `cancel-in-progress` unset
    (`false`), letting superseded runs continue consuming runners and caches.
  - _Misconfigured concurrency or cancellation:_ Configured settings that break
    safety or correctness—such as `cancel-in-progress: true` interrupting
    non-idempotent external writes mid-flight, default `pending`-run
    replacement dropping distinct queued tags or inputs, `pull_request_target`
    `github.ref` or unisolated `github.head_ref` cross-PR collisions,
    `workflow_call` inherited `github.*` context collisions or
    self-cancellation, or workflow-level serialization needlessly blocking
    independent read-only jobs instead of scoping `jobs.<job_id>.concurrency`
    to the write job.
- **Compiled or generated workflow consistency:** Check source-vs.-compiled
  lockfile synchronization (such as `gh-aw` workflows), shared import parity
  across entry workflows, explicit checkout topology (`checkout: false` and
  explicit checkouts), runtime mounts and path assumptions, safe-output
  configuration, and compiler/tool version pinning.
- **Build, packaging, artifacts, and caching:** Verify deterministic builds,
  cache key scoping and invalidation, artifact upload/download naming and
  missing-file handling (`if-no-files-found`), reusable or cross-repository
  caller path resolution, and zero-dependency assumptions for steps that run
  before package installation.
- **PR and branch diff endpoints:** When a workflow or script computes changed
  files or diffs for a pull request, verify that it matches the task's
  comparison semantics (avoiding two-dot `target_tip..head` diffs that surface
  post-fork target commits as phantom deletions), ensures fetch history deep
  enough to resolve `merge-base` (failing closed rather than silently falling
  back to a two-dot diff), and keeps baseline metadata reads aligned with the
  selected comparison.
- **Rerun idempotency and failure visibility:** Confirm that rerunning failed
  jobs or workflows cleanly resets transient state (staged directories,
  generated artifacts) without leaving stale files, duplicating side effects,
  or hiding failure causes behind swallowed exit codes (`set -e`/`pipefail`).

## Evidence and verification bar

- Trace every finding to the exact workflow job graph, step expression,
  checkout ref, artifact contract, or shell invocation and explain the concrete
  trigger scenario (such as a diverged target branch, shallow checkout,
  concurrent push, skipped dependency, rerun, cross-repo caller, or uninstalled
  `node_modules` environment) that breaks it.
- Verify repository compiler/tooling contracts and ADRs before flagging
  intentional workflow conventions (such as pinned versions or compiled lock
  structure).

# Automation and CI checklist

Evaluate CI/CD pipelines, GitHub Actions and agentic workflows (such as
`gh-aw`), and build or release automation for outcome integrity,
least-privilege configuration, determinism, and safe reruns.

## What to inspect

- **Workflow execution boundaries:** Trace triggers, job dependency graphs,
  permission, credential, and checkout topology, workflow- vs. job-level
  concurrency against side-effect-free versus mutating jobs, compiled
  lockfiles/shared imports, caches/artifacts, pre-install steps, PR diff-base
  scripts, and rerun state.
- **Repository tooling baselines:** Check the review mode's authoritative
  compiler/tooling contracts and accepted ADRs before judging intentional
  version pins or compiled workflow lockfile conventions.

## Defect signals

- **Gate and privilege traps:** Gate or release jobs using `if: always()`,
  `!= 'failure'`, or incomplete `needs.<job>.result` checks letting failed,
  skipped, or cancelled upstream stages pass or release; matrix `fail-fast`
  misuse; overly broad `permissions:`; missing event/branch/draft guards;
  missing `persist-credentials: false`; or unpinned mutable refs.
- **Concurrency and cancellation faults:** Missing safe cancellation
  concurrency on supersedable validation work; active cancellation interrupting
  non-idempotent external writes, deployments, or releases; unintended
  `pending`-run replacement dropping distinct queued tags or inputs; trigger or
  reusable-workflow (`workflow_call`) concurrency-key collisions or
  self-cancellation; or workflow-level serialization blocking independent
  read-only jobs.
- **Parity, packaging, cache, and runner hazards:** Source-vs.-compiled
  lockfile drift (`gh-aw`), mismatched shared imports, broken runtime mount,
  safe-output, or reusable/cross-repo caller paths, mismatched artifact names
  or missing `if-no-files-found` handling, unscoped or non-invalidating cache
  keys, non-deterministic builds, or pre-install steps importing workspace
  packages.
- **Diff-base and rerun faults:** Wrong PR diff-base semantics or silent
  shallow-checkout fallback corrupting diffs, baseline metadata read from a
  different ref than the diff, stale rerun directories or duplicated side
  effects, or swallowed shell exit codes lacking `set -e`/`pipefail`.

## Severity calibration

- **`High` (blocking):** False-green required checks or release gates;
  privilege escalations or unguarded write permissions on untrusted triggers;
  `cancel-in-progress: true` cancelling non-idempotent writes, releases, or
  deployments; or broken PR diff-base calculations corrupting diff inputs or
  gates.
- **`Medium` (blocking):** Missing safe cancellation concurrency on
  supersedable validation work; other concurrency misconfigurations;
  compiled/lockfile or shared-import drift; non-idempotent reruns or swallowed
  exit codes; or broken artifact, cache, determinism, cross-repo path,
  pre-install, credential-scoping, or trigger-guard contracts.
- **`Low` (optional):** Optional runner-time or cache-efficiency tweaks and
  YAML reorganization when gate integrity, least privilege, concurrency,
  lockfile parity, diff-base accuracy, and rerun idempotency already hold.

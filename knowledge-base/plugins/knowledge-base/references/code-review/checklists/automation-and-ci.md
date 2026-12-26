# Automation and CI checklist

Evaluate CI/CD pipelines, GitHub Actions and agentic workflows (such as
`gh-aw`), and build or release automation for outcome integrity,
least-privilege configuration, determinism, and safe reruns.

## What to inspect

- **Workflow execution boundaries:** Trace triggers, job dependency graphs,
  `permissions:` and checkout topology (`checkout: false`, credentials, pins),
  compiled lockfiles/shared imports, caches/artifacts, pre-install steps, PR
  diff-base scripts, and rerun state.
- **Concurrency and cancellation:** Apply the
  [supersession and side-effect rules](../../../knowledge/github-actions/concurrency-and-cancellation.md#design-concurrency-from-side-effect-and-supersession-safety)
  to active and pending runs. Check whether a newer run covers all required
  work, whether interrupted writes leave safe, reconcilable state, and which
  jobs workflow- or job-level serialization holds back.
- **Repository tooling baselines:** Check the review mode's authoritative compiler/tooling
  contracts and accepted ADRs before judging intentional version pins or
  compiled workflow lockfile conventions.

## Defect signals

- **Gate and privilege traps:** Gate or release jobs using `if: always()`,
  `!= 'failure'`, or incomplete `needs.<job>.result` checks letting failed,
  skipped, or cancelled upstream stages pass or release; matrix `fail-fast`
  misuse; overly broad `permissions:`; missing event/branch/draft guards;
  missing `persist-credentials: false`; or unpinned mutable refs.
- **Concurrency and cancellation faults:** Active cancellation or pending-run
  replacement dropping required work (such as distinct queued tags);
  interrupted writes that can leave inconsistent external state; obsolete
  validation runs or workflow-level serialization causing a missed scheduling
  requirement; `pull_request_target` keying on `github.ref` or
  unisolated `github.head_ref` causing cross-PR collisions; `workflow_call`
  inheriting caller `github.*` context (such as `github.workflow`) into
  collisions or self-cancellation.
- **Parity, packaging, cache, and runner hazards:** Source-vs.-compiled
  lockfile drift (`gh-aw`), mismatched shared imports, broken runtime mount,
  safe-output, or reusable/cross-repo caller paths, mismatched artifact names
  or missing `if-no-files-found` handling, unscoped or non-invalidating cache
  keys, non-deterministic builds, or pre-install steps importing workspace
  packages.
- **Diff-base and rerun faults:** Two-dot `target_tip..head` PR diffs
  surfacing post-fork target commits as phantom deletions, shallow checkouts
  falling back silently from failed `merge-base` to two-dot diffs, baseline
  metadata read from a different ref than the diff, stale rerun directories or
  duplicated side effects, or swallowed shell exit codes lacking
  `set -e`/`pipefail`.

## Severity calibration

- **`High` (blocking):** False-green required checks or release gates;
  privilege escalations or unguarded write permissions on untrusted triggers;
  cancellation that can strand inconsistent external state or break a required
  gate; or broken PR diff-base calculations corrupting diff inputs or gates.
- **`Medium` (blocking):** Other confirmed concurrency defects;
  compiled/lockfile or shared-import drift; non-idempotent reruns or swallowed
  exit codes; or broken artifact, cache, determinism, cross-repo path,
  pre-install, credential-scoping, or trigger-guard contracts.
- **`Low` (optional):** Cancellation or serialization tuning, runner-time or
  cache-efficiency tweaks, and YAML reorganization when workflow contracts
  already hold.

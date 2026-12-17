# 0009: Automate plugin version bumps on main after pull-request merge

## Status

Accepted. Amends plugin version allocation timing in
[ADR 0007](0007-organize-knowledge-base-as-isomorphic-plugins.md) while
preserving independent per-plugin `Asia/Shanghai` calendar versions
(`YYYY.M.D-seq`) and the versioned content directories (`knowledge/`,
`references/`, `skills/`).

## Context

Under [ADR 0007](0007-organize-knowledge-base-as-isomorphic-plugins.md), every
pull request modifying a marketplace plugin's `knowledge/`, `references/`, or
`skills/` directory had to compute and commit the next calendar version in that
plugin's `plugin.json` before merging, and pull-request CI verified that the
committed version matched the exact next release relative to the current `main`
tip.

In practice, this serialized pull requests targeting the same plugin. Whenever
concurrent pull requests edited the base `knowledge-base` plugin (or any shared
sibling plugin), they conflicted on the same `version` line in `plugin.json`
and raced for the same sequence number. Merging one pull request invalidated
in-flight reviews and forced repeated rebases, manual version regeneration, and
CI reruns.

Target clients (Codex and GitHub Copilot CLI) still rely on distinct,
monotonically increasing `plugin.json` `version` values to detect and cache
updated plugin revisions on `main`.

## Decision

Move plugin version allocation out of pull requests and into a post-merge
automated release workflow on `main`:

1. **Pull-request version immutability guard.** Invert
   [`knowledge-base/tools/version/check.ts`](../../knowledge-base/tools/version/check.ts)
   (invoked by [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml)) to
   reject edits to existing plugins' `version` fields relative to
   `merge-base(target, head)`. Non-version manifest fields and plugin content
   remain freely editable, deleted plugins are permitted, target-only post-merge
   releases after fork do not fail in-flight pull requests, and unreachable
   merge bases fail closed. Newly added marketplace plugins (absent at both
   `merge-base` and `target`) must declare the exact `"0.0.0"` placeholder
   version so local install smoke tests succeed without guessing a future
   release date or sequence. Remove the local `knowledge-base-version:update`
   script from [`package.json`](../../package.json).
2. **Stateless post-merge release CLI.** Replace the local updater with the
   zero-dependency Node.js release CLI
   [`knowledge-base/tools/version/release.ts`](../../knowledge-base/tools/version/release.ts),
   runnable directly without installing workspace dependencies. For every plugin
   in [`.claude-plugin/marketplace.json`](../../.claude-plugin/marketplace.json)
   at `HEAD`, it unconditionally releases non-calendar versions (including
   `"0.0.0"`) to `YYYY.M.D-1` in `Asia/Shanghai`, and for calendar-versioned
   plugins walks `main`'s `--first-parent` history to find the oldest contiguous
   commit establishing the current `version` (tracking directory relocations
   through historical marketplace manifests). It bumps a plugin only when the
   net diff to `HEAD` changes files under `knowledge/`, `references/`, or
   `skills/` (so edited-then-reverted content is a clean no-op) and fails closed
   if the execution date predates any bumped plugin's current version date.
   Affected manifests are pre-validated before writing and committed together in
   one `[skip ci]` commit.
3. **Post-merge workflow, GitHub App ruleset bypass, and bounded recovery.**
   Add
   [`.github/workflows/release-plugin-versions.yml`](../../.github/workflows/release-plugin-versions.yml),
   triggered on every `push` to `main` (with no `paths` filter so subsequent
   non-plugin merges still heal stranded changes) and on `workflow_dispatch`,
   using workflow-level `concurrency` with `cancel-in-progress: true` and
   `fetch-depth: 0`. Mint a short-lived installation token scoped strictly to
   `permission-contents: write` via `actions/create-github-app-token@v3` using
   the `BOT_APP_ID` Actions variable and `BOT_PRIVATE_KEY` Actions secret,
   configure the bot commit identity, and authorize that App integration in the
   `main` branch ruleset's `bypass_actors` while disabling strict up-to-date
   status-check enforcement on `main`. Include a defense-in-depth guard skipping
   pushes authored by the App bot alongside `[skip ci]`. Inside
   [`release.ts`](../../knowledge-base/tools/version/release.ts), classify push
   failures structurally with `git ls-remote`: reconcile an already-landed
   commit as published, exit `0` without retrying when remote `main` has
   advanced (`superseded`), and otherwise retry once in-step before failing
   non-zero. When the `bump` job fails without being canceled, a separate
   `retry` job scoped to `GITHUB_TOKEN` (`actions: write`, `contents: read`)
   checks whether `refs/heads/main` is still at the evaluated SHA and dispatches
   at most 2 cross-run `workflow_dispatch` retries (3 runs total); exhausted or
   persistent failures stay visibly red so GitHub Actions notifies the
   maintainer.
4. **Independent post-merge `main` tooling health check.** Keep
   [`.github/workflows/tooling-checks.yml`](../../.github/workflows/tooling-checks.yml)
   strictly `workflow_call`-only to avoid reusable-workflow concurrency
   collisions with pull-request runs of
   [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml), and add a
   cancel-in-progress caller at
   [`.github/workflows/main-checks.yml`](../../.github/workflows/main-checks.yml)
   triggered on `push` to `main`. Bot `[skip ci]` release commits skip it
   automatically, while cross-PR semantic regressions made reachable by
   disabling strict up-to-date PR enforcement surface immediately via Actions
   failure notifications without slowing or blocking version publication.

## Considered Options

- **Keep manual PR-time version bumps.** Preserves zero-push automation on
  `main`, but leaves concurrent pull requests contending on `plugin.json`
  `version` lines and invalidating reviews on every merge.
- **Promote through a two-branch (`staging -> main`) release pipeline.** Avoids
  bot pushes directly to `main`, but adds branch-promotion lag, splits human
  inspection across two default-like branches, and introduces unnecessary
  operational weight for a single-maintainer marketplace.
- **Adopt GitHub Merge Queue.** Eliminates cross-PR semantic drift before merge,
  but GitHub Merge Queue is unavailable for personal user-owned repositories and
  conflicts with post-merge commits pushed directly onto `main`.
- **Bypass the `main` ruleset with `GITHUB_TOKEN` or a workflow allowlist.**
  GitHub branch rulesets cannot exempt `GITHUB_TOKEN` or individual workflows;
  bypassing requires an explicit actor such as a dedicated minimal-permission
  GitHub App integration.
- **Add a scheduled (`cron`) fallback sweep on `main`.** Adds recurring
  concurrency cancellation noise when stateless `--first-parent` backtracking
  already self-heals on manual workflow rerun or any subsequent push to `main`.

## Consequences

- Parallel pull requests touching the same plugin no longer conflict on
  `plugin.json` `version` fields or require rebasing after unrelated plugin
  merges.
- Contributors and maintenance Agents never run local version-bump commands;
  they leave existing plugin versions unchanged and declare `"0.0.0"` only for
  newly added plugins.
- Disabling strict up-to-date branch enforcement on `main` increases merge
  throughput at the cost of a small window for cross-PR semantic regressions,
  mitigated immediately by
  [`.github/workflows/main-checks.yml`](../../.github/workflows/main-checks.yml).
- Repository administration maintains the dedicated GitHub App credentials
  (`BOT_APP_ID` variable and `BOT_PRIVATE_KEY` secret) and its `main` ruleset
  bypass entry; App permissions remain scoped strictly to repository contents,
  while cross-run retry dispatch uses `GITHUB_TOKEN`.

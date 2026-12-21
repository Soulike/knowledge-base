# GitHub pull-request review specifics

Read this reference when `workflow-review-pull-request` targets a pull request
hosted on GitHub. It owns GitHub-specific tooling, comparison-endpoint
quirks, inline comment anchoring, and review-event constraints while
`workflow-review-pull-request` owns the review procedure and publication
authority.

## Tooling discovery

Prefer authenticated `gh` CLI commands (`gh pr view`, `gh pr diff`, `gh api`)
or read-only GitHub MCP tools available in the active environment. Pass the
explicit repository (`-R owner/repo` or explicit owner/repo arguments) when
operating outside a matching local checkout. If GitHub CLI or MCP tools are
unavailable, unauthenticated, or lack repository access, stop and ask the user
how to proceed (or fail closed non-interactively).

## Comparison endpoints and three-dot diff semantics

Apply [Selecting Git change comparison endpoints](../../../knowledge/git/change-comparison-semantics.md)
with GitHub's PR model:

- GitHub's pull-request Files Changed view and `gh pr diff` display a
  three-dot comparison (`merge-base(base, head)..head`), whereas PR metadata
  and Actions payloads expose the target branch tip (`baseRefOid` /
  `base.sha`) alongside `headRefOid` / `head.sha`.
- Fetch minimal immutable revision metadata first—before reading PR prose in
  Pass 1—such as:
  `gh pr view <number> -R <owner/repo> --json baseRefOid,headRefOid,baseRefName,headRefName,state,isDraft,url`.
- Read comparison-base repository instructions and baseline files from the
  revision matching the review's comparison contract (avoid mixing a
  merge-base diff with baseline metadata from an unrelated moving tip).
- When working inside a matching local checkout, inspect the PR without
  switching branches or mutating the working tree: fetch
  `refs/pull/<number>/head` (or the exact `headRefOid`) into Git objects with
  `git fetch --no-write-fetch-head --no-tags --no-auto-maintenance origin refs/pull/<number>/head`
  (batching multiple PR refs into one orchestrator fetch during multi-PR runs)
  and inspect directly by immutable commit SHA (`git diff`, `git merge-base`,
  `git show`) rather than reading shared `FETCH_HEAD`, never writing
  credentials into `.git/config`. If local history cannot resolve
  `merge-base(baseRefOid, headRefOid)` (for example in a shallow clone), deepen
  history or inspect the PR diff through GitHub's API rather than silently
  substituting two-dot `baseRefOid..headRefOid`.

## Reading PR context, checks, and prior reviews

Preserve Pass 1 code-first discipline: defer reading PR title, body, commit
prose, issue comments, review summaries, and review threads until Pass
2—except for inspecting a prior review's `commit_id` when checking incremental
eligibility.

During Pass 2, gather complete PR context via `gh` or GitHub MCP:

- PR title, body, commit messages, linked issues, and timeline/issue comments;
- Reviews and inline review comments (`repos/{owner}/{repo}/pulls/{number}/reviews`
  and `/comments`), plus thread resolution and outdated status where GraphQL
  or MCP exposes them; and
- Commit check runs and commit statuses for the exact reviewed `headRefOid`
  (`repos/{owner}/{repo}/commits/{head_sha}/check-runs` and `/status`).

## Inline comment anchoring and consolidated publication

When the user explicitly authorizes publishing the review to GitHub:

- **Submit one consolidated Pull Request Review**
  (`POST /repos/{owner}/{repo}/pulls/{number}/reviews`) combining the review
  body and inline comments rather than posting scattered standalone comments.
- **Pin `commit_id` explicitly** to the exact reviewed `headRefOid` so GitHub
  cannot anchor comments onto a newer commit.
- **Anchor inline comments strictly to lines present in the PR diff hunk:**
  follow
  [Code review output](../../../references/code-review/review-output.md#4-findings)
  to decide which findings go inline versus in the review body. For inline
  comments, use `side: "RIGHT"` for added or context lines in `head`
  (`side: "LEFT"` for removed lines, and `start_line` + `start_side` with
  `line` + `side` for multi-line ranges contained within one hunk); route any
  finding that GitHub cannot anchor to a single hunk (or any batch overflow) to
  the consolidated review body rather than dropping it or failing submission.
- **Use `suggestion` code fences only for exact single-hunk `RIGHT`-side
  edits** whose replacement lines you verified directly against `head`.

## Review event rules and pre-publish freshness

Apply [Human decision authorization](../../../knowledge/software-design/human-decision-authorization.md)
to GitHub's review events:

- **`event: "COMMENT"`** is the default non-binding publication event whenever
  the user authorizes publishing without specifying a formal review decision.
- **`event: "APPROVE"`** and **`event: "REQUEST_CHANGES"`** require explicit
  user authorization for that specific formal decision.
- **Self-PR restriction:** GitHub rejects `APPROVE` and `REQUEST_CHANGES` when
  the authenticated actor is the PR author (allowing only `COMMENT`). If the
  authenticated user authored the PR and requested `APPROVE` or
  `REQUEST_CHANGES`, halt remote publication, deliver the local review, report
  that GitHub restriction clearly, and ask how to proceed (for example whether
  to publish as `COMMENT` instead) rather than silently substituting `COMMENT`
  or publishing partially.
- **Pre-publish freshness check:** Immediately before calling the review
  submission API, re-read `headRefOid` and `state` via `gh pr view` or GitHub
  MCP. If `headRefOid` changed or `state` is no longer `OPEN`, abort
  publication, deliver the local findings, and report the state change.
- **Post-publish verification:** Confirm the returned review ID/URL and
  comment count (or re-read the PR's reviews when response details are
  incomplete) before reporting publication complete.

# GitHub pull-request review specifics

This reference covers GitHub-specific acquisition and publication procedures.
[Review a pull request](../SKILL.md) owns the review procedure and publication
authority.

## Read-only review

### Tooling discovery

Prefer authenticated `gh` CLI commands (`gh pr view`, `gh pr diff`, `gh api`)
or read-only GitHub MCP tools available in the active environment. Pass the
explicit repository (`-R owner/repo` or explicit owner/repo arguments) when
operating outside a matching local checkout. If GitHub CLI or MCP tools are
unavailable, unauthenticated, or lack repository access, stop and ask the user
how to proceed (or fail closed non-interactively).

### Comparison endpoints and three-dot diff semantics

Apply [Selecting Git change comparison endpoints](../../../knowledge/git/change-comparison-semantics.md)
with GitHub's PR model:

- GitHub's pull-request Files Changed view and `gh pr diff` display a
  three-dot comparison (`merge-base(base, head)..head`), whereas PR metadata
  and Actions payloads expose the target branch tip (`baseRefOid` /
  `base.sha`) alongside `headRefOid` / `head.sha`.
- During [Sensing](../../../references/code-review/stages/sensing.md), fetch
  minimal immutable revision metadata first—before reading PR prose—such as:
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

### Reading PR context, checks, and prior reviews

Preserve Sensing code-first discipline: defer reading PR title, body, commit
prose, issue comments, review summaries, and review threads until
[Justification](../../../references/code-review/stages/justification.md)—except
for inspecting a prior review's `commit_id` when checking incremental
eligibility.

During Justification, gather complete PR context via `gh` or GitHub MCP:

- PR title, body, commit messages, linked issues, and timeline/issue comments;
- Reviews and inline review comments (`repos/{owner}/{repo}/pulls/{number}/reviews`
  and `/comments`), plus thread resolution and outdated status where GraphQL or
  MCP exposes them (checking commenter/reviewer identity and repository role
  such as `author_association` across comments and reviews when assessing
  [human decision-owner authority](../../../references/code-review/stages/justification.md#human-decision-owner-authority));
  and
- Commit check runs and commit statuses for the exact reviewed `headRefOid`
  (`repos/{owner}/{repo}/commits/{head_sha}/check-runs` and `/status`).

## Publication choices

Apply [Human decision authorization](../../../knowledge/software-design/human-decision-authorization.md)
to GitHub's review events:

- **`event: "COMMENT"`** is the default non-binding publication event whenever
  the user authorizes publishing without specifying a formal review decision.
- **`event: "APPROVE"`** and **`event: "REQUEST_CHANGES"`** require explicit
  user authorization for that specific formal decision.
- **Self-PR restriction:** Offer only comments for publication when the
  authenticated actor is the PR author: GitHub rejects `APPROVE` and
  `REQUEST_CHANGES` in that case. If the user requested either event, halt
  remote publication, deliver the local review, report the restriction, and
  ask how to proceed rather than silently substituting `COMMENT` or publishing
  partially.

## Authorized publication

### Inline comment anchoring and consolidated publication

When the user explicitly authorizes publishing the review to GitHub:

- **Submit one consolidated Pull Request Review**
  (`POST /repos/{owner}/{repo}/pulls/{number}/reviews`) combining the review
  body and inline comments rather than posting scattered standalone comments.
- **Pin `commit_id` explicitly** to the exact reviewed `headRefOid` so GitHub
  cannot anchor comments onto a newer commit.
- **Anchor inline comments strictly to lines present in the PR diff hunk:**
  follow
  [Code review output](../../../references/code-review/review-output.md#remote-finding-placement)
  to decide which findings go inline versus in the review body. For inline
  comments, use `side: "RIGHT"` for added or context lines in `head`
  (`side: "LEFT"` for removed lines, and `start_line` + `start_side` with
  `line` + `side` for multi-line ranges contained within one hunk); route any
  finding that GitHub cannot anchor to a single hunk (or any batch overflow) to
  the consolidated review body rather than dropping it or failing submission.
- **Use `suggestion` code fences only for exact single-hunk `RIGHT`-side
  edits** whose replacement lines you verified directly against `head`.

### Freshness and verification

- **Pre-publish freshness check:** Immediately before calling the review
  submission API, re-read `headRefOid` and `state` via `gh pr view` or GitHub
  MCP. If `headRefOid` changed or `state` is no longer `OPEN`, abort
  publication, deliver the local findings, and report the state change.
- **Post-publish verification:** Confirm the returned review ID/URL and
  comment count (or re-read the PR's reviews when response details are
  incomplete) before reporting publication complete.

# Azure DevOps pull-request review specifics

Read this reference when `workflow-review-pull-request` targets a pull request
hosted on Azure DevOps (Azure Repos). It owns Azure DevOps tooling,
comparison-endpoint inspection, comment-thread status rules, and reviewer vote
constraints while `workflow-review-pull-request` owns the review procedure and
publication authority.

## Tooling discovery

Prefer authenticated Azure DevOps CLI commands (`az repos pr`), Azure DevOps
MCP Server tools, or Azure DevOps Git REST API endpoints
(`_apis/git/repositories/{repositoryId}/pullRequests/{pullRequestId}/...`)
available in the active environment. Pass explicit organization, project, and
repository identifiers when operating outside a matching local checkout. If
Azure DevOps tooling is unavailable, unauthenticated, or lacks repository
access, stop and ask the user how to proceed (or fail closed
non-interactively).

## Comparison endpoints and PR context

Apply
[Selecting Git change comparison endpoints](../../../knowledge/git/change-comparison-semantics.md)
with Azure Repos' pull-request model:

- Fetch minimal immutable revision metadata first—before reading PR prose in
  Pass 1—such as `lastMergeSourceCommit.commitId`,
  `lastMergeTargetCommit.commitId`, `status`, `isDraft`, `sourceRefName`, and
  `targetRefName` (and PR iterations when checking diff updates or incremental
  eligibility).
- Read pre-change baseline files from the revision matching the PR diff's
  comparison starting point while loading trusted governing repository
  instructions and policies from the immutable target tip (such as
  `lastMergeTargetCommit.commitId`, never `lastMergeSourceCommit.commitId`),
  without switching branches or modifying the local working tree.
- Preserve Pass 1 code-first discipline: defer reading PR title, description,
  linked work items, review threads, and policy/build evaluations until Pass 2,
  except inspecting a prior review thread's commit or iteration context when
  checking incremental eligibility.

## Comment thread status: `Active` vs. `Closed`

Unlike platforms with a separate status-less review summary body, Azure Repos
represents every pull-request comment—including top-level Overview comments
(`threadContext: null`) and file/line-anchored comments—as a
`GitPullRequestCommentThread` with a `CommentThreadStatus`. Both the web UI and
tools such as the Azure DevOps MCP Server default newly created threads to
`Active`. When the target branch enforces **Check for comment resolution** as
required, unresolved `Active` threads block PR completion.

When publishing an authorized review to Azure DevOps, choose thread status by
whether the thread requires author action or disposition—never by whether a
finding is blocking versus non-blocking severity:

- **`Active` (`status: "active"` / `1`) — actionable feedback:** Use `Active`
  for every thread carrying review findings that need author response, code
  changes, or explicit disposition (`Resolved`, `Won't fix`, `By design`). This
  includes **all** severity tiers (`High`, `Medium`, `Low`, and `Nit`), whether
  posted as a file/line inline thread or as a PR-level thread
  (`threadContext: null`).
- **`Closed` (`status: "closed"` / `4`) — purely informational threads:** Use
  `Closed` for any thread that carries no actionable finding for the author to
  resolve—specifically the top-level review summary thread when it is purely
  informational, such as:
  - a clean review with no findings (`Looks good — no issues found`);
  - a rollup summary whose actionable findings are each published in separate
    `Active` threads; or
  - an incremental follow-up status summary when all prior blockers are
    resolved or any still-open blockers already have active threads.
- **Unanchored or overflow actionable findings:** Never mark a thread `Closed`
  if it is the sole thread carrying new actionable findings (such as
  change-rationale, cross-file architectural, out-of-hunk, or overflow
  findings). Choose one of two patterns without duplicating findings:
  1. **Preferred:** Publish each unanchored or overflow actionable finding as
     its own **`Active`** PR-level thread (`threadContext: null`) so the author
     can resolve each item individually, and publish the top-level summary
     thread as **`Closed`**.
  2. **Combined fallback:** If unanchored or overflow actionable findings are
     placed inside the top-level summary thread itself, leave that summary
     thread **`Active`**.
- **Use only `Active` and `Closed` on creation:** Leave `Fixed`/`Resolved`,
  `Won't fix`, `By design`, and `Pending` for subsequent review interaction
  rather than newly published review threads.
- **Setting `Closed` when a tool omits `status` on creation:** Prefer setting
  `status: "closed"` directly in the thread-creation call. If the available
  tool always creates threads as `Active` and requires a follow-up status
  update (`PATCH .../threads/{threadId}` or a thread-status update tool),
  immediately updating **only that newly created informational thread** to
  `Closed` is part of publishing it and does not violate the rule against
  mutating others' threads. If no available tool can create or update the
  informational summary thread to `Closed`, stop before publishing and ask the
  user how to proceed rather than silently leaving a merge-blocking `Active`
  summary thread (or report honestly if discovered mid-publish).

## Formal review votes and pre-publish freshness

Apply
[Human decision authorization](../../../knowledge/software-design/human-decision-authorization.md)
to Azure Repos reviewer votes:

- **Comments only (default):** When the user authorizes publishing review
  comments without specifying a formal vote, publish only the comment threads
  and cast no reviewer vote.
- **Explicit vote authorization:** Casting a reviewer vote (`approve`,
  `approve-with-suggestions`, `wait-for-author`, or `reject` via
  `az repos pr set-vote` or the reviewers API) requires explicit user
  authorization for that exact vote. If branch policies or platform rules block
  the requested vote, halt remote publication, deliver the local review, report
  the restriction clearly, and ask how to proceed rather than silently
  substituting another vote or publishing partially.
- **Pre-publish freshness check:** Immediately before creating comment threads
  or casting a vote, re-read the PR's `status` and latest source commit
  (`lastMergeSourceCommit.commitId` / latest iteration). If the source commit
  moved or `status` is no longer `active` (for example `completed` or
  `abandoned`), abort publication, deliver the local findings, and report the
  state change.
- **Post-publish verification:** Confirm returned thread IDs, comment counts,
  and persisted `status` values (or re-read the created threads when response
  details are incomplete)—explicitly verifying that purely informational
  summary threads persisted as `closed` rather than defaulting to `active`—and
  verify any authorized vote before reporting publication complete.

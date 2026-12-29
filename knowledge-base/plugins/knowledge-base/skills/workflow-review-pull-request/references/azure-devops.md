# Azure DevOps pull-request review specifics

This reference covers Azure Repos-specific acquisition and publication
procedures. [Review a pull request](../SKILL.md) owns the review procedure and
publication authority.

## Read-only review

### Tooling discovery

Prefer authenticated Azure DevOps CLI commands (`az repos pr`), Azure DevOps
MCP Server tools, or Azure DevOps Git REST API endpoints
(`_apis/git/repositories/{repositoryId}/pullRequests/{pullRequestId}/...`)
available in the active environment. Pass explicit organization, project, and
repository identifiers when operating outside a matching local checkout. If
Azure DevOps tooling is unavailable, unauthenticated, or lacks repository
access, stop and ask the user how to proceed (or fail closed
non-interactively).

### Comparison endpoints and PR context

Apply
[Selecting Git change comparison endpoints](../../../knowledge/git/change-comparison-semantics.md)
with Azure Repos' pull-request model:

- During [Sensing](../../../references/code-review/stages/sensing.md), fetch
  minimal immutable revision metadata first—before reading PR prose—such as
  `lastMergeSourceCommit.commitId`, `lastMergeTargetCommit.commitId`, `status`,
  `isDraft`, `sourceRefName`, and `targetRefName` (and PR iterations when
  checking diff updates or incremental eligibility).
- Read comparison-base repository instructions and baseline files from the
  revision matching the review's comparison contract without switching branches
  or modifying the local working tree.
- Preserve Sensing code-first discipline: defer reading PR title, description,
  commit prose, linked work items, review threads, and policy/build evaluations
  until
  [Justification](../../../references/code-review/stages/justification.md),
  except inspecting a prior review thread's commit or iteration context when
  checking incremental eligibility.
- During Justification, inspect PR prose, linked work items, comment threads,
  policy/build evaluations, and PR reviewer records (`reviewers`, including
  reviewer identity, `vote`, and `isRequired` where exposed) when assessing
  [human decision-owner authority](../../../references/code-review/stages/justification.md#human-decision-owner-authority).

## Publication choices

Apply
[Human decision authorization](../../../knowledge/software-design/human-decision-authorization.md)
to Azure Repos reviewer votes. Use the review result to identify applicable
choices. Determine the target vote from the user's authorization and the
review result, independently of the reviewer's previous vote or the transport
API:

- **Comments only (default):** When publication is authorized without a formal
  vote, publish the comment threads without casting a vote. A follow-up
  re-review does not authorize publication or a new vote on its own.
- **Blocking votes (`wait-for-author` `-5`, `reject` `-10`):** If asking for
  authorization on a review with open blockers, offer both blocking votes by
  name. Cast a blocking vote only when the user explicitly authorizes that
  exact vote.
- **Approval votes (`approve` `10` vs. `approve-with-suggestions` `5`):**
  Casting an approval vote requires explicit user authorization to approve or
  reapprove the current head; that authorization covers same-vote renewal when
  the reviewer already holds the resulting approval vote. Respect Azure Repos's
  approval semantics for the current review result:
  - **No findings:** Target **`approve` (`vote: 10`)**.
  - **Only `Low` or `Nit` findings (no open `High` or `Medium` blockers):**
    Target **`approve-with-suggestions` (`vote: 5`)** rather than plain
    `approve` (`vote: 10`), unless the user explicitly overrides to `approve`
    (`10`) knowing those suggestions exist.
  - **Open `High` or `Medium` findings:** Do not cast an approval vote (`10` or
    `5`). Halt vote publication, deliver the local review, report the blocking
    findings, and ask how to proceed (publish comments without a vote only when
    comment publication was independently authorized; cast a blocking vote only
    when explicitly authorized for that vote).
  - If the user explicitly authorizes a specific approval vote (`approve` `10`
    or `approve-with-suggestions` `5`) after reviewing the findings, honor that
    explicit choice; still do not approve over open `High` or `Medium` blockers
    without explicit post-finding override.
- **Policy-blocked votes:** If branch policies or platform rules block the
  requested vote, halt remote publication, deliver the local review, report the
  restriction clearly, and ask how to proceed rather than silently substituting
  another vote or publishing partially.

## Authorized publication

### Comment thread status: `Active` vs. `Closed`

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
  - a clean review with no findings;
  - a rollup summary whose actionable findings are each published in separate
    `Active` threads; or
  - an incremental follow-up status summary when all prior blockers are
    resolved or withdrawn, or any still-open blockers already have active
    threads.
- **Unanchored or overflow actionable findings:** Follow
  [Code review output](../../../references/code-review/review-output.md#remote-finding-placement)
  for which findings go inline versus unanchored; never mark a thread `Closed`
  if it is the sole thread carrying new actionable findings (Justification
  Early-Exit holds, cross-file or multi-hunk justification or design,
  out-of-hunk, or overflow). Choose
  one of two patterns without duplicating findings:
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

### Formal vote submission and verification

#### Pre-publish freshness and vote baseline

Immediately before creating comment threads or casting a vote:

- Re-read the PR's `status` and latest source commit
  (`lastMergeSourceCommit.commitId` / latest iteration). If the source commit
  moved or `status` is no longer `active` (for example `completed` or
  `abandoned`), abort publication, deliver the local findings, and report the
  state change.
- When a formal vote will be cast, also read the authenticated reviewer's
  current reviewer record (`id`, existing `vote`, and `isRequired` when
  present) and confirm before publishing that an available tool supports the
  required submission path below. If the existing `vote` already equals the
  target approval vote, record a pre-submission baseline of provider-recorded
  vote events (such as the latest `VoteUpdate` system thread ID or timestamp
  from PR threads) so post-publish verification can distinguish a newly
  recorded event from the prior approval.

#### Submitting the target vote

Choose the submission path solely by comparing the target vote against the
authenticated reviewer's existing vote:

- **Target vote differs from the existing vote (or no prior vote exists):** Use
  the ordinary authorized vote operation (`az repos pr set-vote` or
  `PUT .../_apis/git/repositories/{repositoryId}/pullRequests/{pullRequestId}/reviewers/{reviewerId}?api-version=7.1`
  with `"id": "{reviewerId}"`, the target `vote`, and existing `isRequired`
  preserved when known).
- **Target vote already equals an existing approval vote (same-vote renewal /
  reapproval):** Never treat a plain repeat vote as renewal, and never clear or
  reset the existing vote (`reset` / `vote: 0`) merely to force a new event.
  - **Existing `vote: 10` and target `vote: 10` (`approve`):** Send
    `PUT .../_apis/git/repositories/{repositoryId}/pullRequests/{pullRequestId}/reviewers/{reviewerId}?api-version=7.1`
    with `{"id": "{reviewerId}", "vote": 10, "isReapprove": true}` (preserving
    `isRequired` when already set on the reviewer record), or use an MCP/client
    tool only when it explicitly exposes and forwards `isReapprove: true`.
    Azure CLI `az repos pr set-vote` does not expose `isReapprove` and cannot
    perform this operation. If no available authenticated tool can send
    `isReapprove: true`, halt vote publication, report that tooling limitation
    clearly, and ask how to proceed (or fail closed non-interactively) rather
    than sending a plain repeat vote or resetting the vote.
  - **Existing `vote: 5` and target `vote: 5` (`approve-with-suggestions`):**
    The same unchanged-vote limitation applies—do not assume a plain repeat
    `vote: 5` (including `az repos pr set-vote --vote approve-with-suggestions`)
    records renewal, and do not reset the vote. Because Azure DevOps support
    for `isReapprove: true` with `vote: 5` is not established by official
    documentation, halt vote publication and ask the user how to proceed (or
    fail closed non-interactively); if the user explicitly directs attempting
    `PUT` with `vote: 5` and `isReapprove: true`, require the same post-publish
    renewal verification below and report honestly whether renewal was
    observable.
- **Target vote equals an existing non-approval vote (`-5` or `-10`):** Do not
  reset the vote merely to emit a new event; report that the reviewer already
  holds that vote.

#### Post-publish verification

- **Threads:** Confirm returned thread IDs, comment counts, and persisted
  `status` values (or re-read the created threads when response details are
  incomplete)—explicitly verifying that purely informational summary threads
  persisted as `closed` rather than defaulting to `active`.
- **Changed votes:** Verify from the response or re-read that the reviewer's
  persisted `vote` matches the target vote and that existing reviewer metadata
  (such as `isRequired`) was not altered unexpectedly.
- **Same-vote renewal / reapproval:** A `200 OK` response containing `vote: 10`
  (or `vote: 5`) alone does **not** prove renewal when the reviewer already
  held that vote before submission. Prefer confirming a newly recorded
  provider vote event after the pre-submission baseline (for example, a new
  `VoteUpdate` system thread) or other provider evidence of renewed approval
  for the current iteration; if none is observable, report honestly that the
  renewed effect remains unverified. Do not treat branch-policy or
  last-iteration evaluation status as proof that a reviewer vote event was
  recorded; report policy status separately if inspected.

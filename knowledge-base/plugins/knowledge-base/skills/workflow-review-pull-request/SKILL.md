---
name: workflow-review-pull-request
description: Use when reviewing one or more pull requests or merge requests to evaluate their changes, including follow-up re-reviews and explicitly authorized review publication.
---

# Review a pull request

Review one or more pull or merge requests on any Git hosting platform using a
read-only, bias-resistant, evidence-backed workflow. Deliver local
recommendations by default; publish remotely only when explicitly authorized.

## Workflow

1. **Load core references, discover platform tools, and bound authority:**
   - Resolve links relative to this `SKILL.md`, read
     [Selecting Git change comparison endpoints](../../knowledge/git/change-comparison-semantics.md),
     [Change review](../../references/code-review/review-methodology/change-review.md),
     and
     [Code review methodology](../../references/code-review/review-methodology/review-methodology.md)
     in full. Apply the shared safety, reliability, and guidance-selection
     rules starting now.
   - Identify target repo(s), PR/MR ID(s), and platform; discover CLI/MCP tools
     (`gh`, `glab`, `az`, or hosting MCP). Read
     [GitHub specifics](references/github.md) for GitHub PRs or
     [Azure DevOps specifics](references/azure-devops.md) for Azure DevOps PRs;
     adapt on other platforms.
   - **Multiple independent PRs/MRs (`>= 2`):** Follow
     [Multi-PR parallel orchestration](references/multi-pr.md) to run one
     read-only reviewer subagent per PR (sequential fallback if unavailable),
     keeping user prompts and per-PR publication in the main orchestrator.
   - Bound publication authority upfront, reading
     [Human decision authorization](../../knowledge/software-design/human-decision-authorization.md)
     when remote publication is requested or authorized:
     - **Default read-only:** Never autonomously represent the user, publish
       comments, or mutate PR state.
     - **Authorized comments:** Publish only on explicit authorization (upfront
       or after local output) as non-binding comments unless a formal decision
       is authorized.
     - **Formal decisions** (approve / request changes): Require explicit
       authorization for that exact decision. If platform rules block it (e.g.,
       self-PR bans), halt publication, deliver local findings, report the
       restriction, and ask how to proceed without silent substitution.
     - **No metadata/thread mutation:** Never change labels, assignees,
       reviewers, draft/merge state, or others' thread resolution.
   - Stop and ask (or fail closed non-interactively) if tools, auth, target
     identity, or authorization scope are missing or ambiguous.
2. **Acquire PR endpoints and code context read-only:**
   - Fetch immutable `base` SHA, `head` SHA, and merge-base per platform diff
     semantics without editing local checkouts or executing candidate code:
     - In a matching checkout, inspect read-only Git objects or platform APIs
       without touching branches or working tree.
     - Otherwise inspect diffs, affected files, and callers via platform
       CLI/MCP; stop and ask (or fail closed non-interactively) if visibility
       blocks reliable cross-file tracing or requires a read-only clone.
3. **Check incremental eligibility (conditional):**
   - [Establish comparison-base authority](../../references/code-review/review-methodology/change-review.md#establish-comparison-base-authority),
     then follow
     [Select full or incremental review](../../references/code-review/review-methodology/change-review.md#select-full-or-incremental-review).
     A verifiable prior review baseline may be a user-supplied prior
     commit or round, an earlier turn, the active reviewer's prior
     commit-pinned review, or a caller-supplied snapshot.
4. **Execute the review and lock the verdict:**
   - Run Passes 1 and 2 via [Change review](../../references/code-review/review-methodology/change-review.md)
     or follow [Incremental code review](../../references/code-review/incremental-review.md)
     if selected. For either path, use
     [Code review methodology](../../references/code-review/review-methodology/review-methodology.md)
     for shared verification and lock the recommended verdict, findings, and
     severities before advancing to output.
5. **Format output and execute explicitly authorized publication:**
   - Only after Step 4 locks findings, severities, and the verdict, read
     [Code review output](../../references/code-review/review-output.md) and
     format the deduplicated recommendation without re-grading, softening, or
     dropping locked findings (conversation language locally; PR/repo primary
     language remotely, English fallback). For multiple PRs, lead with the
     cross-PR overview table per
     [Multi-PR parallel orchestration](references/multi-pr.md).
   - **Without explicit publication authorization:** Deliver local report(s)
     with zero remote writes. In interactive sessions (unless local-only was
     requested), ask whether to keep local, publish comments only, or publish
     with the review-aligned vote; publish only on explicit authorization.
   - **With explicit publication authorization (independently per PR):**
     1. Re-read remote PR `head` SHA and open state right before submitting; if
        `head` moved or the PR closed/merged, abort publication for that PR,
        deliver local findings, and report the change.
     2. Publish strictly within authorized scope (non-binding comment review and
        commit-pinned inline comments for new diff-anchorable findings by
        default; formal decision only when authorized). Put cross-file,
        unanchored, or overflow findings once in the review body (or PR
        threads); never re-post untouched carried-over blockers inline.
     3. Verify published review and inline-comment IDs from the platform
        response or re-read; report partial or failed publication honestly.

## Completion criteria

Complete only when all applicable conditions hold:

- Immutable endpoints were verified, local branches and working trees stayed
  untouched, and no unauthorized candidate code executed.
- The review satisfied every applicable rule in
  [Change review](../../references/code-review/review-methodology/change-review.md),
  [Code review methodology](../../references/code-review/review-methodology/review-methodology.md),
  [Incremental code review](../../references/code-review/incremental-review.md)
  (when incremental),
  [Multi-PR parallel orchestration](references/multi-pr.md) (when reviewing
  multiple PRs), and
  [Code review output](../../references/code-review/review-output.md)—including
  Pass 3a/3b grounded symmetric verification, the pre-output verdict lock, and the
  metadata footer.
- Zero remote writes or PR mutations occurred without explicit authorization;
  authorized publication re-verified `head` SHA freshness immediately before
  submitting, ran only the authorized action (independently per PR), and
  verified published results.
- Any reliability, tool, permission, or freshness gap stopped cleanly with an
  explicit report (isolated per PR in multi-PR runs).

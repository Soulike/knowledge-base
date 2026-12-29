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
     [Selecting Git change comparison endpoints](../../knowledge/git/change-comparison-semantics.md)
     and
     [Code review methodology](../../references/code-review/review-methodology.md)
     in full, and apply the shared safety, reliability, and guidance-selection
     rules starting now.
   - Identify target repo(s), PR/MR ID(s), and platform; discover CLI/MCP tools
     (`gh`, `glab`, `az`, or hosting MCP).
   - Bound publication authority upfront, reading
     [Human decision authorization](../../knowledge/software-design/human-decision-authorization.md)
     when remote publication is requested or authorized:
     - **Default read-only:** Never autonomously represent the user, publish
       comments, or mutate PR state.
     - **Authorized comments:** Publish only on explicit authorization (upfront
       or after local output) as non-binding comments unless a formal decision
       is authorized.
     - **Formal decisions:** Require explicit authorization for that exact
       decision. If platform rules block it (e.g., self-PR bans), halt
       publication, deliver local findings, report the restriction, and ask
       how to proceed without silent substitution.
     - **No metadata/thread mutation:** Never change labels, assignees,
       reviewers, draft/merge state, or others' thread resolution.
   - Stop and ask (or fail closed non-interactively) if tools, auth, target
     identity, or authorization scope are missing or ambiguous.
2. **Acquire PR endpoints and code context read-only:**
   - Use a section or line-range read for the target platform's read-only
     review section:
     [GitHub](references/github.md#read-only-review) or
     [Azure DevOps](references/azure-devops.md#read-only-review). Stop at the
     next section heading of the same level. Adapt on other platforms.
   - **Single PR/MR:** Act as the primary reviewer.
   - **Multiple independent PRs/MRs (`>= 2`):** Follow
     [Multi-PR parallel orchestration](references/multi-pr.md) to run one
     read-only reviewer subagent per PR (sequential fallback if unavailable),
     keeping user prompts and per-PR publication in the main orchestrator.
   - Fetch immutable `base` SHA, `head` SHA, and merge-base per platform diff
     semantics without editing local checkouts or executing candidate code:
     - In a matching checkout, inspect read-only Git objects or platform APIs
       without touching branches or working tree.
     - Otherwise inspect diffs, affected files, and callers via platform
       CLI/MCP; stop and ask (or fail closed non-interactively) if visibility
       blocks reliable cross-file tracing or requires a read-only clone.
3. **Check incremental eligibility (conditional):**
   - When a verifiable prior baseline exists (user-supplied commit/round,
     earlier turn, active reviewer's prior commit-pinned review, or caller
     snapshot), read
     [Incremental code review](../../references/code-review/incremental-review.md)
     and select **Full** vs. **Incremental** mode before reading PR/commit
     prose, author replies, or checklists.
4. **Execute the review and lock the verdict:**
   - In **Full** mode, run the review pipeline in
     [Code review methodology](../../references/code-review/review-methodology.md#review-pipeline)
     in **Change review** mode, loading each stage reference as that stage
     begins.
   - In **Incremental** mode, follow
     [Incremental code review](../../references/code-review/incremental-review.md).
5. **Format output and execute explicitly authorized publication:**
   - Only after the review locks findings, severities, and the recommended
     verdict, read
     [Code review output](../../references/code-review/review-output.md) and
     format the deduplicated recommendation. For multiple PRs, lead with the
     cross-PR overview table per
     [Multi-PR parallel orchestration](references/multi-pr.md).
   - **Local reports only:** Read-only subagents return their reports and stop.
     Deliver local reports without reading publication sections for any PR the
     user asked to keep local and for non-interactive reviews without
     publication authorization.
   - **Choose the publication action per remaining PR:** The acting reviewer
     (main orchestrator for multiple PRs) reads only the applicable
     publication-choice section:
     [GitHub](references/github.md#publication-choices) or
     [Azure DevOps](references/azure-devops.md#publication-choices).
     Use a section read or locate the heading and read just its line range.
     Leave the authorized publication section unread until the action is
     explicitly authorized. Adapt on other platforms.
     If authorization is needed, deliver the local report and ask whether to
     keep local, publish comments only, or publish with one of the available
     formal actions aligned with the verdict. Name each action in the question
     and clarify any ambiguous reply before publishing.
   - **With explicit publication authorization (independently per PR):**
     1. The acting publisher (the main orchestrator for multiple PRs) reads
        the applicable authorized publication section:
        [GitHub](references/github.md#authorized-publication) or
        [Azure DevOps](references/azure-devops.md#authorized-publication).
        Adapt on other platforms.
     2. Re-read remote PR `head` SHA and open state right before submitting; if
        `head` moved or the PR closed/merged, abort publication for that PR,
        deliver local findings, and report the change.
     3. Publish strictly within authorized scope (non-binding comment review
        by default; formal decision only when authorized), placing inline,
        body, and carried-over findings per
        [Code review output](../../references/code-review/review-output.md#remote-finding-placement).
     4. Verify published review and inline-comment IDs from the platform
        response or re-read; report partial or failed publication honestly.

## Completion criteria

Complete only when all applicable conditions hold:

- Immutable endpoints were verified, local branches and working trees stayed
  untouched, and no unauthorized candidate code executed.
- The review satisfied every applicable rule in
  [Code review methodology](../../references/code-review/review-methodology.md),
  [Code review verification](../../references/code-review/review-verification.md),
  [Incremental code review](../../references/code-review/incremental-review.md)
  (when incremental),
  [Multi-PR parallel orchestration](references/multi-pr.md) (when reviewing
  multiple PRs), and
  [Code review output](../../references/code-review/review-output.md)—including
  grounded symmetric verification, the pre-output verdict lock, and the
  metadata footer.
- Zero remote writes or PR mutations occurred without explicit authorization;
  authorized publication re-verified `head` SHA freshness immediately before
  submitting, ran only the authorized action (independently per PR), and
  verified published results.
- Any reliability, tool, permission, or freshness gap stopped cleanly with an
  explicit report (isolated per PR in multi-PR runs).

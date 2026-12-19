---
name: workflow-review-pull-request
description: Use when reviewing one or more pull requests or merge requests to evaluate their changes, including follow-up re-reviews and explicitly authorized review publication.
---

# Review a pull request

Review one or more pull requests or merge requests on any Git hosting platform
using a read-only, bias-resistant, evidence-backed workflow. Output local
review recommendations by default; publish remotely only when explicitly
authorized.

## Workflow

1. **Load core references, discover platform tools, and bound authority:**
   - Resolve links relative to this `SKILL.md`, read
     [Selecting Git change comparison endpoints](../../knowledge/git/change-comparison-semantics.md)
     and
     [Code review methodology](../../references/code-review/review-methodology/review-methodology.md)
     in full, and evaluate always-applicable or request-indicated installed
     Handbooks, Workflows, and Skills at start.
   - Identify target repo(s), PR/MR ID(s), and platform; discover CLI/MCP tools
     (`gh`, `glab`, `az`, or hosting MCP). Read
     [GitHub specifics](references/github.md) for GitHub PRs or
     [Azure DevOps specifics](references/azure-devops.md) for Azure DevOps PRs;
     adapt on other platforms.
   - **Multiple independent PRs/MRs (`>= 2`):** Read
     [Multi-PR parallel orchestration](references/multi-pr.md) to orchestrate
     one autonomous read-only per-PR reviewer subagent per PR (falling back
     sequentially if subagents are unavailable) while retaining user prompts
     and per-PR remote publication in the main orchestrator.
   - Bound publication authority upfront, reading
     [Human decision authorization](../../knowledge/software-design/human-decision-authorization.md)
     whenever remote publication is requested or authorized:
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
     semantics without modifying local checkouts or executing candidate code:
     - In a matching checkout, leave branch and working tree untouched and
       inspect via read-only Git objects or platform APIs.
     - Otherwise inspect diffs, affected files, and callers via platform
       CLI/MCP; if visibility blocks reliable cross-file tracing (or requires a
       read-only clone), stop and ask (or fail closed non-interactively).
3. **Check incremental eligibility (conditional):**
   - When a verifiable prior review baseline exists (user-supplied
     commit/round, earlier turn, prior published review by the active reviewer
     tied to a commit SHA, or caller snapshot), read
     [Incremental code review](../../references/code-review/incremental-review.md)
     and establish **Full** vs. **Incremental** mode before reading PR prose,
     commit prose, or author replies.
4. **Execute the review:**
   - Run the complete three-pass, comparison-base-governed review in
     [Code review methodology](../../references/code-review/review-methodology/review-methodology.md)
     (or the delta-first incremental protocol when Step 3 selects Incremental
     mode), loading
     [Macro design review](../../references/code-review/macro-design-review.md)
     for Pass 2 and
     [Pass 3 checklist selection](../../references/code-review/review-methodology/checklist-selection.md)
     for Pass 3 on every reviewed diff (scaling depth proportionately;
     code-free same-head reruns without deferred backfill follow
     [Incremental code review](../../references/code-review/incremental-review.md)).
     On large or cross-cutting diffs, consider read-only helper subagents per
     [Optional read-only helper subagents](../../references/code-review/review-methodology/review-methodology.md#optional-read-only-helper-subagents)
     to protect context quality.
   - Stop and ask (or fail closed non-interactively) if any tool, permission,
     or visibility gap blocks reliable judgment.
5. **Format output and execute explicitly authorized publication:**
   - Read [Code review output](../../references/code-review/review-output.md)
     and produce the deduplicated recommendation using conversation language
     locally and the PR/repo primary language remotely (English fallback). For
     multiple PRs, lead with the cross-PR overview table per
     [Multi-PR parallel orchestration](references/multi-pr.md).
   - **Without explicit publication authorization:** Deliver the local report(s)
     with zero remote writes. In interactive sessions (unless local-only was
     requested), ask the next step—keep local, publish comments only, or
     publish with the review-aligned platform vote—and publish only if
     explicitly authorized.
   - **With explicit publication authorization (independently per PR):**
     1. Re-read remote PR `head` SHA and open state immediately before
        submitting. If `head` moved or the PR closed/merged, abort publication
        for that PR, deliver local findings, and report the change.
     2. Publish strictly within authorized scope (non-binding comment review +
        commit-pinned inline comments for new diff-anchorable findings by
        default; formal decision only when authorized). Place cross-file,
        unanchored, or overflow findings once in the review body (or PR
        threads) and never re-post untouched carried-over blockers inline.
     3. Verify published review and inline-comment identities from the platform
        response or re-read; report any partial or failed publication honestly.

## Completion criteria

Complete only when all applicable conditions hold:

- Immutable endpoints were verified, local branches/working trees stayed
  untouched, and no unauthorized candidate code executed.
- The review satisfied every applicable rule in
  [Code review methodology](../../references/code-review/review-methodology/review-methodology.md),
  [Incremental code review](../../references/code-review/incremental-review.md)
  (when incremental),
  [Multi-PR parallel orchestration](references/multi-pr.md) (when reviewing
  multiple PRs), and
  [Code review output](../../references/code-review/review-output.md)—including
  comparison-base authority, Pass 1 before PR narrative, guidance
  re-evaluation checkpoints, macro gating / Scoped Early-Exit, blocking
  counterexample disconfirmation, and the metadata footer.
- Zero remote writes or PR mutations occurred without explicit authorization;
  authorized publication re-verified `head` SHA freshness immediately before
  submitting, ran only the authorized action (independently per PR), and
  verified published results.
- Any reliability, tool, permission, or freshness gap stopped cleanly with an
  explicit report (isolated per PR in multi-PR runs).

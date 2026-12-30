---
name: workflow-review-pull-request
description: Use when reviewing one or more pull requests or merge requests to evaluate their changes, including follow-up re-reviews and explicitly authorized review publication.
---

# Review a pull request

Review pull/merge requests read-only; deliver locally by default and publish
only on explicit authorization.

## Workflow

### 1. Standards, tools, and authority

- Resolve relative links, read
  [change comparison semantics](../../knowledge/git/change-comparison-semantics.md),
  [review standards](../../references/code-review/review-standards.md), and
  [change-review grounding](../../references/code-review/change-review-grounding.md)
  in full, and evaluate `ask-kb`.
- Identify repo(s), PR/MR ID(s), platform, and CLI/MCP tools (`gh`, `glab`,
  `az`, MCP); stop and ask (or fail closed non-interactively) if tools, auth,
  target, or scope are missing/ambiguous.
- Default read-only (never post, act for the user, or mutate PR
  metadata/others' threads). If publication is requested or authorized, read
  [human decision authorization](../../knowledge/software-design/human-decision-authorization.md):
  comments by default, exact formal decision only when authorized (halt locally
  and ask if blocked by platform rules; never substitute silently).

### 2. Endpoints and incremental mode

- Line-range read `Read-only review` only in
  [GitHub](references/github.md#read-only-review) or
  [Azure DevOps](references/azure-devops.md#read-only-review) (stop before
  `Publication choices`; adapt elsewhere). For `>= 2` independent PRs, follow
  [multi-PR](references/multi-pr.md).
- Resolve immutable `base`, `head`, and `merge-base` SHAs read-only (checkouts
  untouched, no candidate code run; stop/fail closed if cross-file visibility
  is blocked).
- Before PR prose, if a verifiable prior baseline exists (caller
  baseline/snapshot, commit-pinned review, earlier turn, or user commit), read
  [incremental overlay](references/incremental.md) for mode and scope.

### 3. Four forward-only stages

One primary reviewer runs stages forward-only, loading files on entry (with
incremental overlay if incremental):

- **`Sensing`:** Inspect active diffs code-first before PR prose, commits,
  issues, or threads for an uncontaminated behavioral map; re-evaluate `ask-kb`.
- **`Justification` (isolated):** Read
  [direction criteria](../../references/code-review/direction-criteria.md) and
  [PR Justification](references/pr-justification.md) **in parallel and in
  isolation** before Design or checklists. On whole-PR halt, skip
  Design/Implementation, lock verdict, and go to step 4.
- **`Design`:** Read
  [design lenses](../../references/code-review/design-lenses.md) (plus
  [file cohesion](../../references/code-review/file-cohesion-review.md) if
  triggered) and apply
  [diff scope discipline](../../references/code-review/change-review-grounding.md#diff-scope-discipline);
  anchor blocking deferrals (`path :: symbol/responsibility`) while auditing
  independent areas and
  [cross-cutting red lines](../../references/code-review/review-standards.md#cross-cutting-red-lines).
- **`Implementation`:** Skip Discovery on pure no-code-delta reruns; else read
  [checklist selection](../../references/code-review/checklist-selection.md),
  open matching/additive checklists in full, run Discovery, and load newly
  surfaced `ask-kb` guidance before Verification. Verify candidates and prior
  blockers per
  [symmetric verification](../../references/code-review/review-standards.md#grounded-symmetric-verification)
  (with root-cause elevation; whole-PR Direction elevation applies
  [whole-PR halt](references/pr-justification.md#whole-pr-justification-halt)
  and its safety note) and lock verdict.

### 4. Output and authorized publication

- After verdict lock, read [PR output](references/pr-output.md) (cross-PR
  overview table first for multi-PR).
- Subagents return reports and stop; deliver locally without reading
  publication sections when kept local or unauthorized non-interactively.
- Otherwise (per PR; orchestrator for multi-PR), section-read
  [GitHub](references/github.md#publication-choices) or
  [Azure DevOps](references/azure-devops.md#publication-choices) first (adapt
  elsewhere; keep `Authorized publication` unread until authorized) to validate
  actions. If authorization is needed, deliver the local report and offer
  keep-local, comments-only, and named verdict-aligned formal actions,
  clarifying ambiguous replies.
- With explicit per-PR authorization (upfront or post-report), read
  [GitHub](references/github.md#authorized-publication) or
  [Azure DevOps](references/azure-devops.md#authorized-publication) (adapt
  elsewhere), re-verify remote `head` SHA and open state right before
  submitting (abort that PR, deliver locally, and report if moved/closed),
  publish within scope per remote placement (zero inline comments on
  Justification hold), and verify review and inline-comment IDs from response
  or re-read—reporting partial or failed publication honestly.

## Completion criteria

- Endpoints verified; checkouts untouched; no unauthorized code run.
- Stages ran forward-only (Sensing, isolated Justification, symmetric
  verification, verdict lock, footer; incremental/multi-PR as needed).
- Zero unauthorized writes; authorized publication re-verified `head`, ran the
  exact per-PR action, and verified review and inline-comment IDs (or reported
  partial/failed publication honestly).
- Tool, auth, visibility, or freshness gaps stopped cleanly per PR.

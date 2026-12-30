---
name: workflow-review-pull-request
description: Use when reviewing one or more pull requests or merge requests to evaluate their changes, including follow-up re-reviews and explicitly authorized review publication.
---

# Review a pull request

Review pull or merge requests read-only with grounded evidence. Deliver local
recommendations by default; publish remotely only on explicit authorization.

## Workflow

1. **Load standards, tools, and authority:**
   - Resolve relative links and read
     [change comparison semantics](../../knowledge/git/change-comparison-semantics.md),
     [review standards](../../references/code-review/review-standards.md), and
     [change-review grounding](../../references/code-review/change-review-grounding.md)
     in full, activating `ask-kb` guidance co-selection immediately.
   - Identify repo(s), PR/MR ID(s), platform, and CLI/MCP tools (`gh`, `glab`,
     `az`, hosting MCP); stop and ask (or fail closed non-interactively) on
     missing or ambiguous tools, auth, target, or scope.
   - When remote publication is requested or authorized, read
     [human decision authorization](../../knowledge/software-design/human-decision-authorization.md)
     in full. Bound publication authority: default read-only (never post,
     represent the user, or mutate PR metadata or others' threads); publish
     only on explicit authorization (comments by default, exact formal decision
     only when authorized; if platform rules block a formal decision, halt,
     deliver local findings, and ask without silent substitution).
2. **Acquire PR endpoints and incremental mode:**
   - Use a line-range read for only the `Read-only review` section of
     [GitHub](references/github.md#read-only-review) or
     [Azure DevOps](references/azure-devops.md#read-only-review), stopping
     before `Publication choices` (adapt elsewhere). For `>= 2` independent
     PRs, follow [multi-PR orchestration](references/multi-pr.md).
   - Fetch immutable `base`, `head`, and `merge-base` SHAs read-only without
     mutating checkouts or running candidate code (stop/fail closed if
     cross-file visibility is blocked).
   - Before reading PR prose, if a verifiable prior baseline exists (caller
     baseline/snapshot, prior commit-pinned review, earlier turn, or user
     commit), read [incremental overlay](references/incremental.md) to pick
     Full vs. Incremental mode and active scope.
3. **Run four stages strictly forward-only:**
   One primary reviewer walks these stages forward-only without backtracking,
   loading stage files on entry (applying the incremental overlay when
   incremental):
   - **`Sensing`:** Inspect the active diff code-first before PR prose,
     commits, issues, threads, or replies to build an uncontaminated behavioral
     map; re-evaluate `ask-kb` guidance.
   - **`Justification` (isolated):** Read
     [direction criteria](../../references/code-review/direction-criteria.md)
     and [PR Justification gate](references/pr-justification.md) **in parallel
     and in isolation** before Design or checklists. On a whole-PR
     Justification halt, skip Design and Implementation, lock the verdict, and
     jump to Step 4.
   - **`Design`:** Read
     [design lenses](../../references/code-review/design-lenses.md) (plus file
     cohesion when triggered) and diff scope discipline; record blocking Design
     deferrals by semantic anchor (`path :: symbol/responsibility`) while
     auditing independent areas and the three red lines.
   - **`Implementation`:** Skip Discovery on a pure no-code-delta rerun; else
     read
     [checklist selection](../../references/code-review/checklist-selection.md),
     open matching and additive checklists in full, run Discovery, and load
     newly surfaced `ask-kb` guidance before Verification. Verify candidates
     and prior blockers under symmetric verification and severity rules. Before
     locking the verdict, apply **Late Verification root-cause elevation**: if
     verified local defects share a superseding Direction or Design root cause,
     elevate into one upstream blocker, fold superseded local findings as
     concise cost evidence, withhold them as standalone comments, and keep
     confirmed severe hazards and red lines (whole-PR halt rules apply on
     whole-PR Direction elevation). Lock verdict before Step 4.
4. **Format output and publish only if authorized:**
   - After locking the verdict, read [PR output](references/pr-output.md)
     (cross-PR overview table first for multiple PRs).
   - Subagents return reports and stop; deliver local reports without reading
     publication sections when kept local or unauthorized non-interactively.
   - Otherwise section-read
     [GitHub](references/github.md#publication-choices) or
     [Azure DevOps](references/azure-devops.md#publication-choices) (keep
     authorized publication unread until authorized); offer keep-local,
     comments-only, and named verdict-aligned formal actions, clarifying
     ambiguous replies.
   - On explicit per-PR authorization, read
     [GitHub](references/github.md#authorized-publication) or
     [Azure DevOps](references/azure-devops.md#authorized-publication),
     re-verify remote `head` SHA and open state right before submitting (abort
     that PR if moved/closed), publish within scope per remote placement (zero
     inline comments on Justification hold), and verify published IDs from
     response or re-read.

## Completion criteria

- Immutable endpoints verified; checkouts untouched; no unauthorized code run.
- Stages ran forward-only (code-first Sensing, isolated Justification,
  symmetric verification, verdict lock, metadata footer, plus
  incremental/multi-PR rules when applicable).
- Zero unauthorized writes/mutations; authorized publication re-verified `head`
  freshness, ran only the authorized per-PR action, and verified published IDs.
- Reliability, tool, permission, or freshness gaps stopped cleanly with an
  explicit report (isolated per PR in multi-PR runs).

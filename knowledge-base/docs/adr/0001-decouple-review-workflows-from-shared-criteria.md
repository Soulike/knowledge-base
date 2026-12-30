# 0001: Decouple review Workflow Skills from shared review criteria

## Status

Accepted

## Context

The base `knowledge-base` plugin ships three general-purpose review **Workflow
Skills** using the vocabulary in [knowledge-base/GLOSSARY.md](../../GLOSSARY.md):
[`workflow-review-pull-request`](../../plugins/knowledge-base/skills/workflow-review-pull-request/SKILL.md),
[`workflow-review-code-diff`](../../plugins/knowledge-base/skills/workflow-review-code-diff/SKILL.md),
and
[`workflow-review-files`](../../plugins/knowledge-base/skills/workflow-review-files/SKILL.md).
Previously, all three funneled through one shared mode-switched four-stage
pipeline, incremental protocol, and output formatter under
[`references/code-review/`](../../plugins/knowledge-base/references/code-review/).

In practice, those three workflows have fundamentally different task contracts,
framing-bias profiles, session lifecycles, and delivery constraints:

- **Present-state file audits** have no comparison base, no rename/file-origin
  attribution, no untrusted PR prose, no cross-session incremental baseline,
  and no remote publication.
- **Local diff reviews** run interactively inside a developer's session, where
  same-session follow-ups naturally retain conversation context and fresh
  sessions naturally review the full diff; they do not need remote PR
  publication, multi-PR orchestration, PR decision-owner overrides, or CI
  comment-memory baseline transplants.
- **Pull-request reviews** run asynchronously across stateless sessions and
  automated CI (`Soulike/ai-review-workflow`), requiring strict code-first
  isolation from untrusted PR prose, whole-PR Justification halts, multi-round
  baseline transplants and backfill, platform API publication, and structured
  HTML metadata footers.

Multiplexing all three through one shared pipeline and a cross-file prose
state-token matrix bloated single-review process instructions to roughly
83–103 KB before checklists or code, pushed the pull-request Skill entrypoint
(`7,809` B) and the shared incremental-review reference (`20,155` B) within
hundreds of bytes of Codex CLI's `8,000`-byte and Copilot CLI's `20,480`-byte
read ceilings, and forced every review path to mentally filter unrelated mode
branches.

## Decision

Stop sharing a unified workflow pipeline, state-token protocol, or output
formatter across the three review **Workflow Skills**. Instead, share only
cohesive review criteria primitives and let each Workflow Skill own its own
linear execution flow and delivery contract:

1. **Keep the three Workflow Skill entrypoints independent.** Preserve the
   registered names and public triggers of
   [`workflow-review-pull-request`](../../plugins/knowledge-base/skills/workflow-review-pull-request/SKILL.md),
   [`workflow-review-code-diff`](../../plugins/knowledge-base/skills/workflow-review-code-diff/SKILL.md),
   and
   [`workflow-review-files`](../../plugins/knowledge-base/skills/workflow-review-files/SKILL.md).
   Keep
   [`workflow-review-security`](../../plugins/knowledge-base/skills/workflow-review-security/SKILL.md)
   as an independent domain workflow outside this shared library.
2. **Split [`references/code-review/`](../../plugins/knowledge-base/references/code-review/)
   by consumer set and responsibility—never by mode switches:**
   - **Mode-neutral shared criteria** (consumed by all three workflows):
     universal review standards (safety/reliability limits, `ask-kb`
     co-selection, optional read-only helper subagents, grounded symmetric
     verification, four-tier severity, verdict lock, peer-engineer voice),
     pure direction and approach-viability criteria (necessity, soundness,
     structure-insensitivity, mechanism-upgrade invariance, lifecycle net ROI,
     anti-gatekeeping guardrail), pure structural design lenses, file cohesion
     review (also shared with feedback handling), and semantic domain checklist
     selection alongside the ten domain checklists. Keep direction criteria and
     structural design lenses in physically separate files so an Agent's
     default unranged read isolates direction judgment from design rules
     without cross-rubric attention leakage.
   - **Change-review grounding** (consumed only by `workflow-review-code-diff`
     and `workflow-review-pull-request`, plus change-mode file-cohesion
     triage): a dedicated shared reference owning comparison-base authority,
     untouched pre-existing debt limits, file-origin/rename verification,
     diff-sensing net-growth cues (`+ >= -` treated as an inspection trigger
     rather than a design principle), and diff scope discipline. This keeps
     mode-neutral criteria and `workflow-review-files` completely free of diff
     rules.
3. **Isolate PR-only governance, stateful incremental review, and formatted PR
   output inside `workflow-review-pull-request`.** Move untrusted PR-narrative
   isolation and Behavioral Comparison, human decision-owner override rules,
   whole-PR Justification halts, a streamlined delta-only multi-round
   incremental overlay, and PR local/remote output formatting into Skill-local
   references under
   [`workflow-review-pull-request/references/`](../../plugins/knowledge-base/skills/workflow-review-pull-request/references/).
   Simplify late-Verification root-cause elevation into one clear behavioral
   rule rather than a multi-branch token-reconciliation matrix. Preserve drop-in black-box
   compatibility with `Soulike/ai-review-workflow` (precomputed incremental
   baselines, additive `consumer:<id>` checklists, `approved`/`needs-change`
   verdict alignment, cross-round semantic-anchor tracking, and GitHub inline
   vs. body placement).
4. **Keep local diff and present-state workflows stateless, linear, and
   naturally formatted.**
   - **`workflow-review-code-diff`** becomes completely stateless (no
     incremental protocol) with a three-phase linear flow inside `SKILL.md`:
     endpoint resolution and code-first diff sensing; direction check followed
     by design lenses (stopping early without loading checklists when a
     foundational direction flaw invalidates the change); and domain checklists
     with grounded verification.
   - **`workflow-review-files`** becomes a three-phase present-state audit
     inside `SKILL.md` (scope resolution with dirty-worktree handoff to
     `workflow-review-code-diff`, holistic architecture/viability/cohesion
     assessment protecting live callers, and domain checklists with grounded
     verification), retiring unused automated-caller manifest and custom
     serialization scaffolding left behind after scheduled repository
     verification decoupled from it.
   - Both local workflows state the required report information (verdict,
     evidence-backed findings by severity, and a concise coverage note naming
     scope/range, any skipped stage or subsystem, and applied checklists) and
     allow concise natural-language output instead of rigid Markdown templates.
     Structured observability footers (including remote `<sub>`/`<details>`
     coverage blocks) remain single-sourced inside
     `workflow-review-pull-request` where PR review evaluation and platform
     HTML sanitizers require them.

## Considered Options

- **Retaining one shared mode-switched pipeline.** Keeps one nominal flow, but
  continues forcing present-state audits and local diffs to carry PR narrative
  isolation, multi-round state machinery, and cross-file token synchronization
  while exhausting client byte budgets.
- **Making direction and approach-viability checks exclusively PR-only.**
  Simplifies local diff and file audits slightly, but lets paradigm-level flaws
  (such as static source pattern matching trying to verify dynamic runtime
  behavior) slip past local self-review until PR time.
- **Merging direction criteria with design lenses, or placing change-grounding
  rules inside universal review standards or design lenses.** Saves one file
  path, but either breaks physical single-read isolation for direction review
  or leaks diff-only heuristics (such as net-growth cues and comparison-base
  authority) into structural design theory and `workflow-review-files`.
- **Retaining stateful incremental review in `workflow-review-code-diff`.**
  Adds protocol weight for a problem that does not exist interactively, where
  same-session follow-ups naturally retain prior context and fresh sessions
  naturally review the full diff.
- **Retiring PR observability footers, or imposing rigid templates on local
  workflows.** Dropping PR footers removes an execution-quality evaluation
  signal used on hosted PR reviews; imposing rigid punctuation/token templates
  on local terminal output adds formatting ceremony with no machine or HTML
  sanitizer consumer.

## Consequences

- Each review workflow loads only the criteria and procedures its task contract
  actually requires, cutting local diff and present-state meta-instruction
  overhead substantially and restoring comfortable headroom below the `8,000`-
  and `20,480`-byte client limits.
- [`review-standards`](../../plugins/knowledge-base/references/code-review/review-standards.md),
  [`direction-criteria`](../../plugins/knowledge-base/references/code-review/direction-criteria.md),
  [`design-lenses`](../../plugins/knowledge-base/references/code-review/design-lenses.md),
  and
  [`checklist-selection`](../../plugins/knowledge-base/references/code-review/checklist-selection.md)
  stay 100% mode-neutral, while diff-only invariants have one authoritative
  home
  ([`change-review-grounding`](../../plugins/knowledge-base/references/code-review/change-review-grounding.md))
  shared strictly by change reviews.
- `Soulike/ai-review-workflow` continues invoking
  `workflow-review-pull-request` as an encapsulated black box without required
  code or schema changes.
- Implementing this decision retires the legacy shared pipeline files and
  requires synchronized link updates across review checklists, repository
  maintenance references, and historical research notes under
  [knowledge-base/docs/research/](../research/).

# Code review output

## Scope

This reference defines the shared voice, language selection, deduplication,
structure, and metadata footer for local diff-review reports and locally or
remotely delivered pull-request reviews. Calling workflows own publication
authorization, platform API mechanics, and completion verification.

## When to update

Update this reference when real reviews expose unclear severity presentation,
mechanical or low-signal summaries, finding duplication, language mismatches
between local prompts and remote PR publications, or missing coverage metadata.

## Voice, evidence, and deduplication

- **Write teammate feedback, not an audit report:** Use one warm, candid
  teammate voice addressed to the author and human reviewers. Leave out review
  work-log boilerplate—opening with `"Full review of <sha>"` or
  `"Incremental review of <sha>"`, changed-file counts, `"macro design and
implementation assessment"` phrasing, inventories of unchanged invariants,
  per-comment checklist attribution tags (such as `[security]` or `[testing]`),
  and generic `"read-only / candidate code not executed"` disclaimers. Mention an
  unverified surface only when a specific unrun environment or post-merge
  dependency genuinely affects the merge decision.
- **Add real signal instead of parroting the PR:** Never summarize the PR's own
  changes back to the author merely to stamp them `"coherent"` or `"sound"`.
  Share what actually helps the reader—a concrete edge case, interaction, or
  tricky path you verified, a worthwhile heads-up, or directly what needs
  changing.
- **Keep findings visible and full write-ups single-sourced:** Never hide
  findings inside collapsible blocks (`<details>`). Put each newly adopted
  finding's **full write-up** (severity label, trigger/impact evidence, and
  fix/suggestion) in **one** place—either as an anchored inline comment or under
  `#### Blocking findings` / `#### Optional suggestions` in the review body,
  never in both. On remote PRs with inline comments, briefly naming an inline
  finding's core issue in the summary (so the summary stands on its own) is
  encouraged and does not count as duplicating the finding.
- **Incremental non-repetition:** Do not re-post untouched carried-over blockers
  as duplicate inline comments; account for their status once under
  `#### Prior blocking findings`.
- **Omit false positives:** Exclude rejected false positives from user-facing
  findings.
- **Per-finding essentials:** Include for every reported finding:
  - Severity icon and label: `🔴 High`, `🟠 Medium`, `💡 Low`, or `🧹 Nit`;
  - Concise title (plus exact location `path:line` or semantic anchor in local
    reports or body-only findings; omit redundant `Location:` lines inside
    line-anchored inline comments);
  - 1–3 sentences of concrete trigger and impact evidence grounded in actual
    code and contracts; and
  - An actionable fix or suggestion (use a platform `suggestion` code fence
    only for an exact, verified single-hunk edit).

## Dual-track language policy

Select output language strictly by delivery destination:

- **Local conversation output** (diff reviews and local read-only PR reviews):
  match the user's current conversation language unless the user explicitly
  requests another language.
- **Authorized remote PR publication:** match the PR description and
  repository discussion's primary language (falling back to English when
  unclear), unless the user explicitly specifies a target publication language.
  When a user prompts in one language to review and publish on a repository
  using another language, keep local status updates in the user's language
  while authoring the published PR review in the PR/repository language.

## Review structure

### 1. Recommended verdict heading

Frame every review strictly as a recommendation:

- **Looks good (0 findings):** `### 🎉 Looks good — no issues found`
- **Looks good (`Low`/`Nit` only):**
  `### ✨ Looks good overall — N small suggestion(s)`
- **Needs changes (any open `High`/`Medium`):**
  `### 🛠️ N thing(s) to fix before merging`

### 2. Summary

Keep the summary short, natural, and focused on what the reader needs to know
(usually 1–3 conversational sentences; a single short sentence is ideal for a
small or straightforward update). Keep mode/SHA stamps in the footer rather than
opening the prose with them.

- **Clean review (`0` findings):** Skip diff-summary recaps and lists of
  unaffected invariants. Highlight at most one concrete, helpful point—such as a
  subtle cross-file path or edge case you traced and confirmed, a non-obvious
  watchpoint worth keeping in mind, or a real post-merge/environment verification
  gap—or give one natural confirmation sentence when nothing subtle needs
  calling out.
- **Clean with optional suggestions (`Low`/`Nit` only):** Give a brief take on
  the change and, when suggestions live inline on a remote PR, cue what they
  cover in plain words (such as the file and topic) instead of writing
  `"N suggestions are attached inline"`.
- **Needs changes (any open `High`/`Medium`):** Briefly note what works well
  (when helpful), then state the actual blocker(s) directly in plain language so
  a reader understands what must change from the summary alone—never reducing it
  to `"one Medium finding is attached inline"`:
  - **Remote PRs with inline blockers:** Name each new blocker's core issue and
    file/anchor concisely in the summary (inline in prose for one blocker, or a
    compact 1-line-per-blocker bullet list for multiple blockers), keeping full
    evidence and fixes solely in the inline comments. Keep optional `Low`/`Nit`
    notes secondary or mention them in one brief tail phrase.
  - **Local reports (where `#### Blocking findings` follows directly below):**
    Give a crisp 1–2 sentence takeaway without repeating a separate per-blocker
    bullet list right above `#### Blocking findings`.
- **Incremental updates:** Do not repeat the per-item verification details that
  belong in `#### Prior blocking findings`. When all prior blockers resolved
  cleanly and no new issues appeared, write one brief confirmation sentence.
  When blockers stay open or new ones appeared, lead directly with what still
  needs attention.
- **When [Scoped Early-Exit](macro-design-review.md#scoped-early-exit)
  triggered:** Disclose naturally which superseded areas had Pass 3 micro
  review deferred and confirm that independent non-superseded changes and the
  required cross-cutting red lines were still checked.

### 3. Prior blocking findings (incremental reviews with prior blockers)

Use `#### Prior blocking findings` with one concise line per prior open blocker
showing its disposition (`✅ **F1 — Resolved:** ...`,
`🔄 **F1 — Withdrawn / Reclassified:** ...`, or
`🟠 **F1 — Still open:** ...`) and a reference or link to its earlier comment
or anchor.

### 4. Findings

- **Severity ordering:** Group findings under `#### Blocking findings` (`High`
  then `Medium`) and `#### Optional suggestions` (`Low` then `Nit`). Within
  each severity tier, place foundational **macro findings first** ahead of
  implementation-level findings so structural priorities stand out immediately.
- **Local report:** Present every finding under `#### Blocking findings` and
  `#### Optional suggestions` with location/anchor, evidence, and concrete fix.
- **Authorized remote PR publication:** Post newly adopted diff-anchorable
  findings as inline comments pinned to the reviewed head commit—including
  macro findings whose concrete evidence lives cleanly inside a single diff
  hunk (never duplicated as full blocks in both body and inline). Place
  cross-file, macro-design, out-of-hunk, and platform-limit overflow findings
  under `#### Blocking findings` and/or `#### Optional suggestions` in the
  consolidated review body (or platform PR-level threads).

### 5. Compact metadata footer

End with a horizontal rule (`---`) and present coverage metadata cleanly away
from the conversational feedback above so it stays readable without crowding
into a single wrapping wall of text. Include all required fields:

- **Mode and scope:** `Full` or `Incremental (<prev>..<head>` /
  `same-head rerun)`, plus the reviewed commit SHA or diff range;
- **Findings:** severity counts (e.g., `1 high, 1 medium, 2 low`) or `none`;
- **Macro:** orthogonal Pass 2 Macro Design & Approach Gate status token—`sound`
  (no blocking macro defects; optional `Low`/`Nit` suggestions may still
  appear), `blocking` (blocking macro defect(s) without Scoped Early-Exit),
  `early-exit (micro deferred)` (foundational macro defect triggered Scoped
  Early-Exit), or `n/a (same-head rerun, no code delta)` (code-free same-head
  incremental rerun with no unlocked deferred-micro backfill);
- **Checklists:** sorted list of applied built-in checklist IDs (plus any
  additive custom checklist names), `none (general review)` (direct inspection
  within the active Pass 3 scope when no built-in checklist matches), or
  `n/a (same-head rerun, no code delta)`; and
- **Approval reminder (remote PR publication):** brief closing phrase noting
  that human approval still applies.

Adapt the layout to the destination:

- **Local report (plain Markdown):** Present the footer as two short, scannable
  lines—Line 1 for mode/scope and findings, Line 2 for `Macro` and
  `Checklists`.
- **Remote PR publication (platforms supporting `<details>` and `<sub>`, such as
  GitHub and Azure DevOps):** Keep the visible footer to one short, quiet
  `<sub>` status line (mode/scope, commit link/model when supplied, findings
  count, and approval reminder), and place `Scope`, `Macro`, and `Checklists`
  in a collapsed `<details>` block directly below using a plain-text `<summary>`
  (for example, `Review coverage — Macro: sound · 4 checklists` or
  `Review coverage — incremental fast path`; avoid raw Markdown backticks inside
  `<summary>` and never put findings inside `<details>`).

### Examples

**Clean remote PR:**

```markdown
### 🎉 Looks good — no issues found

Clean split between the retry backoff helper and queue consumer—also traced the empty-batch path through `drainQueue()` and confirmed it no longer schedules a spurious retry.

---

<sub>🤖 Full review · [`a1b2c3d`](https://example.com/commit/a1b2c3d) · **Findings:** none · Human approval still applies</sub>

<details>
<summary>Review coverage — Macro: sound · 2 checklists</summary>

- **Scope:** Full (`9f8e7d6..a1b2c3d`)
- **Macro:** `sound`
- **Checklists:** `correctness`, `reliability-and-operations`

</details>
```

**Remote PR with an inline blocker:**

```markdown
### 🛠️ 1 thing to fix before merging

The config refactor looks solid overall, with one gap to fix before merging: `validateInputs()` still accepts negative timeouts when `strict` is unset, so bad CLI flags fail silently downstream (details on `src/config.ts`). Left one small naming suggestion on `src/cli.ts` as well.

---

<sub>🤖 Full review · [`4f4fbce`](https://example.com/commit/4f4fbce) · **Findings:** 1 medium, 1 low · Human approval still applies</sub>

<details>
<summary>Review coverage — Macro: sound · 3 checklists</summary>

- **Scope:** Full (`6b14722..4f4fbce`)
- **Macro:** `sound`
- **Checklists:** `contracts-and-compatibility`, `correctness`, `testing`

</details>
```

**Incremental follow-up (all blockers resolved):**

```markdown
### 🎉 Looks good — no issues found

Thanks for clamping negative timeouts in `validateInputs()`—everything checks out cleanly now.

#### Prior blocking findings

- ✅ **F1 — Resolved:** Negative values now reject upfront in `src/config.ts`, with a matching regression test ([earlier comment](https://example.com/discussion_r1001)).

---

<sub>🤖 Incremental · `4f4fbce..1122334` · [`1122334`](https://example.com/commit/1122334) · **Findings:** none · Human approval still applies</sub>

<details>
<summary>Review coverage — incremental fast path</summary>

- **Scope:** Incremental (`4f4fbce..1122334`)
- **Macro:** `skipped (incremental fast path)`
- **Checklists:** `none (incremental fast path)`

</details>
```

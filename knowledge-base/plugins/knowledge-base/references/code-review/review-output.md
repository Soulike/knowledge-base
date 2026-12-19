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

- **Candid teammate voice:** Address the author and human reviewers as a
  helpful teammate focused on code substance. Keep mode/SHA work-log openers,
  file-count recaps, checklist attribution tags (such as `[security]`), and
  routine read-only disclaimers out of the prose; mention an unverified surface
  only when a specific unrun environment or post-merge dependency genuinely
  affects the merge decision.
- **Keep findings visible and single-sourced:** Keep all findings directly
  visible—never place findings inside `<details>`. Put each newly adopted
  finding's complete write-up (severity label, evidence, and actionable fix) in
  one place: either as an anchored inline comment or under
  `#### Blocking findings` / `#### Optional suggestions` in the review body. On
  remote PRs with inline comments, briefly framing or naming those inline issues
  in the summary is expected so the summary stands on its own.
- **Incremental non-repetition and false-positive filtering:** Account for prior
  open blockers once under `#### Prior blocking findings` without re-posting
  duplicate inline comments on untouched lines, and exclude rejected false
  positives from user-facing output.
- **Per-finding essentials:** Include for every reported finding:
  - Severity icon and label: `🔴 High`, `🟠 Medium`, `💡 Low`, or `🧹 Nit`;
  - Concise title (plus exact location `path:line` or semantic anchor in local
    reports or body-only findings; keep redundant `Location:` headers out of
    line-anchored inline comments);
  - Concrete trigger and impact evidence grounded in actual code and contracts;
    and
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

Organize the summary naturally as teammate feedback tailored to the pull
request:

- **Anchor before detail:** Lead with a brief, grounded reaction to the change's
  core approach or outcome so any follow-up observation has clear context, and
  let the PR's size and complexity guide how much you say—a short confirmation
  fits a small straightforward change, while larger or multi-part PRs benefit
  from addressing their main themes alongside any standout edge case, watchpoint,
  or external verification gap.
- **Keep signal high:** Ground remarks in what you actually verified or noticed
  in the code and contracts, skipping generic PR-description recaps and
  unchanged-invariant lists. On clean incremental rounds, keep the opening brief
  and leave per-blocker resolution details to `#### Prior blocking findings`.
- **Keep remote inline reviews self-contained:** When findings live inline on a
  remote PR, explain the core issues and where they sit in plain words upfront
  (keeping blockers prominent ahead of optional suggestions) so readers grasp
  what needs attention before opening individual diff hunks.
- **Disclose [Scoped Early-Exit](macro-design-review.md#scoped-early-exit)
  when triggered:** State which superseded areas had Pass 3 micro review
  deferred and confirm that independent non-superseded changes and the three
  cross-cutting red lines were checked.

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
  hunk (never duplicated as full write-ups in both body and inline). Place
  cross-file, macro-design, out-of-hunk, and platform-limit overflow findings
  under `#### Blocking findings` and/or `#### Optional suggestions` in the
  consolidated review body (or platform PR-level threads).

### 5. Compact metadata footer

End with a horizontal rule (`---`) and format coverage metadata strictly using
**7-character short SHAs** and exact field values without extra commentary
suffixes (such as event-base annotations or notes about unconfigured custom
checklists).

Required fields and values:

- **Mode and scope:** ``Full (`<merge_base_short>..<head_short>`)``,
  ``Incremental (`<prev_short>..<head_short>`)``, or
  ``Incremental (`same-head rerun`, `<head_short>`)``.
- **Findings:** severity counts (e.g., `1 high, 1 medium, 2 low`) or `none`.
- **Macro:** `sound` (no blocking macro defects; optional `Low`/`Nit`
  suggestions may appear), `blocking` (blocking macro defect(s) without Scoped
  Early-Exit), `early-exit (micro deferred)` (foundational macro defect
  triggered Scoped Early-Exit), or `n/a (same-head rerun, no code delta)`
  (code-free same-head rerun with no unlocked deferred-micro backfill).
- **Checklists:** comma-separated backticked sorted list of applied built-in
  checklist IDs (and any additive custom checklist IDs),
  `` `none (general review)` `` (direct inspection within active Pass 3 scope
  when no checklist matches), or `` `n/a (same-head rerun, no code delta)` ``.
- **Approval reminder (remote PR publication):** `Human approval still applies`.

Destination layouts:

- **Local report (plain Markdown):** Two concise lines after `---`:

  ```markdown
  ---

  **Review:** Full (`9f8e7d6..a1b2c3d`) · **Findings:** none
  **Macro:** `sound` · **Checklists:** `correctness`, `testing`
  ```

- **Remote PR publication (platforms supporting `<details>` and `<sub>`, such as
  GitHub and Azure DevOps):** Emit one `<sub>` status line followed by one
  collapsed `<details>` block (integrating CI provenance/model tokens inside the
  `<sub>` prefix when supplied by a CI caller):
  - **Visible `<sub>` line:**
    `` `<sub>🤖 Full review · [`<head_short>`](<commit_url>) · **Findings:** <counts or none> · Human approval still applies</sub>` ``
    (replacing `Full review` with
    ``Incremental · `<prev_short>..<head_short>` `` or
    `Incremental · same-head rerun` in incremental mode).
  - **Collapsed `<details>` block:** Use a plain-text `<summary>` with no
    backticks—`Review coverage — Macro: <macro_token> · <N> checklist(s)` (or
    `Review coverage — Macro: <macro_token> · general review`, or
    `Review coverage — same-head rerun (no code delta)`)—and list only the three
    exact fields inside:
    - `- **Scope:** <Mode and scope>`
    - `- **Macro:** \`<macro_token>\``
    - `- **Checklists:** <backticked sorted list or backticked fallback token>`

### Examples

**Clean remote PR:**

```markdown
### 🎉 Looks good — no issues found

Splitting the retry backoff helper out of the queue consumer keeps both units much easier to reason about. Double-checked `drainQueue()` on empty batches too—it exits cleanly without scheduling a spurious retry.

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

The config refactor is clean overall, though `validateInputs()` in `src/config.ts` still lets negative timeouts slip through when `strict` is unset—which causes bad CLI flags to fail silently downstream (details and suggested fix inline, along with a minor naming note in `src/cli.ts`).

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

Thanks for clamping negative timeouts upfront in `validateInputs()`—the updated guard and regression test cover the path cleanly.

#### Prior blocking findings

- ✅ **F1 — Resolved:** Negative values now reject upfront in `src/config.ts`, with a matching regression test ([earlier comment](https://example.com/discussion_r1001)).

---

<sub>🤖 Incremental · `4f4fbce..1122334` · [`1122334`](https://example.com/commit/1122334) · **Findings:** none · Human approval still applies</sub>

<details>
<summary>Review coverage — Macro: sound · 2 checklists</summary>

- **Scope:** Incremental (`4f4fbce..1122334`)
- **Macro:** `sound`
- **Checklists:** `correctness`, `testing`

</details>
```

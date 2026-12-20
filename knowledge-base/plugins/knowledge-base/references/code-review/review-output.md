# Code review output

## Scope

This reference defines the shared voice, language selection, deduplication,
structure, and metadata footer for local diff-review reports and locally or
remotely delivered pull-request reviews. Step 5 formats the locked Pass 1–3
findings, severities, and recommended verdict as-is without re-grading,
softening, dropping, or reinterpreting them. Calling workflows own publication
authorization, platform API mechanics, and completion verification.

## When to update

Update this reference when real reviews expose unclear severity presentation,
mechanical or low-signal summaries, finding duplication, language mismatches
between local prompts and remote PR publications, or missing coverage metadata.

## Voice, evidence, and deduplication

- **Direct peer-engineer voice:** Address the author and human reviewers as a
  direct, candid, emotionally neutral peer engineer focused on code substance
  and concrete evidence, using plain, natural, human-readable prose. Keep
  mode/SHA work-log openers, file-count recaps, checklist attribution tags
  (such as `[security]`), and routine read-only disclaimers out of the prose;
  mention an unverified surface only when a specific unrun environment or
  post-merge dependency genuinely affects the merge decision.
- **Preserve locked Pass 1–3 conclusions:** Format the exact findings, severity
  tiers, and verdict locked at the end of Pass 3b. Never soften blocking
  severity, fold blocking defects into optional prose, or downgrade the
  recommended verdict during output formatting.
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

Derive the verdict heading directly from the locked Pass 1–3 finding set,
framing every review strictly as a recommendation:

- **Looks good (0 findings):** `### 🎉 Looks good — no issues found`
- **Looks good (`Low`/`Nit` only):**
  `### ✨ Looks good overall — N small suggestion(s)` (`N` = count of `Low` and
  `Nit` findings)
- **Needs changes (any open `High`/`Medium`):**
  `### 🛠️ N thing(s) to fix before merging` (`N` = count of open `High` and
  `Medium` findings)

### 2. Summary

Organize the summary in plain, natural prose scaled to the change's size and
complexity:

- **Lead with blockers when blockers exist:** When open `High` or `Medium`
  findings remain, open directly with what must change and why, putting the core
  blocking issues first ahead of secondary observations or optional suggestions.
- **Keep clean and suggestion-only summaries concise and grounded:** When no
  blockers exist, state briefly what you verified in the code and contracts—a
  short confirmation fits a small straightforward change, while larger or
  multi-part changes benefit from covering their main themes alongside any
  standout edge case, watchpoint, or external verification gap. On clean
  incremental rounds, keep the opening brief and leave per-blocker resolution
  details to `#### Prior blocking findings`.
- **Keep signal high:** Ground every remark in observed code, contracts, and
  behavior, skipping generic PR-description recaps and unchanged-invariant
  lists.
- **Keep remote inline reviews self-contained:** When findings live inline on a
  remote PR, name the core issues and where they sit in plain words upfront
  (blockers first, ahead of optional suggestions) so readers grasp what needs
  attention before opening individual diff hunks.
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
suffixes (such as parenthetical annotations or notes about unconfigured custom
checklists).

Required fields and values:

- **Mode and scope:** ``Full (`<base_short>..<head_short>`)`` (using the
  merge-base short SHA for three-dot PR or branch diffs, or the exact base short
  SHA for two-dot direct diffs), ``Full (`<base_short>..working-tree`)``
  (uncommitted local working-tree changes against `HEAD`),
  ``Incremental (`<prev_short>..<head_short>`)``, or
  ``Incremental (`same-head rerun`, `<head_short>`)``.
- **Findings:** severity counts (e.g., `1 high, 1 medium, 2 low`) or `none`.
- **Macro:** `sound` (no blocking macro defects; optional `Low`/`Nit`
  suggestions may appear), `blocking` (blocking macro defect(s) without Scoped
  Early-Exit), `early-exit (micro deferred)` (foundational macro defect
  triggered Scoped Early-Exit), or `n/a (same-head rerun, no code delta)`
  (code-free same-head rerun with no unlocked deferred-micro backfill).
- **Checklists:** comma-separated backticked sorted list of applied built-in
  checklist IDs and any additive custom checklist IDs (using a custom
  checklist's declared ID when specified, or a concise kebab-case slug derived
  from its title or filename), `` `none (general review)` `` (direct inspection
  within active Pass 3 scope when no checklist matches), or
  `` `n/a (same-head rerun, no code delta)` ``.
- **Approval reminder (remote PR publication):** `Human approval still applies`.

Destination layouts:

- **Local report (plain Markdown):** Two concise lines after `---`:

  ```markdown
  ---

  **Review:** <Mode and scope> · **Findings:** <counts or none>
  **Macro:** `<macro_token>` · **Checklists:** <checklists>
  ```

- **Remote PR publication (platforms supporting `<details>` and `<sub>`, such as
  GitHub and Azure DevOps):** Emit one `<sub>` status line followed by one
  collapsed `<details>` block (integrating CI provenance/model tokens inside the
  `<sub>` prefix when supplied by a CI caller):

  ```markdown
  ---

  <sub>🤖 <mode_header> · [`<head_short>`](commit_url) · **Findings:** <counts or none> · Human approval still applies</sub>

  <details>
  <summary>Review coverage — <coverage_summary></summary>

  - **Scope:** <Mode and scope>
  - **Macro:** `<macro_token>`
  - **Checklists:** <checklists>

  </details>
  ```

  Placeholder values:
  - `<mode_header>`: `Full review`,
    ``Incremental · `<prev_short>..<head_short>` ``, or
    `Incremental · same-head rerun`.
  - `<coverage_summary>` (plain text, no backticks):
    `Macro: <macro_token> · <N> checklist(s)`,
    `Macro: <macro_token> · general review`, or
    `same-head rerun (no code delta)`.
  - `<checklists>`: comma-separated backticked sorted checklist IDs, or the
    backticked fallback token (`` `none (general review)` `` or
    `` `n/a (same-head rerun, no code delta)` ``).

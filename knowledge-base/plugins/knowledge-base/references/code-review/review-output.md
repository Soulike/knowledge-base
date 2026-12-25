# Code review output

## Scope

This reference defines the shared voice, language selection, deduplication,
structure, and metadata footer for local present-state and diff reports and
locally or remotely delivered pull-request reviews. Output formatting presents the locked
Pass 1–3 findings, severities, and recommended verdict as-is without
re-grading, softening, dropping, or reinterpreting them. Calling workflows own
publication authorization, platform API mechanics, and completion verification.

An automated caller with its own task output contract controls final
serialization instead of the Markdown layouts below. Emit every locked
Pass 3b finding with its locked severity in the caller's format; a different
delivery format does not justify filtering or re-grading. If the contract
cannot represent the locked findings and severities, stop and report the
contract conflict rather than emit a partial result.

## When to update

Update this reference when real reviews expose unclear severity presentation,
mechanical or low-signal summaries, finding duplication, language mismatches
between local prompts and remote PR publications, or missing coverage metadata.

## Voice, evidence, and deduplication

- **Direct peer-engineer voice:** Address the author and human reviewers as a
  direct, candid, emotionally neutral peer engineer focused on code substance
  and concrete evidence in plain, natural, human-readable prose. Keep mode/SHA
  work-log openers, file-count recaps, checklist attribution tags (such as
  `[security]`), and routine read-only disclaimers out of prose; mention an
  unverified surface only when a specific unrun environment or dependency
  materially affects the conclusion.
- **Preserve locked Pass 1–3 conclusions:** Format the exact findings, severity
  tiers, and verdict locked at the end of Pass 3b—never softening blocking
  severity, folding blocking defects into optional prose, or downgrading the
  verdict during output formatting.
- **Visible, single-sourced findings:** Keep all findings directly visible
  (never inside `<details>`). Put each newly adopted finding's complete
  write-up once: as an anchored inline comment or under
  `#### Blocking findings` / `#### Optional suggestions` in the review body. On
  remote PRs with inline comments, briefly name those inline issues in the
  summary so it stands on its own.
- **Incremental non-repetition and filtering:** Account for prior open blockers
  once under `#### Prior blocking findings` without repeating their full
  write-ups under `#### Blocking findings` or re-posting duplicate inline
  comments on untouched lines; omit rejected false positives.
- **Per-finding essentials:** Include severity icon and label (`🔴 High`,
  `🟠 Medium`, `💡 Low`, `🧹 Nit`), concise title (plus `path:line` or semantic
  anchor in local reports or body-only findings; omit redundant `Location:`
  headers on line-anchored inline comments), concrete code/contract trigger and
  impact evidence, and an actionable fix (using a platform `suggestion` fence
  only for an exact, verified single-hunk edit).

## Dual-track language policy

Select output language strictly by delivery destination:

- **Local conversation output** (present-state, diff, and local PR reviews):
  match the user's conversation language unless another language is requested.
- **Authorized remote PR publication:** match the PR description and repository
  discussion's primary language (English fallback when unclear) unless a target
  language is explicitly specified. Keep local status updates in the user's
  language while authoring the published review in the PR/repository language.

## Review structure

### 1. Recommended verdict heading

Derive the verdict heading directly from the locked Pass 1–3 finding set,
framing every review strictly as a recommendation:

**Change reviews** (local diff and PR):

- **Looks good (0 findings):** `### 🎉 Looks good — no issues found`
- **Looks good (`Low`/`Nit` only):**
  `### ✨ Looks good overall — N small suggestion(s)` (`N` = count of `Low` and
  `Nit` findings)
- **Needs changes (any open `High`/`Medium`):**
  `### 🛠️ N thing(s) to fix before merging` (`N` = count of open `High` and
  `Medium` findings, including still-open carried-over blockers)

**Local present-state reviews:** Use the same counts, framed as current health:

- **Looks good (0 findings):** `### 🎉 Healthy — no issues found`
- **Looks good (`Low`/`Nit` only):**
  `### ✨ Healthy overall — N small suggestion(s)`
- **Needs changes (any open `High`/`Medium`):**
  `### 🛠️ Needs attention — N issue(s) to fix`

### 2. Summary

Write plain, natural prose scaled to the scope's size and complexity:

- **Lead with blockers when blockers exist:** Open directly with what must
  change and why, putting core blocking issues first ahead of secondary
  observations or optional suggestions.
- **Keep clean and suggestion-only summaries concise and grounded:** State
  briefly what you verified in code and contracts—a short confirmation for a
  small change, or main themes plus any standout edge case, watchpoint, or
  external verification gap for larger changes. On clean incremental rounds,
  keep the opening brief and leave resolution details to
  `#### Prior blocking findings`.
- **Keep signal high:** Ground every remark in observed code, contracts, and
  behavior; skip generic PR-description recaps and unchanged-invariant lists.
- **Keep remote inline reviews self-contained:** Name the core inline issues
  and where they sit in plain words upfront (blockers first) so readers grasp
  what needs attention before opening individual hunks.
- **Disclose [Scoped Early-Exit](macro-design-review.md#scoped-early-exit)
  when triggered:** State which superseded areas are in deferred micro scope—
  accurately noting whether line-level micro checks were skipped in Pass 2 or
  non-red-line local findings were withheld after late Pass 3b escalation—and
  confirm that independent areas and the three red lines were checked.

### 3. Prior blocking findings (incremental reviews with prior blockers)

Use `#### Prior blocking findings` with one concise line per prior open blocker
showing its disposition (`✅ **F1 — Resolved:** ...`,
`🔄 **F1 — Withdrawn / Reclassified:** ...`, or
`🟠 **F1 — Still open:** ...`) and a reference or link to its earlier comment
or anchor. Carried-over blockers belong solely in this section (without
repeating their full write-ups under `#### Blocking findings`), while
still-open blockers continue to count toward the verdict heading and metadata
footer `Findings:` counts.

### 4. Findings

Present only **newly adopted findings** in this section (omit empty finding
headings, or omit this section altogether when no newly adopted findings
exist):

- **Severity ordering:** Group newly adopted findings under
  `#### Blocking findings` (`High` then `Medium`) and
  `#### Optional suggestions` (`Low` then `Nit`), placing foundational
  **macro findings first** within each tier.
- **Local report:** Present each newly adopted finding once under those
  headings with location/anchor, evidence, and concrete fix, keeping
  carried-over blockers solely in `#### Prior blocking findings`.
- **Authorized remote PR publication:** Choose each newly adopted finding's
  destination by single-hunk diff anchorability—never duplicating its full
  write-up in both places:
  - **Inline comment (pinned to the reviewed head commit):** findings wholly
    evidenced within one diff hunk, including single-hunk macro-design findings.
  - **Consolidated review body (or PR-level threads):** findings that cannot be
    anchored to one diff hunk—cross-file or multi-hunk macro-design findings,
    out-of-hunk findings, and inline batch overflow.

### 5. Compact metadata footer

End with `---` and format coverage metadata with exact field values without
extra commentary suffixes (such as
parenthetical annotations or notes about unconfigured custom checklists).

Required fields and values:

- **Mode and scope (change reviews; 7-character short SHAs):** ``Full (`<base_short>..<head_short>`)`` (merge-base short
  SHA for three-dot PR/branch diffs; exact base short SHA for two-dot direct
  diffs), ``Full (`<base_short>..working-tree`)`` (uncommitted local working
  tree against `HEAD`), ``Incremental (`<prev_short>..<head_short>`)``, or
  ``Incremental (`same-head rerun`, `<head_short>`)``.
- **Subject and scope (present-state):** Identify the inspected subject
  (workspace and `working tree`, or a single pinned revision) and the
  resolved paths, module, repository, or manifest target set. Use no
  comparison range.
- **Findings:** severity counts combining newly adopted findings and
  still-open carried-over blockers (e.g., `1 high, 1 medium, 2 low`), or
  `none`.
- **Macro:** `sound` (no blocking macro defects; `Low`/`Nit` suggestions may
  appear), `blocking` (blocking macro defect(s) without Scoped Early-Exit),
  `early-exit (micro deferred)` (foundational macro defect triggered Scoped
  Early-Exit), or `n/a (same-head rerun, no code delta)` (code-free same-head
  rerun without unlocked deferred-micro backfill).
- **Checklists:** comma-separated backticked sorted list of applied built-in
  and additive custom checklist IDs (using its declared ID when specified, else
  a concise kebab-case slug from its title, falling back to its filename),
  `` `none (general review)` `` (direct inspection when no checklist matches),
  or `` `n/a (same-head rerun, no code delta)` ``.
- **Approval reminder (remote PR publication):** `Human approval still applies`.

Destination layouts:

- **Local change report (plain Markdown):** Two concise lines after `---`:

  ```markdown
  ---

  **Review:** <Mode and scope> · **Findings:** <counts or none>
  **Macro:** `<macro_token>` · **Checklists:** <checklists>
  ```

- **Local present-state report (plain Markdown):** Two concise lines after `---`:

  ```markdown
  ---

  **Subject:** <workspace or revision> · **Scope:** <resolved targets> · **Findings:** <counts or none>
  **Macro:** `<macro_token>` · **Checklists:** <checklists>
  ```

- **Remote PR publication (platforms supporting `<details>` and `<sub>`, such as
  GitHub and Azure DevOps):** One plain-text `<sub>` status line followed by
  one collapsed `<details>` block (with any caller-supplied metadata appended
  inside `<details>` rather than inside `<sub>`). Keep every token inside
  `<sub>...</sub>` and `<summary>...</summary>` strictly plain text: write
  plain text only and never emit Markdown formatting (backticks, `**`, or links)
  or nested HTML tags (`<a>`, `<code>`, `<b>`) inside them—even when another
  review in the thread renders HTML—because platform and CI HTML sanitizers or
  inline parsers rewrite or escape nested tags:

  ```markdown
  ---

  <sub>🤖 AI review · <Scope_plain> · Findings: <counts or none> · Human approval still applies</sub>

  <details>
  <summary>Review coverage — <coverage_summary></summary>

  - **Macro:** `<macro_token>`
  - **Checklists:** <checklists>

  </details>
  ```

  Placeholder values:
  - `<Scope_plain>` (plain text, exact **Mode and scope** value without
    backticks): `Full (<base_short>..<head_short>)`,
    `Incremental (<prev_short>..<head_short>)`, or
    `Incremental (same-head rerun, <head_short>)`.
  - `<coverage_summary>` (plain text, no backticks or nested HTML):
    `Macro: <macro_token> · <N> checklist(s)`,
    `Macro: <macro_token> · general review`, or
    `same-head rerun (no code delta)`.
  - `<checklists>`: comma-separated backticked sorted checklist IDs, or the
    backticked fallback token (`` `none (general review)` `` or
    `` `n/a (same-head rerun, no code delta)` ``).

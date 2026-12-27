# Code review output

## Scope

This reference defines the shared voice, language selection, deduplication,
structure, and metadata footer for local present-state and diff reports and
locally or remotely delivered pull-request reviews. Present the locked review
findings, severities, and recommended verdict as-is without re-grading,
softening, dropping, folding blocking defects into optional prose, or
reinterpreting them. Calling workflows own publication authorization, platform
API mechanics, and completion verification.

An automated caller with its own task output contract controls final
serialization instead of the Markdown layouts below. Emit every locked
verified finding with its locked severity in the caller's format; if the
contract cannot represent them, stop and report the contract conflict rather
than emit a partial result.

## When to update

Update this reference when real reviews expose unclear severity presentation,
mechanical or low-signal summaries, finding duplication, language mismatches
between local prompts and remote PR publications, or missing coverage metadata.

## Voice, evidence, and deduplication

- **Direct peer-engineer voice:** Address the author and human reviewers as a
  direct, candid, emotionally neutral peer engineer focused on artifact
  substance and concrete evidence in plain, natural, human-readable prose. Keep
  mode/SHA work-log openers, file-count recaps, checklist attribution tags
  (such as `[security]`), and routine read-only disclaimers out of prose;
  mention an unverified surface only when a specific unrun environment or
  dependency materially affects the conclusion.
- **Visibility and filtering:** Keep all adopted findings directly visible
  (never inside `<details>`), present each finding's full write-up once, and
  omit rejected false positives.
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

Derive the verdict heading directly from the locked finding set, framing every
review strictly as a recommendation:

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
  briefly what you verified in artifacts and contracts—a short confirmation for
  a small scope, or main themes plus any standout edge case, watchpoint, or
  external verification gap for larger scopes. On clean incremental rounds,
  keep the opening brief and leave resolution details to
  `#### Prior blocking findings`.
- **Keep signal high:** Ground every remark in observed code, contracts, and
  behavior; skip generic PR-description recaps and unchanged-invariant lists.
- **Keep remote inline reviews self-contained:** Name the core inline issues
  and where they sit in plain words upfront (blockers first) so readers grasp
  what needs attention before opening individual hunks.
- **Disclose Scoped Early-Exit when active:** State which superseded areas
  are deferred and which stages were deferred—distinguishing **Justification
  Early-Exit** (`design & implementation` deferred, skipping Design fixes and
  Implementation line-level checks on superseded areas) from **Design
  Early-Exit** (`implementation` deferred, skipping Implementation line-level
  checks), or noting when superseded Design advice and/or non-red-line local
  findings were withheld after late Verification in-place synthesis—and confirm
  that independent non-superseded areas and the three cross-cutting red lines
  were checked.

### 3. Prior blocking findings (incremental reviews with prior blockers)

Use `#### Prior blocking findings` with one concise line per prior open blocker
showing its disposition (`✅ **F1 — Resolved:** ...`,
`🔄 **F1 — Withdrawn / Reclassified:** ...`, or
`🟠 **F1 — Still open:** ...`) and a reference or link to its earlier comment
or anchor. Keep carried-over blockers solely here (never repeating full
write-ups under `#### Blocking findings` or re-posting duplicate inline
comments on untouched lines); still-open blockers still count toward the
verdict heading and metadata footer `Findings:` counts.

### 4. Findings

Present only **newly adopted findings** in this section (omit empty finding
headings, or omit this section altogether when no newly adopted findings
exist):

- **Severity ordering:** Group newly adopted findings under
  `#### Blocking findings` (`High` then `Medium`) and
  `#### Optional suggestions` (`Low` then `Nit`), placing foundational
  **Justification findings first, followed by Design findings, then
  Implementation findings** within each severity tier.
- **Local report:** Present each newly adopted finding once under those
  headings with location/anchor, evidence, and concrete fix.
- **Authorized remote PR publication:** Choose each newly adopted finding's
  destination by single-hunk diff anchorability—never duplicating its full
  write-up in both places:
  - **Inline comment (pinned to the reviewed head commit):** findings wholly
    evidenced within one diff hunk, including single-hunk justification or
    design findings.
  - **Consolidated review body (or PR-level threads):** findings that cannot be
    anchored to one diff hunk—cross-file or multi-hunk justification or design
    findings, out-of-hunk findings, and inline batch overflow.

### 5. Compact metadata footer

End with `---` and format coverage metadata with exact field values without
extra commentary suffixes (such as parenthetical annotations or notes about
unconfigured custom checklists). For change-review SHAs, use **7-character
short commit SHAs** only—never ephemeral local synthetic tree OIDs such as
`git merge-tree` outputs.

Required fields and values:

- **Review (change reviews):** ``Full (`<base_short>..<head_short>`)``
  (merge-base short SHA for three-dot PR/branch diffs; exact base short SHA for
  two-dot direct diffs), ``Full (`<base_short>..working-tree`)`` (uncommitted
  local working tree against `HEAD`), or
  ``Incremental (head `<prev_short>` → `<head_short>`)`` (prior and current
  reviewed heads, even when equal).
- **Inspected (incremental only):** Report the actual code inspection from
  [the incremental protocol](incremental-review.md#incremental-stage-execution).
  Include each applicable part:
  - **Non-empty delta:** Use `` `<prev_short>..<head_short>` `` when the prior
    head is the baseline. For a transplanted baseline, name the prior reviewed
    head, the prior and current comparison bases, and the current head, e.g.,
    `` `123abcd` transplanted from `111aaaa` onto `222bbbb` vs `456def0` ``.
  - **PR-impacting post-sync overlap:** Name the affected PR areas inspected.
  - **Backfill or re-audit:** Name each affected area by semantic anchor and
    state whether it received Design + Implementation backfill (after
    Justification deferral), Implementation backfill (after Design deferral),
    or re-audit.

  Use `no code delta` only when none of these applies (re-verification of prior
  blockers and fragile assumptions alone).

- **Subject and scope (present-state):** Identify the inspected subject
  (workspace and `working tree`, or a single pinned revision) and the
  resolved paths, module, repository, or manifest target set. Use no
  comparison range.
- **Findings:** severity counts combining newly adopted findings and
  still-open carried-over blockers (e.g., `1 high, 1 medium, 2 low`), or
  `none`.
- **Justification:** the recorded Justification outcome token (`sound`,
  `blocking`, or `early-exit (design & implementation deferred)`).
- **Design:** the recorded Design outcome token across remaining non-superseded
  active areas and any still-open prior Design blockers (`sound`, `blocking`,
  or `early-exit (implementation deferred)`—including under partial
  Justification Early-Exit, upfront or via late Verification synthesis), or
  `deferred` only when Justification Early-Exit (upfront or via late
  Verification synthesis) supersedes the entire active scope and no prior
  Design blocker remains open.
- **Checklists:** comma-separated backticked sorted list of applied built-in
  and additive custom checklist IDs (using its declared ID when specified, else
  a concise kebab-case slug from its title, falling back to its filename),
  `` `none (general review)` `` (direct inspection when no checklist matches).
- When **Inspected** is `no code delta`, use `n/a (no code delta)` for
  **Justification**, **Design**, and **Checklists**.
- **Approval reminder (remote PR publication):** `Human approval still applies`.

Destination layouts:

- **Local change report (plain Markdown):** Include **Inspected** only for
  incremental reviews. Example: a same-head Design + Implementation backfill of
  invoice rounding after a Justification blocker withdrawal.

  ```markdown
  ---

  **Review:** Incremental (head `abc1234` → `abc1234`) · **Findings:** none
  **Justification:** `sound` · **Design:** `sound` · **Checklists:** `correctness`
  **Inspected:** Design + Implementation backfill: `invoice.ts :: rounding`
  ```

- **Local present-state report (plain Markdown):** Two concise lines after `---`:

  ```markdown
  ---

  **Subject:** <workspace or revision> · **Scope:** <resolved targets> · **Findings:** <counts or none>
  **Justification:** `<justification_token>` · **Design:** `<design_token>` · **Checklists:** <checklists>
  ```

- **Remote PR publication (platforms supporting `<details>` and `<sub>`, such as
  GitHub and Azure DevOps):** One `<sub>` status line followed by one collapsed
  `<details>` block (with any caller-supplied metadata appended inside
  `<details>`). Include **Inspected** only for incremental reviews. Keep
  `<sub>...</sub>` and `<summary>...</summary>` strictly plain text—no
  Markdown formatting (backticks, `**`, or links) or nested HTML tags (`<a>`,
  `<code>`, `<b>`), even when another review renders HTML—because platform
  and CI HTML sanitizers or inline parsers rewrite or escape nested tags.
  Example: the same-head backfill above.

  ```markdown
  ---

  <sub>🤖 AI review · Incremental (head abc1234 → abc1234) · Findings: none · Human approval still applies</sub>

  <details>
  <summary>Review coverage — Justification: sound · Design: sound · 1 checklist</summary>

  - **Justification:** `sound`
  - **Design:** `sound`
  - **Checklists:** `correctness`
  - **Inspected:** Design + Implementation backfill: `invoice.ts :: rounding`

  </details>
  ```

  In `<sub>`, use the exact **Review** value without backticks. In
  `<summary>`, use `Review coverage —` followed by
  `Justification: <justification_token> · Design: <design_token> · <N> checklist(s)`,
  `Justification: <justification_token> · Design: <design_token> · general review`,
  or `no code delta` when **Inspected** is `no code delta`.

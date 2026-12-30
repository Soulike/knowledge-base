# Pull-request review output

## Scope

This reference is the sole authoritative owner of pull-request output
formatting for both local PR reports and authorized remote PR publication:
dual-track language selection, remote finding placement, Justification-hold and
Standard layouts, prior-blocker dispositions, and the structured metadata
footer (including HTML sanitizer-safe remote `<sub>` and `<details>` blocks).
Present the locked findings, severities, and recommended verdict from
[Pre-output verdict lock](../../../references/code-review/review-standards.md#pre-output-verdict-lock)
using
[Direct peer-engineer voice](../../../references/code-review/review-standards.md#direct-peer-engineer-voice)
without re-grading, softening, dropping, folding blocking defects into optional
prose, or reinterpreting them. [Review a pull request](../SKILL.md) and the
platform references own publication authorization, platform APIs, and
post-publish verification.

## When to update

Update this reference when PR reviews expose unclear severity presentation,
finding duplication, language mismatches between local prompts and remote PR
publications, HTML sanitizer corruption, or missing coverage metadata.

## Dual-track language policy

Select output language strictly by delivery destination:

- **Local PR conversation output:** Match the user's conversation language
  unless another language is requested.
- **Authorized remote PR publication:** Match the PR description and repository
  discussion's primary language (English fallback when unclear) unless a target
  language is explicitly specified. Keep local status updates in the user's
  language while authoring the published review in the PR/repository language.

## Remote finding placement

For authorized remote PR publication, route each newly adopted finding without
duplicating its full write-up (and never re-post duplicate inline comments for
carried-over prior blockers):

- **Consolidated review body (or top-level PR threads per the active platform
  reference):** **Always** place whole-PR Justification-hold blockers (and any
  qualifying `#### Safety note`) here with explicit `path:line` or semantic
  anchors—even when evidenced within a single diff hunk—so a Justification hold
  emits **zero inline code comments** and is never buried in Files Changed.
  Also place cross-file or multi-hunk localized Justification or Design
  findings, out-of-hunk findings, and inline batch overflow here.
- **Inline comment (pinned to the reviewed head commit):** Place findings
  wholly evidenced within one diff hunk here when the review is not halted at
  Justification (including single-hunk localized Justification or Design
  findings).

## Select the output layout

Choose exactly one layout from the locked findings and stage outcomes, framing
every review strictly as a recommendation:

- **Active Justification hold** (newly adopted whole-PR Justification halt—
  upfront or via Late Verification root-cause elevation—**or** any carried-over
  prior Justification hold that remains `still open`, including on a
  no-code-delta rerun): follow
  [Justification-hold layout](#justification-hold-layout).
- **Otherwise** (Justification cleared with no active Justification hold):
  follow [Standard review layout](#standard-review-layout).

## Justification-hold layout

Use this layout whenever a Justification hold is active. Omit combined fix
counts so a premise or direction hold never reads like a repair checklist.

1. **Verdict heading:**
   `### 🛑 Change not justified — justify or reconsider before merging`
2. **Summary:** Open directly in plain, grounded prose with _why_ the PR is not
   justified (premise, alignment, unsoundness, necessity, or ROI—never an
   implementation symptom). State plainly that **`Design` and `Implementation`
   review were skipped** (or, after Late Verification root-cause elevation,
   that their findings were superseded and withheld) pending justification, and
   invite the author or human decision-owner to choose among the
   direction-level paths forward in
   [PR Justification gate](pr-justification.md#whole-pr-justification-halt). On
   incremental rounds where a prior Justification hold remains `still open`,
   keep the opening brief and grounded in why the hold still stands, leaving
   disposition details to `#### Prior blocking findings`.
3. **Prior blocking findings (incremental PRs with prior blockers):** Use
   `#### Prior blocking findings` with one concise line per prior open blocker
   showing its disposition (`✅ **F1 — Resolved:** ...` for verified fixes,
   `🔄 **F1 — Withdrawn / Reclassified:** ...` for refuted findings or
   authoritative human decision-owner overrides,
   `⏸️ **F1 — Deferred (superseded by Justification hold):** ...`, or
   `🟠 **F1 — Still open (justification hold):** ...`) and a link or anchor to
   its earlier comment. List `still open` Justification-hold blockers first and
   keep carried-over blockers solely here (never repeating full write-ups under
   newly adopted findings below). Still-open blockers count toward `Findings:`,
   while `deferred` superseded blockers do not count as active open findings
   while the hold stands.
4. **Newly adopted findings** (omit when none exist):
   - Emit **only** `#### Justification blockers` (`High` then `Medium`)—no
     Design findings, no Implementation findings, no
     `#### Optional suggestions`, and zero inline code comments remotely.
   - **Per-finding essentials:** Include severity icon and label (`🔴 High`,
     `🟠 Medium`), explicit `path:line` or semantic anchor, and the
     direction-level title, concrete evidence, Mechanism-Upgrade Invariance
     rationale, and paths forward per
     [Direction criteria](../../../references/code-review/direction-criteria.md#direction-blocking-bar-and-anti-gatekeeping)
     and [PR Justification gate](pr-justification.md#whole-pr-justification-halt)—
     never an actionable local fix, platform `suggestion` diff fence, or inline
     heuristic tweak on a rejected mechanism.
   - Append one brief top-level `#### Safety note` **only** when a severe
     active hazard qualifies under
     [Whole-PR Justification halt](pr-justification.md#whole-pr-justification-halt)
     or Late Verification root-cause elevation.
5. **Metadata footer:** Format per
   [Compact metadata footer](#compact-metadata-footer) (recording
   `Justification: early-exit (design & implementation deferred)`,
   `Design: deferred`, `Checklists: deferred`, and `checklists deferred` in
   remote `<summary>`, or `n/a (no code delta)` on a pure no-code-delta rerun).

## Standard review layout

Use this layout whenever no Justification hold is active.

1. **Verdict heading:**
   - **Looks good (0 findings):** `### 🎉 Looks good — no issues found`
   - **Looks good (`Low`/`Nit` only):**
     `### ✨ Looks good overall — N small suggestion(s)` (`N` = count of `Low`
     and `Nit` findings)
   - **Needs changes (any open `High`/`Medium`):**
     `### 🛠️ N thing(s) to fix before merging` (`N` = count of open `High` and
     `Medium` findings, including still-open carried-over blockers)
2. **Summary:** Write plain, natural prose scaled to the PR's size and
   complexity:
   - **Lead with blockers when blockers exist:** Open directly with what must
     change and why, placing core blocking issues ahead of secondary
     observations or optional suggestions.
   - **Keep clean and suggestion-only summaries concise and grounded:** State
     briefly what you verified in code and contracts—a short confirmation for a
     small PR, or main themes plus any standout edge case, watchpoint, or
     external verification gap for larger PRs. On clean incremental rounds,
     keep the opening brief and leave resolution details to
     `#### Prior blocking findings`.
   - **Keep signal high:** Ground every remark in observed code, contracts, and
     behavior; skip generic PR-description recaps and unchanged-invariant
     lists.
   - **Keep remote inline reviews self-contained:** Name the core inline issues
     and where they sit in plain words upfront (blockers first) so readers
     grasp what needs attention before opening individual hunks.
   - **Disclose area-scoped Design deferral when active:** When
     `Design: early-exit (implementation deferred)` applies (upfront or via
     Late Verification root-cause elevation), state which superseded areas had
     Implementation deferred and confirm that independent non-superseded areas
     and the three cross-cutting red lines were checked.
3. **Prior blocking findings (incremental PRs with prior blockers):** Use
   `#### Prior blocking findings` with one concise line per prior open blocker
   showing its disposition (`✅ **F1 — Resolved:** ...` for verified fixes,
   `🔄 **F1 — Withdrawn / Reclassified:** ...` for refuted findings or
   authoritative human decision-owner overrides, or
   `🟠 **F1 — Still open:** ...`) and a reference or link to its earlier
   comment or anchor. Keep carried-over blockers solely here (never repeating
   full write-ups under newly adopted findings below); still-open blockers
   count toward the verdict heading and metadata footer `Findings:` counts.
4. **Newly adopted findings** (omit empty headings, or omit this section when
   no newly adopted findings exist):
   - **Per-finding essentials:** Include severity icon and label (`🔴 High`,
     `🟠 Medium`, `💡 Low`, `🧹 Nit`), concise title (plus `path:line` or
     semantic anchor in local reports or body-only findings; omit redundant
     `Location:` headers on line-anchored inline comments), concrete code or
     contract trigger and impact evidence, and an **actionable fix** (using a
     platform `suggestion` fence only for an exact, verified single-hunk edit).
   - **Grouping and ordering:** Group under `#### Blocking findings` (`High`
     then `Medium`) and `#### Optional suggestions` (`Low` then `Nit`),
     ordering localized Justification findings first, followed by Design
     findings, then Implementation findings within each severity tier.
   - **Placement:** Local reports present each finding once under those
     headings; authorized remote publication routes each finding via
     [Remote finding placement](#remote-finding-placement).
5. **Metadata footer:** Format per
   [Compact metadata footer](#compact-metadata-footer).

## Compact metadata footer

End every PR review with `---` and format coverage metadata with exact field
values and zero extra commentary suffixes (such as parenthetical annotations or
notes about unconfigured custom checklists). Use **7-character short commit
SHAs** only—**never** publish ephemeral local synthetic tree OIDs such as
`git merge-tree` outputs.

### Required fields and values

- **`Review`:** ``Full (`<base_short>..<head_short>`)`` (merge-base short SHA
  for three-dot PR diffs; exact base short SHA for two-dot diffs) or
  ``Incremental (head `<prev_short>` → `<head_short>`)`` (prior and current
  reviewed heads, even when equal).
- **`Findings`:** Severity counts combining newly adopted findings and
  still-open carried-over blockers (e.g., `1 high, 1 medium, 2 low`), or
  `none` (excluding `deferred` superseded blockers during an active
  Justification hold).
- **`Justification`:**
  - `sound` (cleared Justification, including when Design or Implementation
    issues remain or on an unchanged-head Design-only backfill with no open
    Justification blockers),
  - `blocking` (confirmed localized Justification defect whose core purpose and
    approach remain intact), or
  - `early-exit (design & implementation deferred)` (active whole-PR
    Justification halt—upfront, carried-over still open, or via Late
    Verification elevation).
- **`Design`:**
  - `sound` (no blocking Design defects on non-superseded areas),
  - `blocking` (blocking Design defect without superseding retained structure),
  - `early-exit (implementation deferred)` (confirmed blocking Design defect
    defers Implementation in superseded areas—upfront or via Late Verification
    elevation), or
  - `deferred` (whole-PR Justification halt skipped Design or superseded and
    withheld Design findings).
- **`Checklists`:** Comma-separated backticked sorted list of applied built-in
  and additive custom checklist IDs (preserving any declared ID verbatim—for
  example, a caller-namespaced ID such as `` `consumer:<id>` ``—otherwise a
  concise kebab-case slug from its title, falling back to its filename),
  `` `none (general review)` `` (zero-match direct inspection), or `deferred`
  (whole-PR Justification halt skipped Implementation or withheld
  Implementation findings).
- **`Inspected` (incremental only):** Report the actual code inspection from
  [PR incremental review overlay](incremental.md). Include each applicable
  part:
  - **Non-empty delta:** Use `` `<prev_short>..<head_short>` `` when the prior
    head is the baseline. For a transplanted baseline, name the prior reviewed
    head, prior and current comparison bases, and current head, e.g.,
    `` `123abcd` transplanted from `111aaaa` onto `222bbbb` vs `456def0` ``
    (never the synthetic tree OID).
  - **PR-impacting post-sync overlap:** Name the affected PR areas inspected.
  - **Backfill or re-audit:** Report full-scope
    `Design + Implementation backfill` across `<base_short>..<head_short>`
    after a cleared Justification hold; name each affected area by semantic
    anchor for `Implementation backfill` (after cleared Design deferral) or
    re-audit.
  - Use `no code delta` **only** when none of the above applies.
- **No-code-delta override:** When **Inspected** is `no code delta`, use
  `n/a (no code delta)` for **Justification**, **Design**, and **Checklists**.
- **Approval reminder (remote PR publication):** `Human approval still applies`.

### Destination layouts

- **Local PR report (plain Markdown):** Include **Inspected** only for
  incremental reviews. Example (same-head full `Design + Implementation`
  backfill after a cleared Justification hold):

  ```markdown
  ---

  **Review:** Incremental (head `abc1234` → `abc1234`) · **Findings:** none
  **Justification:** `sound` · **Design:** `sound` · **Checklists:** `correctness`
  **Inspected:** full Design + Implementation backfill (`111aaaa..abc1234`)
  ```

- **Remote PR publication (platforms supporting `<details>` and `<sub>`, such
  as GitHub and Azure DevOps):** One `<sub>` status line followed by one
  collapsed `<details>` block (with any caller-supplied metadata appended
  inside `<details>`). Include **Inspected** only for incremental reviews.
  **HTML sanitizer safety:** Keep `<sub>...</sub>` and `<summary>...</summary>`
  strictly plain text—zero Markdown formatting (no backticks, `**`, or links)
  and zero nested HTML tags (no `<a>`, `<code>`, `<b>`), even when another
  review renders HTML—because platform and CI HTML sanitizers or inline parsers
  rewrite or escape nested markup.

  ```markdown
  ---

  <sub>🤖 AI review · Incremental (head abc1234 → abc1234) · Findings: none · Human approval still applies</sub>

  <details>
  <summary>Review coverage — Justification: sound · Design: sound · 1 checklist</summary>

  - **Justification:** `sound`
  - **Design:** `sound`
  - **Checklists:** `correctness`
  - **Inspected:** full Design + Implementation backfill (`111aaaa..abc1234`)

  </details>
  ```

  In `<sub>`, use the exact **Review** value without backticks. In
  `<summary>`, use `Review coverage —` followed by:
  - `Justification: <justification_token> · Design: <design_token> · <N> checklist(s)`,
  - `Justification: <justification_token> · Design: <design_token> · general review`,
  - `Justification: <justification_token> · Design: deferred · checklists deferred`
    (on a whole-PR Justification halt—upfront, carried-over still open, or via
    Late Verification elevation), or
  - `no code delta` when **Inspected** is `no code delta`.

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

## Shared output rules

### Voice, visibility, and deduplication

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

### Dual-track language policy

Select output language strictly by delivery destination:

- **Local conversation output** (present-state, diff, and local PR reviews):
  match the user's conversation language unless another language is requested.
- **Authorized remote PR publication:** match the PR description and repository
  discussion's primary language (English fallback when unclear) unless a target
  language is explicitly specified. Keep local status updates in the user's
  language while authoring the published review in the PR/repository language.

### Remote finding placement

For authorized remote PR publication, choose each newly adopted finding's
destination without duplicating its full write-up (and never re-post duplicate
inline comments for carried-over prior blockers):

- **Consolidated review body (or top-level PR threads per the active platform
  reference):** **Always** place `Justification: early-exit` blockers (and any
  qualifying `#### Safety note`) here with explicit `path:line` or semantic
  anchors—even when evidenced within a single diff hunk—so a Justification hold
  is never mixed into inline code comments or buried in Files Changed. Also
  place cross-file or multi-hunk `Justification: blocking` or `Design`
  findings, out-of-hunk findings, and inline batch overflow here.
- **Inline comment (pinned to the reviewed head commit):** Findings wholly
  evidenced within one diff hunk when the review is not halted at Justification
  (including single-hunk `Justification: blocking` or `Design` findings).

### Compact metadata footer

End every review with `---` and format coverage metadata with exact field
values without extra commentary suffixes (such as parenthetical annotations or
notes about unconfigured custom checklists). For change-review SHAs, use
**7-character short commit SHAs** only—never ephemeral local synthetic tree
OIDs such as `git merge-tree` outputs.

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
  - **Backfill or re-audit:** Report full-scope
    `Design + Implementation backfill` across `<base_short>..<head_short>`
    after a cleared Justification hold; name each affected area by semantic
    anchor for `Implementation backfill` (after `Design: early-exit`) or
    re-audit.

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
- **Design:** the recorded Design outcome token across non-superseded active
  areas and still-open prior Design blockers (`sound`, `blocking`, or
  `early-exit (implementation deferred)`), or `deferred` when whole-change (or
  full-target present-state) Justification Early-Exit halted the review before
  Design (upfront or via late Verification synthesis).
- **Checklists:** comma-separated backticked sorted list of applied built-in
  and additive custom checklist IDs (using its declared ID when specified, else
  a concise kebab-case slug from its title, falling back to its filename),
  `` `none (general review)` `` (direct inspection when no checklist matches),
  or `deferred` when whole-change (or full-target present-state) Justification
  Early-Exit skipped Implementation upfront or withheld Implementation findings
  via late Verification synthesis.
- When **Inspected** is `no code delta`, use `n/a (no code delta)` for
  **Justification**, **Design**, and **Checklists**.
- **Approval reminder (remote PR publication):** `Human approval still applies`.

Destination layouts:

- **Local change report (plain Markdown):** Include **Inspected** only for
  incremental reviews. Example: a same-head full `Design + Implementation`
  backfill after a Justification hold withdrawal.

  ```markdown
  ---

  **Review:** Incremental (head `abc1234` → `abc1234`) · **Findings:** none
  **Justification:** `sound` · **Design:** `sound` · **Checklists:** `correctness`
  **Inspected:** full Design + Implementation backfill (`111aaaa..abc1234`)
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
  - **Inspected:** full Design + Implementation backfill (`111aaaa..abc1234`)

  </details>
  ```

  In `<sub>`, use the exact **Review** value without backticks. In
  `<summary>`, use `Review coverage —` followed by
  `Justification: <justification_token> · Design: <design_token> · <N> checklist(s)`,
  `Justification: <justification_token> · Design: <design_token> · general review`,
  `Justification: <justification_token> · Design: deferred · checklists deferred`
  (when Implementation is deferred upfront or withheld via late Verification
  synthesis), or `no code delta` when **Inspected** is `no code delta`.

## Select the output layout

Choose exactly one layout below from the locked finding set and stage outcomes,
framing every review strictly as a recommendation:

- **Active Justification Early-Exit** (newly adopted
  `Justification: early-exit (design & implementation deferred)` **or** any
  carried-over prior Justification Early-Exit blocker that remains `still open`,
  including on a no-code-delta rerun): follow
  [Justification-hold layout](#justification-hold-layout).
- **Otherwise** (Justification cleared—`sound` or localized
  `Justification: blocking`, with no still-open Justification Early-Exit
  blocker): follow [Standard review layout](#standard-review-layout).

## Justification-hold layout

Use this layout whenever Justification Early-Exit is active. Omit combined fix
counts so a premise or direction hold never reads like a repair checklist.

1. **Verdict heading:**
   - **Change reviews (local diff and PR):**
     `### 🛑 Change not justified — justify or reconsider before merging`
   - **Local present-state reviews:**
     `### 🛑 Reconsider approach — foundational direction concern`
2. **Summary:** Write plain, grounded prose opening directly with _why_ the
   change or approach is not justified (premise, alignment, unsoundness,
   necessity, or ROI—never an implementation symptom). State plainly that
   **`Design` and `Implementation` review were skipped** (or, after late
   Verification synthesis, that their findings were superseded and withheld)
   pending justification—or, in partial present-state review, which
   obsolete/unsound subsystem was deferred while independent live modules and
   the three cross-cutting red lines were checked—and invite the author or
   human decision-owner to choose among the direction-level paths forward in
   [Justification framing](stages/justification.md#concrete-evidence-blocking-bar-and-human-framing).
   On incremental rounds where a prior Justification hold remains `still open`,
   keep the opening brief and grounded in why the hold still stands, leaving
   disposition details to `#### Prior blocking findings`.
3. **Prior blocking findings (incremental reviews with prior blockers):** Use
   `#### Prior blocking findings` with one concise line per prior open blocker
   showing its disposition (`✅ **F1 — Resolved:** ...`,
   `🔄 **F1 — Withdrawn / Reclassified:** ...`,
   `⏸️ **F1 — Deferred (superseded by Justification hold):** ...`, or
   `🟠 **F1 — Still open (justification hold):** ...`) and a link or anchor to
   its earlier comment. List `still open` Justification Early-Exit blockers
   first and keep carried-over blockers solely here (never repeating full
   write-ups under newly adopted findings below). Still-open blockers count
   toward `Findings:`, while deferred superseded blockers do not count as
   active open findings while the hold stands.
4. **Newly adopted findings** (omit empty headings, or omit this section when
   no newly adopted findings exist):
   - **Per-finding essentials (Justification Early-Exit blockers):** Include
     severity icon and label (`🔴 High`, `🟠 Medium`), explicit `path:line` or
     semantic anchor, and the direction-level title, evidence, invariance
     rationale, and paths forward defined in
     [Justification framing](stages/justification.md#concrete-evidence-blocking-bar-and-human-framing)—never
     an actionable fix, platform `suggestion` diff fence, or inline heuristic
     tweak on a rejected mechanism.
   - **Whole-change Justification halt (all change reviews; full-target
     present-state reviews):** Emit **only** `#### Justification blockers`
     (`High` then `Medium`)—no Design findings, Implementation findings, or
     `#### Optional suggestions`. Append one brief top-level `#### Safety note`
     only when a severe active hazard qualifies under
     [Whole-change Justification halt](review-methodology.md#whole-change-justification-halt-change-reviews-and-full-target-audits)
     or
     [Late Verification in-place synthesis](review-methodology.md#late-verification-in-place-synthesis).
     On authorized remote PRs, place everything in the top-level body/threads
     per [Remote finding placement](#remote-finding-placement) with zero inline
     code comments.
   - **Partial present-state Justification Early-Exit (multi-module
     present-state audits):** Lead with `#### Justification blockers` (`High`
     then `Medium`, always ahead of other findings regardless of severity),
     then present findings on the independent live modules audited in scope
     under `#### Blocking findings` and `#### Optional suggestions` using the
     finding format in [Standard review layout](#standard-review-layout).
5. **Metadata footer:** Format per
   [Compact metadata footer](#compact-metadata-footer) (recording
   `Design: deferred`, `Checklists: deferred`, and `checklists deferred` in
   remote `<summary>` on a whole-change/full-target halt, or
   `n/a (no code delta)` on a pure no-code-delta rerun).

## Standard review layout

Use this layout whenever no Justification Early-Exit is active.

1. **Verdict heading:**
   - **Change reviews (local diff and PR):**
     - **Looks good (0 findings):** `### 🎉 Looks good — no issues found`
     - **Looks good (`Low`/`Nit` only):**
       `### ✨ Looks good overall — N small suggestion(s)` (`N` = count of
       `Low` and `Nit` findings)
     - **Needs changes (any open `High`/`Medium`):**
       `### 🛠️ N thing(s) to fix before merging` (`N` = count of open `High`
       and `Medium` findings, including still-open carried-over blockers)
   - **Local present-state reviews:** Use the same counts, framed as current
     health:
     - **Looks good (0 findings):** `### 🎉 Healthy — no issues found`
     - **Looks good (`Low`/`Nit` only):**
       `### ✨ Healthy overall — N small suggestion(s)`
     - **Needs changes (any open `High`/`Medium`):**
       `### 🛠️ Needs attention — N issue(s) to fix`
2. **Summary:** Write plain, natural prose scaled to the scope's size and
   complexity:
   - **Lead with blockers when blockers exist:** Open directly with what must
     change and why, putting core blocking issues first ahead of secondary
     observations or optional suggestions.
   - **Keep clean and suggestion-only summaries concise and grounded:** State
     briefly what you verified in artifacts and contracts—a short confirmation
     for a small scope, or main themes plus any standout edge case, watchpoint,
     or external verification gap for larger scopes. On clean incremental
     rounds, keep the opening brief and leave resolution details to
     `#### Prior blocking findings`.
   - **Keep signal high:** Ground every remark in observed code, contracts, and
     behavior; skip generic PR-description recaps and unchanged-invariant
     lists.
   - **Keep remote inline reviews self-contained:** Name the core inline issues
     and where they sit in plain words upfront (blockers first) so readers
     grasp what needs attention before opening individual hunks.
   - **Disclose Design Early-Exit when active:** When `Design: early-exit`
     (`implementation` deferred) applies—upfront or via an area-scoped
     elevation in
     [Late Verification in-place synthesis](review-methodology.md#late-verification-in-place-synthesis)—state
     which superseded areas had Implementation deferred and confirm that
     independent non-superseded areas and the three cross-cutting red lines
     were checked.
3. **Prior blocking findings (incremental reviews with prior blockers):** Use
   `#### Prior blocking findings` with one concise line per prior open blocker
   showing its disposition (`✅ **F1 — Resolved:** ...`,
   `🔄 **F1 — Withdrawn / Reclassified:** ...`, or
   `🟠 **F1 — Still open:** ...`) and a reference or link to its earlier
   comment or anchor. Keep carried-over blockers solely here (never repeating
   full write-ups under newly adopted findings below); still-open blockers
   count toward the verdict heading and metadata footer `Findings:` counts.
4. **Newly adopted findings** (omit empty headings, or omit this section when
   no newly adopted findings exist):
   - **Per-finding essentials:** Include severity icon and label (`🔴 High`,
     `🟠 Medium`, `💡 Low`, `🧹 Nit`), concise title (plus `path:line` or
     semantic anchor in local reports or body-only findings; omit redundant
     `Location:` headers on line-anchored inline comments), concrete
     code/contract trigger and impact evidence, and an **actionable fix**
     (using a platform `suggestion` fence only for an exact, verified
     single-hunk edit).
   - **Grouping and ordering:** Group under `#### Blocking findings` (`High`
     then `Medium`) and `#### Optional suggestions` (`Low` then `Nit`), placing
     `Justification: blocking` findings first, followed by `Design` findings,
     then `Implementation` findings within each severity tier.
   - **Placement:** Local reports present each finding once under those
     headings; authorized remote PR publication routes each finding via
     [Remote finding placement](#remote-finding-placement).
5. **Metadata footer:** Format per
   [Compact metadata footer](#compact-metadata-footer).

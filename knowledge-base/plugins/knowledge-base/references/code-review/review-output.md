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
- **Per-finding essentials:**
  - **Standard findings (localized `Justification: blocking`, `Design`, and
    `Implementation`):** Include severity icon and label (`🔴 High`,
    `🟠 Medium`, `💡 Low`, `🧹 Nit`), concise title (plus `path:line` or
    semantic anchor in local reports or body-only findings; omit redundant
    `Location:` headers on line-anchored inline comments), concrete
    code/contract trigger and impact evidence, and an **actionable fix** (using
    a platform `suggestion` fence only for an exact, verified single-hunk
    edit).
  - **Justification Early-Exit blockers:** Include severity icon and label, a
    concise title stating the **rejected premise, missing justification,
    goal–approach mismatch, or negative ROI** (never phrased as a local repair
    to the rejected mechanism, such as _"check X instead of Y"_), explicit
    `path:line` or semantic anchor, concrete evidence plus **why local edits
    cannot resolve it** (including Mechanism-Upgrade Invariance for strategy
    rejections), and **what is needed to proceed**—asking the author or
    decision-owner to justify the change with authoritative context, pivot to a
    fundamentally different viable mechanism, split out any independent
    standalone subset, or drop it (in present-state review: retire, replace at
    the paradigm level, or narrow while protecting live callers). Never emit a
    platform `suggestion` diff fence or inline heuristic tweak on a rejected
    mechanism.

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

Derive the verdict heading directly from the locked finding set and stage
outcomes, framing every review strictly as a recommendation:

**Active Justification Early-Exit** (newly adopted
`Justification: early-exit (design & implementation deferred)` **or** any
carried-over prior Justification Early-Exit blocker that remains `still open`,
including on a no-code-delta rerun—omitting combined fix counts so a premise or
direction hold never reads like a repair checklist):

- **Change reviews (local diff and PR):**
  `### 🛑 Change not justified — justify or reconsider before merging`
- **Local present-state reviews:**
  `### 🛑 Reconsider approach — foundational direction concern`

**Otherwise (no active Justification Early-Exit):**

- **Change reviews (local diff and PR):**
  - **Looks good (0 findings):** `### 🎉 Looks good — no issues found`
  - **Looks good (`Low`/`Nit` only):**
    `### ✨ Looks good overall — N small suggestion(s)` (`N` = count of `Low`
    and `Nit` findings)
  - **Needs changes (any open `High`/`Medium`):**
    `### 🛠️ N thing(s) to fix before merging` (`N` = count of open `High` and
    `Medium` findings, including still-open carried-over blockers)
- **Local present-state reviews:** Use the same counts, framed as current
  health:
  - **Looks good (0 findings):** `### 🎉 Healthy — no issues found`
  - **Looks good (`Low`/`Nit` only):**
    `### ✨ Healthy overall — N small suggestion(s)`
  - **Needs changes (any open `High`/`Medium`):**
    `### 🛠️ Needs attention — N issue(s) to fix`

### 2. Summary

Write plain, natural prose scaled to the scope's size and complexity:

- **Lead with the Justification hold when Justification Early-Exit is active:**
  Open directly with _why_ the change or approach is not justified (unclear or
  unsubstantiated purpose, goal–behavior contradiction, structural unsoundness,
  lack of necessity, or negative ROI—never an implementation symptom). State
  plainly that **`Design` and `Implementation` review were skipped** pending
  justification (or, in partial present-state review, which obsolete/unsound
  subsystem was deferred while independent live modules were audited), and ask
  the author or human decision-owner for the concrete next decision: justify
  the change with authoritative context, pivot to a viable mechanism, split out
  any standalone subset, or drop it (in present-state review: retire, replace
  at the paradigm level, or narrow while protecting live callers). On
  incremental rounds where a prior Justification hold remains `still open`,
  keep the opening brief and grounded in why the hold still stands, leaving
  disposition details to `#### Prior blocking findings`.
- **Lead with blockers on standard blocking reviews:** Open directly with what
  must change and why, putting core blocking issues first ahead of secondary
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
- **Disclose area-scoped Early-Exit when active:** For **Design Early-Exit**
  (`implementation` deferred) or **partial present-state Justification
  Early-Exit** (`design & implementation` deferred on an obsolete/unsound
  subsystem)—or when superseded Design advice and/or non-red-line local
  findings were withheld after late Verification in-place synthesis—state which
  superseded areas and stages were deferred and confirm that independent
  non-superseded areas and the three cross-cutting red lines were checked.

### 3. Prior blocking findings (incremental reviews with prior blockers)

Use `#### Prior blocking findings` with one concise line per prior open blocker
showing its disposition (`✅ **F1 — Resolved:** ...`,
`🔄 **F1 — Withdrawn / Reclassified:** ...`,
`⏸️ **F1 — Deferred (superseded by Justification hold):** ...`, or
`🟠 **F1 — Still open:** ...`) and a reference or link to its earlier comment
or anchor. List any `still open` prior Justification Early-Exit blocker first
and mark it clearly (for example,
`🟠 **F1 — Still open (justification hold):** ...`) so follow-up rounds never
normalize an unresolved premise hold into a routine bug. Keep carried-over
blockers solely here (never repeating full write-ups under `### 4. Findings` or
re-posting duplicate inline comments on untouched lines); still-open blockers
still count toward verdict selection and metadata footer `Findings:` counts
(deferred superseded blockers do not count as active open findings while the
new Justification hold stands).

### 4. Findings

Present only **newly adopted findings** in this section (omit empty finding
headings, or omit this section altogether when no newly adopted findings
exist):

- **When `Justification: early-exit` is active:**
  - Place newly adopted Justification Early-Exit blockers first under
    **`#### Justification blockers`** (`High` then `Medium`)—always ahead of
    any other findings regardless of severity.
  - **Whole-change Justification halt (all change reviews; full-target
    present-state reviews):** Emit **only** `#### Justification blockers`—no
    Design findings, Implementation findings, or `#### Optional suggestions`.
    If `Sensing` or `Justification` directly observed an active severe hazard
    (such as a committed secret/credential, live workflow/trust-boundary
    exposure, or active test tampering explaining green checks), append one
    brief top-level **`#### Safety note`** without running Implementation
    checklists or posting inline code comments.
  - **Partial present-state Justification Early-Exit (multi-module
    present-state audits):** Follow `#### Justification blockers` with
    `#### Blocking findings` (`High` then `Medium`, Design then Implementation)
    and `#### Optional suggestions` (`Low` then `Nit`) for the independent live
    modules audited in scope.
- **When `Justification: early-exit` is not active:** Group newly adopted
  findings under `#### Blocking findings` (`High` then `Medium`) and
  `#### Optional suggestions` (`Low` then `Nit`), placing
  `Justification: blocking` findings first, followed by `Design` findings, then
  `Implementation` findings within each severity tier.
- **Local report:** Present each newly adopted finding once under those
  headings using the matching `Per-finding essentials` contract above.
- **Authorized remote PR publication:** Choose each newly adopted finding's
  destination without duplicating its full write-up:
  - **Consolidated review body (or top-level `Active` PR-level thread on Azure
    DevOps):** **Always** place `Justification: early-exit` blockers (and any
    Sensing-observed `#### Safety note`) here with explicit `path:line` or
    semantic anchors—even when evidenced within a single diff hunk—so a
    Justification hold is never mixed into inline code comments or buried in
    Files Changed. Also place cross-file or multi-hunk `Justification: blocking`
    or `Design` findings, out-of-hunk findings, and inline batch overflow here.
  - **Inline comment (pinned to the reviewed head commit):** findings wholly
    evidenced within one diff hunk when the review is not halted at
    Justification (including single-hunk `Justification: blocking` or `Design`
    findings).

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
- **Design:** the recorded Design outcome token across non-superseded active
  areas (`sound`, `blocking`, or `early-exit (implementation deferred)`), or
  `deferred` when whole-change (or full-target present-state) Justification
  Early-Exit halted the review before Design (upfront or via late Verification
  synthesis).
- **Checklists:** comma-separated backticked sorted list of applied built-in
  and additive custom checklist IDs (using its declared ID when specified, else
  a concise kebab-case slug from its title, falling back to its filename),
  `` `none (general review)` `` (direct inspection when no checklist matches),
  or `deferred` when whole-change (or full-target present-state) Justification
  Early-Exit skipped Implementation.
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
  `Justification: <justification_token> · Design: deferred · checklists deferred`
  (when Implementation is deferred), or `no code delta` when **Inspected** is
  `no code delta`.

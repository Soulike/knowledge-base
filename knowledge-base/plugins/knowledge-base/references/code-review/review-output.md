# Code review output

## Scope

This reference defines the shared voice, language selection, deduplication,
structure, and metadata footer for local diff-review reports and locally or
remotely delivered pull-request reviews. Calling workflows own publication
authorization, platform API mechanics, and completion verification.

## When to update

Update this reference when real reviews expose unclear severity presentation,
finding duplication, language mismatches between local prompts and remote PR
publications, or missing coverage metadata.

## Voice, evidence, and deduplication

- Write in one warm, candid teammate voice throughout the review. Omit
  per-comment checklist attribution tags (such as `[security]` or `[testing]`)
  and stiff boilerplate disclaimers from main prose.
- Keep all findings directly visible—never hide findings inside collapsible
  blocks (`<details>`).
- Report each newly adopted finding **once**: either as an anchored inline
  comment or in the consolidated review body, never in both.
- In incremental reviews, do not re-post untouched carried-over blockers as
  duplicate inline comments; account for their status in the prior-blockers
  section instead.
- Omit rejected false positives from user-facing findings.
- Include for every reported finding:
  - Severity icon and label: `🔴 High`, `🟠 Medium`, `💡 Low`, or `🧹 Nit`;
  - Concise title and exact location (`path:line` or semantic anchor);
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

Frame every review strictly as a recommendation, never as formal human
approval or merge authorization:

- **Looks good (0 findings):** `Looks good — no issues found`
- **Looks good (`Low`/`Nit` only):** `Looks good overall — N small suggestion(s)`
- **Needs changes (any open `High`/`Medium`):**
  `Needs changes — N blocking issue(s) to address`

### 2. Summary and scope

Write 1–3 direct sentences covering what works well, the review mode (`Full`
or `Incremental`, stating the compared range/SHAs or same-head rerun), and
both change-rationale and implementation assessments. When recommending
**Needs changes**, call out blocking issues prominently and separately from
optional suggestions.

### 3. Prior blocking findings (incremental reviews with prior blockers)

Include a concise `Prior blocking findings` section accounting for every prior
open blocker (`resolved`, `reclassified`/`withdrawn`, or `still open`) with a
reference to its earlier comment or anchor.

### 4. Findings

- **Local report:** Group findings under `Blocking findings` (`High` then
  `Medium`) and `Optional suggestions` (`Low` then `Nit`), each with
  location/anchor, evidence, and concrete fix.
- **Authorized remote PR publication:** Post newly adopted diff-anchorable
  findings as inline comments pinned to the reviewed head commit; place
  unanchored findings (such as change-rationale, cross-file architectural, or
  out-of-hunk findings) and any platform-limit overflow under
  `Blocking findings` and/or `Optional suggestions` in the consolidated review
  body.

### 5. Compact metadata footer

End with a horizontal rule (`---`) and one concise metadata line containing:

- **Mode and scope:** `Full` or `Incremental (<prev>..<head>` /
  `same-head rerun)`, plus the reviewed commit SHA or diff range;
- **Findings:** severity counts (e.g., `1 high, 1 medium, 2 low`) or `none`;
- **Checklists:** sorted list of applied built-in checklist IDs (plus any
  additive custom checklist names), or `none (trivial change)`,
  `none (incremental fast path)`, or `none (general review)`; and
- **Approval reminder (remote PR publication):** brief closing phrase noting
  that human approval still applies.

---
name: workflow-review-files
description: Use when leading read-only reviews or audits of existing files, modules, configurations, documentation, or Agent guidance in their current state, acting as primary reviewer including for domain-specific audits.
---

# Review files in their current state

Review complete artifacts in an explicitly named scope. Deliver an
evidence-backed assessment of their current health.

## Workflow

1. **Load the methodology and establish safety boundaries:**
   - Resolve packaged links relative to this `SKILL.md`. Read
     [Code review methodology](../../references/code-review/review-methodology.md)
     in full and apply its safety, reliability, and guidance-selection rules
     starting now. Treat a trusted automated caller's review dimension,
     evidence permissions, and output contract as task inputs.
2. **Resolve and verify the present-state subject:**
   - Identify the exact named file paths, directories, modules, whole
     repository, or caller-provided target manifest against the active
     workspace (Git or non-Git) or an explicitly pinned revision. Resolve
     module names through repository structure and manifests. Honor a caller
     manifest's declared target identity and path base; stop if either is
     unclear. For a pinned Git revision, inspect its tree and contents
     read-only without switching branches or substituting working-tree files.
   - Enumerate authored files in the authorized scope. Skip incidental
     generated outputs, lockfiles, and vendored trees encountered through
     broader targets; include them only when explicitly named as targets.
   - For a live Git worktree, check staged, unstaged, and untracked edits
     within the exact named scope using read-only status inspection (disable
     optional index writes). An explicit request for the complete current state
     settles the mode even when the scope is dirty; unrelated edits, non-Git
     workspaces, and pinned snapshots create no diff ambiguity. When uncommitted
     edits inside the named scope make full-state auditing and local-diff review
     both plausible, ask once which the user wants before inspecting for
     defects—handing off to
     [`workflow-review-code-diff`](../workflow-review-code-diff/SKILL.md) with
     the agreed scope if they choose the diff.
   - Stop and report any missing, unreadable, empty, or ambiguous target or
     review mode; ask for clarification when interactive, and fail closed
     without findings or a verdict when non-interactive.
3. **Execute the review and lock the verdict:**
   - Run the review pipeline in
     [Code review methodology](../../references/code-review/review-methodology.md#review-pipeline)
     in **Present-state review** mode, loading each stage reference as that
     stage begins.
   - On a read-only audit, this Workflow acts as the primary reviewer;
     co-selected maintenance and specialist Workflows supply domain criteria
     under
     [the shared co-selection rule](../../references/code-review/review-methodology.md#evaluate-applicable-handbooks-workflows-and-skills).
     The owning maintenance Workflow instead drives authorized editing or
     refactoring.
4. **Deliver the locked result:**
   - Only after the review locks findings, severities, and the recommended
     verdict, read
     [Code review output](../../references/code-review/review-output.md) and
     deliver the local present-state health report or serialize under the
     automated caller's output contract.

## Completion criteria

Complete only when all applicable conditions hold:

- The resolved present-state subject and scope were verified (or a missing,
  unreadable, empty, or ambiguous target stopped cleanly with an explicit
  question interactively or fail-closed report non-interactively).
- Workspace files, branches, and working-tree state stayed untouched, no
  unauthorized candidate code executed, and nothing was published on the user's
  behalf.
- The review satisfied every applicable rule in
  [Code review methodology](../../references/code-review/review-methodology.md),
  [Code review verification](../../references/code-review/review-verification.md),
  and [Code review output](../../references/code-review/review-output.md)—including
  grounded symmetric verification, disclosure of any Early-Exit deferred scope,
  the pre-output verdict lock, and the local metadata footer or caller output
  contract—or stopped cleanly on a reliability limit.

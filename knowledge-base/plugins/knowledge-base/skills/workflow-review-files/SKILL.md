---
name: workflow-review-files
description: Use as the primary reviewer for read-only reviews and audits of existing files, modules, configurations, documentation, or Agent guidance in their current state, including domain-specific audits.
---

# Review files in their current state

Review complete artifacts in an explicitly named scope. Deliver an
evidence-backed assessment of their current health.

## Workflow

1. **Load the review guidance.** Resolve packaged links relative to this file.
   Read [Present-state review](references/present-state-review.md)
   and [Code review methodology](../../references/code-review/review-methodology/review-methodology.md)
   in full. Apply the shared safety and reliability limits from the start:
   inspect read-only, without executing reviewed builds, tests, or scripts by
   default. Treat a trusted automated caller's review dimension, evidence
   permissions, and output contract as task inputs.
2. **Resolve the scope.** Resolve the named files, directories, modules,
   repository, or caller-provided target manifest against the current workspace
   (Git or non-Git) or explicitly pinned revision. Follow
   [target resolution](references/present-state-review.md#resolve-the-present-state-subject)
   to identify the exact readable subject and exclude incidental generated,
   lockfile, and vendored files. If uncommitted edits in the named scope make
   full-state and local-diff review both plausible, ask once which the user
   wants before reviewing. If they choose the diff, hand off to
   [Review a code diff](../workflow-review-code-diff/SKILL.md) with the agreed
   scope. Stop and identify any missing, unreadable, empty, or ambiguous
   target; ask for clarification when interactive, and fail closed without a
   verdict when non-interactive.
3. **Review and lock findings.** Run Passes 1 and 2 via
   [Present-state review](references/present-state-review.md)
   and Pass 3a/3b via
   [Code review methodology](../../references/code-review/review-methodology/review-methodology.md#bias-resistant-three-pass-review).
   Re-evaluate matching guidance at the shared review stages. On a read-only
   audit, this Workflow is the primary reviewer; co-selected maintenance and
   specialist Workflows supply domain criteria under
   [the shared co-selection rule](../../references/code-review/review-methodology/review-methodology.md#evaluate-applicable-handbooks-workflows-and-skills).
   The owning maintenance Workflow instead drives authorized editing or
   refactoring.
4. **Deliver the locked result.** Follow
   [Code review output](../../references/code-review/review-output.md):
   deliver the local present-state health report, or use the automated
   caller's output contract. Preserve the locked findings and severities.

## Completion criteria

Complete after verifying the resolved subject and scope, reviewing them
through Pass 3b (disclosing any deferred micro scope), and delivering the
locked result without mutating the subject or publishing on the user's
behalf. Otherwise stop at the unresolved target or reliability boundary and
report what prevented a verdict.

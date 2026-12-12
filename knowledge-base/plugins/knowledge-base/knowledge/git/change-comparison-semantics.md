# Selecting Git change comparison endpoints

## Scope

This document defines how to translate a task that depends on a Git change set
into the revisions or derived trees that must be compared, satisfy the Git
history preconditions required to resolve those endpoints, and preserve the
comparison—separating pre-change artifact baselines from current governing
policies—through file selection, analysis, review, and downstream decisions.
It focuses on pull-request and branch comparisons whose plausible endpoint
choices can produce different results.

## When to update

Update this document when Git comparison semantics, repository-hosting change
models, or a real diff-dependent failure exposes a missing distinction among
task intent, revision identity, comparison endpoints, history preconditions,
baseline roles, or validation evidence.

## Define the question before selecting revisions

A request involving a pull request or branch does not by itself establish one
universal diff. Before running `git diff` or writing change-detection logic,
state the question that the comparison must answer, the subject revision, and
the two trees or commits whose relationship supplies that answer. Ask for
clarification only when plausible interpretations would change the selected
changes or a consequential downstream decision.

Common questions require different comparisons:

| Question                                                           | Comparison that answers it                                                                                                    |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| What did this branch contribute after it diverged from its target? | The merge base of target and head against the head tree (`merge-base(target, head)..head` / `git diff target...head`).        |
| How do these two exact revisions differ?                           | The first revision's tree directly against the second revision's tree (`git diff A B` / `git diff A..B`).                     |
| What would integrating this change do to the current target?       | The current target tree against the actual or faithfully simulated integration result.                                        |
| What change set should a review evaluate?                          | The exact comparison promised by that review's task contract, using immutable identities for both endpoints or derived trees. |

Treat branch names, default branches, and ambient checkout state as ways to
discover revisions rather than as comparison semantics. Once selected, carry
immutable commit identities so a moving branch cannot silently change the
subject or starting point.

## Keep revision identities distinct

Use precise names for the identities participating in the task:

- the **target tip** is the current commit of the branch that would receive the
  change;
- the **head** is the source revision being proposed or analyzed;
- the **merge base** is a best common ancestor used for a three-way comparison;
  and
- an **integration result** is the tree produced by an actual or simulated
  merge, rebase, squash, or other integration policy.

These identities can coincide in a linear history and diverge later. A field or
variable called `base` may mean a target ref, its current tip, a merge base, or
another product-specific starting point. Establish its contract instead of
inferring its identity from the name. Hosted pull-request pages, compare pages,
event payloads, and synthetic merge refs may also expose different identities;
consult the platform's current contract when reproducing one of those views or
events.

Git's diff syntax reflects two common comparisons. `git diff A B` and
`git diff A..B` compare the trees at `A` and `B` directly, while
`git diff A...B` compares `merge-base(A, B)` with `B`. In `git diff`, the dot
forms select endpoints rather than the commit ranges used by revision-walking
commands ([Git diff documentation](https://git-scm.com/docs/git-diff)).

Pull-request event payloads and APIs commonly supply the **target tip**
(`base` SHA) alongside `head` SHA rather than a merge base. Passing those two
SHAs directly to two-dot `git diff <base> <head>` or `git diff <base>..<head>`
reverses every commit landed on the target branch after the pull request
forked—surfacing post-fork target additions as phantom deletions, reversing
target edits, and breaking inline comment anchors on three-dot hosted diffs—all
while passing linear-history tests where target tip and merge base are equal.
When the task answers "what did this pull request contribute?" or reproduces a
three-dot hosted pull-request diff, resolve and compare
`merge-base(target_tip, head)..head` instead.

Platform and graph boundaries still apply. Hosting platforms whose pull-request
view compares a synthetic merge commit or uses a three-side comparison follow
their own documented diff contract rather than plain single-merge-base
three-dot diffs. Likewise, a merge base is a best common ancestor and
criss-cross merge histories can have more than one
([Git merge-base documentation](https://git-scm.com/docs/git-merge-base)):
`git diff A...B` emits a warning and picks one ancestor, so workflows needing
deterministic handling of multiple merge bases must inspect
`git merge-base --all` or follow the hosting platform's contract explicitly.

## Require reachable common-ancestor history for merge-base comparisons

Resolving `merge-base(target_tip, head)` or running `git diff A...B` locally
requires Git history deep enough to reach a common ancestor of both endpoints.
Shallow checkouts (such as `--depth=1` or default single-commit CI fetches) and
unrelated or orphan histories lack a reachable common ancestor:
`git merge-base` exits `1` with empty output, and `git diff A...B` fails with
exit `128` (`no merge base`).

Workflows computing three-dot pull-request diffs locally must fetch enough
history for both endpoints and **fail closed** when no merge base can be
resolved. Never silently fall back to two-dot `target_tip..head` (which
reintroduces phantom target-branch reversions), and never substitute an
unchecked empty `$(git merge-base ...)` command output into `git diff` (which
changes the operands Git compares).

## Apply one comparison contract to each decision

Keep every input to a diff-dependent decision aligned with the question that
input answers, and separate two baseline roles that diverge when a target
branch advances after fork:

- **Pre-change artifact baseline** (pre-change source files, manifests,
  version fields, lockfiles, or snapshots compared against `head` to determine
  _what changed_): must match the comparison's starting point (`merge-base` for
  a three-dot contribution diff; `A` for a direct `A..B` diff) so before-and-after
  values belong to the same diff. Reading pre-change artifact metadata from the
  target tip instead of the merge base mixes unrelated target-branch changes
  into a merge-base change set.
- **Current trusted governance or acceptance policy** (repository instructions,
  review rules, security policies, or check configurations answering _which
  rules a pull request must satisfy to land on the target branch now_—especially
  in privileged workflows evaluating untrusted pull requests): answers a
  separate question from "what changed", and legitimately comes from an
  immutable **target tip** (such as an event payload's pinned `base` SHA)
  rather than an outdated fork-point `merge-base`, so stale branches cannot
  silently bypass newly landed rules. Pinning the target tip to an immutable
  SHA prevents moving-branch drift without requiring a two-dot code diff.

When a pull request modifies a policy or instruction file itself, diff that
file from `merge-base..head` to determine what the pull request changed while
still loading the trusted governing policy that evaluates the pull request from
the immutable target tip (never from untrusted `head`). In comparisons without
a separate target branch—such as uncommitted local edits against `HEAD` or a
historical `A..B` range—follow the task contract for the governing revision.

More generally, one workflow may legitimately answer several questions with
different comparisons. Name each comparison, keep its inputs and conclusions
separate, and transfer a fact between them only when its revision identity
remains valid. For example, deciding what a pull request contributed and
deciding whether a release identifier conflicts with current external state are
separate decisions even when one workflow performs both.

For an automated review, bind the prompt, checkout or object reads, changed-file
selection, annotations, and final verdict to the review's selected comparison.
A successful review run proves that the process completed; it does not prove
that the process reviewed the intended change set. A hosting platform may
expose its pull-request file view and workflow checkout through different
derived revisions. Inspect both contracts rather than assuming that ambient
revision names identify the review subject; GitHub, for example, documents
[pull-request comparisons](https://docs.github.com/en/pull-requests/reference/branches#three-dot-and-two-dot-git-diff-comparisons)
and
[Actions pull-request event identities](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#pull_request)
separately.

## Validate with histories that distinguish the choices

A linear history often makes the target tip and merge base identical, allowing
an incorrect two-dot comparison or mixed baseline to pass ordinary tests. Use a
small divergent history where the target advances independently after the
source branch diverges, then assert the exact revision identities, selected
files or hunks, baseline values, and downstream result required by the task.

Choose the expected behavior from the question rather than from the
implementation. A contribution-scoped result should remain stable when only
the target advances; a current-tree comparison should change. For workflows
that compute a merge base locally, also test a shallow or unrelated history
where no common ancestor is reachable and verify that the check fails closed
instead of silently degrading to a two-dot diff. For review automation, verify
the compared identities and representative change set as well as publication or
verdict success.

# Selecting Git change comparison endpoints

## Scope

This document defines how to map a Git change-set task to the exact revisions or
derived trees to compare, satisfy history preconditions for endpoint resolution,
and hold one comparison contract across file selection, baseline reads, review,
and validation—focusing on pull-request and branch comparisons where plausible
endpoints diverge.

## When to update

Update this document when Git comparison semantics, hosting change models, or a
diff-dependent failure exposes a missing distinction among task intent, revision
identity, comparison endpoints, history preconditions, or validation evidence.

## Define the question before selecting revisions

Pin the task question and immutable commit or tree endpoints before running
`git diff` or change-detection logic; clarify only when plausible
interpretations change the selected diff or a consequential decision.

| Question                                   | Comparison                                                                          |
| ------------------------------------------ | ----------------------------------------------------------------------------------- |
| Branch contribution since divergence?      | `merge-base(target, head)..head` (`git diff target...head`)                         |
| Exact diff between two revisions?          | Direct tree diff (`git diff A B` / `git diff A..B`)                                 |
| Effect of integrating onto current target? | Current target tree vs. actual or simulated integration result                      |
| Review change set?                         | Exact comparison defined by that review's task contract (immutable endpoints/trees) |

Treat branch names, default branches, and ambient checkout state strictly as
discovery mechanisms; carry resolved immutable commit SHAs so a moving branch
cannot shift either endpoint.

## Keep revision identities distinct

- **target tip:** current commit on the receiving branch
- **head:** proposed or analyzed source revision
- **merge base:** best common ancestor for a three-way comparison
- **integration result:** tree produced by an actual or simulated merge, rebase,
  squash, or other integration policy

A field named `base` may denote a target ref, its tip, a merge base, or a
platform-specific starting point; verify its contract explicitly.

**Two-dot vs. three-dot semantics ([`git-diff`](https://git-scm.com/docs/git-diff)):**
In `git diff`, dot notation selects endpoints (not revision-walking commit
ranges): `A B` and `A..B` compare trees `A` and `B` directly, while `A...B`
compares `merge-base(A, B)` to `B`.

**PR payload trap:** PR APIs and event payloads typically expose **target tip**
(`base` SHA) and `head` SHA, not the merge base. Passing them to two-dot
`git diff <base> <head>` or `git diff <base>..<head>` reverses post-fork target
commits—producing phantom deletions, reversed target edits, and broken inline
comment anchors on three-dot hosted diffs—while passing linear-history tests
where target tip equals merge base. For branch contribution or three-dot hosted
PR diffs, resolve `merge-base(target_tip, head)..head`.

**Platform and graph boundaries:** Platforms comparing a synthetic merge commit
or three-side PR diff follow their own documented contract, not single-merge-base
three-dot diffs; hosted PR pages, compare views, payloads, and workflow
checkouts can also expose distinct derived revisions. Criss-cross merges can
have multiple merge bases ([`git-merge-base`](https://git-scm.com/docs/git-merge-base)):
`git diff A...B` warns and picks one, so deterministic handling requires
`git merge-base --all` or the platform's contract.

## Require reachable common-ancestor history for merge-base comparisons

Local `merge-base(target_tip, head)` or `git diff A...B` requires history deep
enough to reach a common ancestor. Shallow checkouts (`--depth=1`, default
single-commit CI fetches) and unrelated or orphan histories lack one:
`git merge-base` exits `1` with empty output, and `git diff A...B` exits `128`
(`no merge base`).

**Hard gate:** Fetch sufficient history for both endpoints and **fail closed**
when no merge base resolves. Never silently degrade to two-dot
`target_tip..head` (reintroducing phantom target reversions), and never pass an
unchecked empty `$(git merge-base ...)` to `git diff` (silently altering Git's
operands).

## Apply one comparison contract to each decision

- **Uniform baselines:** Changed-file selection (`merge-base..head`) and any
  baseline manifest, policy, or version read to judge those files must share one
  comparison; mixing merge-base files with moving target-tip metadata produces
  an undefined hybrid.
- **Multi-question workflows:** Keep distinct comparisons separate (for example,
  PR contribution vs. whether a release identifier conflicts with current
  external state), transferring facts across them only while revision identity
  remains valid.
- **Automated reviews:** Bind prompt context, checkout/object reads, changed
  files, annotations, and verdict to the declared comparison—run completion
  alone does not verify that the intended diff was reviewed. Inspect both hosted
  PR view and workflow checkout contracts (for example, GitHub documents
  [pull-request comparisons](https://docs.github.com/en/pull-requests/reference/branches#three-dot-and-two-dot-git-diff-comparisons)
  and
  [Actions `pull_request` event identities](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#pull_request)
  separately).

## Validate with histories that distinguish the choices

Linear histories equate target tip with merge base, masking two-dot and
mixed-baseline bugs. Validate against a divergent history where the target
advances independently after fork, asserting exact identities, selected
files/hunks, baseline values, and downstream results (contribution-scoped
results remain stable as only target advances; current-tree comparisons change).
For local merge-base logic, also exercise a shallow or unrelated history to
verify fail-closed failure; for review automation, assert compared identities
and representative changes alongside run completion.

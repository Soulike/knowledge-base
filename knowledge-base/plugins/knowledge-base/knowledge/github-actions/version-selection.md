# GitHub Actions version selection

## Scope

This document defines how to verify and select versions for third-party
actions, runtimes, and tools in GitHub Actions workflows, covering upstream
freshness, repository compatibility, version-reference policy, and
unverifiable-state behavior (excluding non-workflow dependency management and
step-specific configuration).

## When to update

Update when GitHub Actions, upstream release channels, or repository pinning
practices change how current versions are discovered or evaluated, or when a
workflow change exposes an unhandled verification, compatibility, or failure
case.

## Verify current upstream state

Verify current upstream state before writing, retaining, or recommending a
version in any workflow. Model memory, cached examples, search snippets, and
references copied from unrelated repositories suggest candidates only, not
current upstream state.

Open an authoritative source during the task: the publisher's official
repository, releases, tags, and documentation for actions; official release and
support information plus installing-action documentation for runtimes and
tools. Confirm the current stable or supported release line, verify the exact
proposed reference exists, and distinguish retrieved facts from inference.

## Select in repository context

Treat the latest verified release as an input, not an unconditional target.
Follow active-repository compatibility constraints, supported runner
environments, runtime declarations, reference-form policy, and intentional
pins; check breaking changes before crossing a major or support boundary.
Default to the latest verified compatible version absent a repository
constraint, explaining any deliberate choice not to use the latest release. An
existing workflow version proves repository state, not upstream freshness or
support.

Select third-party action reference form separately from the upstream release,
following explicit repository policy or an established intentional convention
for reference mutability and updates (one incidental literal does not establish
a convention). Absent local policy or convention, consult
[GitHub's current security guidance for third-party actions](https://docs.github.com/en/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions#using-third-party-actions)
and use its safest recommended reference form. Verify that the exact reference
belongs to the action's official repository and resolves to the selected
release—or, when no usable release exists, establish and explain the supported
official revision first. Keep a readable release identifier beside an opaque
reference when helpful for review and updates, and choose a mutable reference
only when an explicit update requirement justifies its movement. Lack of local
policy is not a blocker; inability to verify current guidance or the exact
reference is.

## Handle verification failure

Never invent a version when current upstream information cannot be verified.
For a workflow edit that does not require a version change, preserve the
existing reference and report that its freshness remains unverified. When
adding or changing a version is required, report the verification blocker
without committing a guessed value.

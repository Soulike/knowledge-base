# Engineering accomplishment reports

## Scope

This document defines how to communicate engineering accomplishments to
decision-makers through concise, attributable claims about enabled or sustained
work and verifiable change, covering reader relevance, beneficiary context,
evidence strength, and shared ownership without requiring a fixed format.

## When to update

Update this document when representative report reviews or stronger evidence
change how engineering contributions, catalog listings, capability
availability, observed use, outcomes, or shared ownership should be
distinguished for decision-makers.

## Start with the beneficiary's work or risk

Anchor each accomplishment in the judgment the decision-maker must make and the
beneficiary's work, goal, or risk. Describe an initial obstacle only when
known; preventive work may sustain a capability or mitigate a credible risk
without a prior incident or measured outcome.

Connect that context to the contributor's own intervention and observed change.
Group infrastructure, reliability, testing, and documentation work by the
capability enabled or sustained. Include implementation details only when they
explain the contribution or support a claim. When use or benefit is
unobserved, state the implemented or available capability at its verified scope
without inventing an outcome.

## Match each claim to its evidence

| Claim                                      | Supporting evidence                                                                                      | Boundary                                                                            |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| A change entered the codebase              | Merged change records and diffs                                                                          | Verify the contributor's part; a merge does not establish release, use, or benefit. |
| A capability is listed in a catalog        | Current visible catalog entry                                                                            | Listing does not establish access or successful execution.                          |
| A capability is accessible to stated users | Release or deployment records, or access checks, for those users in the reported version and environment | Access within that scope does not establish use or benefit.                         |
| A capability was used                      | Run records or attributable feedback for concrete uses                                                   | Observed cases do not establish broad adoption or improved outcomes.                |
| A measured outcome improved                | Comparable baseline and follow-up measurements for the stated population, period, and measure            | A measured difference alone does not attribute the change to one contribution.      |

Specify each metric's unit, population or scope, time window, and comparison
basis. Check confounding changes before making a causal claim; otherwise report
the observed change without assigning cause. Activity counts and rankings
reflect only their counting rule, not beneficiary value, and an absence of bug
reports does not prove a defect was resolved.

## Attribute shared work

Separate infrastructure a contributor built from content or features
collaborators built with it, bounding joint work and dependencies to what
records establish. Enabling other work is a substantive contribution without
transferring authorship or proving use.

For example, when one engineer builds a shared integration registry and
colleagues author its integrations, registry entries support claiming the
engineer built the registry listing those integrations; claiming authorship of
every integration, team adoption, or faster delivery requires separate evidence
for each assertion.

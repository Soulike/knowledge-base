# Failure signals and handling in code

## Scope

This document defines invariants, hard gates, and failure traps for
representing, classifying, propagating, translating, and handling failures,
absence, and resource lifetimes without obscuring normal work or dropping
caller-required distinctions.

## When to update

Update this document when failure-handling, API, or resource-lifetime evidence
changes how signal choice, structured classification, propagation, translation,
absence semantics, or cleanup preserve caller contracts.

## Preserve meaning before choosing a signal

Preserve caller-relevant distinctions—promised outcomes, partial effects,
uncertainties, and safe next actions—before choosing exceptions, explicit
result values, or another mechanism. Collapsing distinct states (e.g., absent
optional config, unreadable store, invalid stored value) into one default
silently invents policy.

Match signals to the language, API, and caller use: exceptions separate normal
flow and propagate across non-recovering callers, while typed results surface
expected alternatives in control flow—neither prevents misuse (ignored results,
swallowed exceptions). Reject ambiguous sentinels whose normal and failure
meanings collide. Treat signature-declared failures as real interface
commitments without checked/unchecked dogma, and keep vendor-specific details
out of unrelated caller contracts when callers need only a stable local
distinction.

## Classify failures through structured signals, not message strings

**Invariant:** classify, branch on, translate, recover from, or attribute
failures—including retry/recovery, HTTP/RPC status mapping, user-facing
translation, and telemetry attribution—exclusively through structured signals:
typed errors, discriminated result variants, stable error codes/enums, sentinel
values, `cause`/wrapping chains (`errors.Is`/`errors.As`, `Error.cause`,
exception chaining), or structured metadata.

**Trap:** never match, split, or regex human-readable prose (`err.message`,
`err.Error()`, exception text, formatted logs); wording edits, wrapping,
dependency upgrades, and localization break matches silently outside static
checks, and raw prose breaks low-cardinality observability aggregation. When an
outer boundary needs a distinction a callee omits, propagate structured failure
identity upward from the owning producer (updating internal interfaces or
wrapping with preserved causes)—never parse prose locally.

### Escalate genuinely unstructured external boundaries before falling back

- **Verification precondition:** Before treating an uncontrollable external
  library, CLI `stderr`, or legacy service as unstructured, verify docs,
  source, types, exit/protocol status codes, `cause` chains, and structured
  output modes for an existing machine-readable signal.
- **Hard gate:** Never add a prose-matching fallback unilaterally; require
  explicit user authorization after presenting the verified gap, fragility
  risk, and alternatives (upstream fix, alternate API/library, or coarser
  failure category).
- **Containment invariant (when authorized):** Quarantine prose matching inside
  the single narrowest external adapter seam, translate immediately into a
  structured local signal so downstream callers never inspect prose, document
  the rationale and relied-upon upstream phrasing, and pin that phrasing with
  boundary tests.

## Handle a failure where a meaningful response is owned

Keep the normal task recognizable and extract substantial translation,
recovery, or reporting helpers when clearer; wrapping every statement in one
large `try` is not itself better design. Catch or inspect a failure only where
code owns a response (policy recovery, caller-contract translation, owned
resource release, or honest terminal reporting); otherwise propagate it.
Logging alone never fulfills a failure contract, and broad process or API
catch-alls must still report failure without resuming as if work succeeded.

Group underlying failures sharing one safe caller response (preserving causes
and details) and separate signals whose safe responses differ (e.g.,
correctable invalid input vs. dependency outage).
[Boundary ownership](../software-design/defensive-scope-and-boundary-ownership.md#keep-translation-and-policy-with-their-owners)
places external translation at its seam and domain policy at its owning module—
a cleaner error type never authorizes an adapter to invent retries or business
defaults.

Preserve original causes when translating and attach operation/identifier
context where a stack trace omits intended work.
[Diagnostic evidence](../software-design/failure-diagnostic-evidence.md)
governs which facts investigators need, when transient facts must be captured,
and which retained channel holds them; error objects need not duplicate facts
already available in a usable retained record.

## Make absence and defaults explicit

Use absence only when admitted by the contract, keeping optional absence
distinct from failure to obtain a required value. Validate required inputs at
the boundary owning their interpretation; disableable assertions never replace
runtime validation of admitted external data.

An empty collection represents a completed query with zero matches, never a
failed query unless the contract explicitly collapses them; special-case or
null-object defaults express agreed normal behavior, never concealed failures.
Judge by contract (no blanket `null` ban or mandatory wrapper class) and expose
admitted absence via idiomatic optional types or documented conventions at its
owner.

## Preserve resource lifetime on failure paths

Bind cleanup to resource ownership across normal return, early exit, and
failure paths using language resource scopes or context managers whose
guarantees match the contract. Never close a caller-owned handle merely because
a callee used it.

- **Non-transaction trap:** Exception boundaries and `finally` blocks do not
  roll back written state or compensate side effects; rollback requires an
  explicit mechanism and effect contract, and failure reports must preserve
  partial or unconfirmed effects.
- **Secondary cleanup-failure trap:** Cleanup itself can fail; preserve both
  primary and cleanup failures without letting a cleanup `return` or
  replacement exception silently erase the primary error. When work succeeded
  but required cleanup failed, report per resource and operation contracts and
  verify the language construct's multi-exception propagation semantics.

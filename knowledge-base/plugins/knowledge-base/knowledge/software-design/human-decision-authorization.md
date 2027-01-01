# Human decision authorization

## Scope

This document defines how human approval, consent, or confirmation binds later
software effects to the reviewed target, action scope, and proposal content,
and prevents that authority from transferring to replacement content across
transport or execution.

## When to update

Update this document when a real approval, consent, confirmation, supersession,
or execution failure changes the durable relationship among reviewed content,
decision identity, authority lifetime, and enforcement at the effect owner.

## Define what the decision authorizes

Bind each decision to the canonical target, permitted action scope, and
reviewed proposal state using an owner-controlled immutable identity, content
binding, or monotonic generation. A stable request or target identifier names a
logical decision slot, not the reviewed content—later generations can reuse the
same target and action IDs while changing parameters, consequences, or
preconditions.

- **Advancement and non-reuse:** Advance the generation whenever a change
  invalidates what the person reviewed (unrelated cache eviction, refresh, or
  presentation changes do not). Never reuse an identity for different content,
  including after delete-and-recreate.
- **Explicit scope and separate auth checks:** Preserve declared scope and
  lifetime for standing or ranged grants without widening single-proposal
  approvals. Authentication, user authorization, and current execution policy
  remain separate requirements—a matching generation proves none of them.

## Carry the binding to the decision owner

Every supported command relying on the decision (preflight, execution,
consumption, dismissal, or pending-decision updates) must carry the proposal
identity to the boundary that owns the protected decision state or effect and
verify canonical target, action scope, identity/generation, and authority
lifetime there.

**Traps:** Schema validation proves only that a generation field is present and
well formed—it fails silently if handlers discard that value and load whichever
proposal is currently stored under the stable request ID. Caller-side checks
and disabled UI controls never replace owner-side comparison.

**Hard gate — Fail-safe rejection:** Reject missing, stale, mismatched, or
expired/revoked decisions _before_ consuming the current decision, invoking
protected callbacks, writing protected state, or starting effects, leaving any
replacement decision intact (diagnostic logging may record rejection without
consuming authority). Return a recoverable outcome so callers can fetch the
current proposal for a fresh decision.

## Keep the checked proposal bound through execution

Make the freshness check and protected state transition one enforceable
boundary (an atomic conditional transition or transaction, or executing the
exact checked immutable payload while enforcing mutable preconditions). A check
followed by an async gap and a lookup of "current" content allows substitution
after approval, and an immutable payload alone does not override revoked or
superseded authority.

Treat preflight success as point-in-time evidence only: recheck or carry an
enforceable precondition into execution, and define consumption, expiry, and
idempotent retry recognition without authorizing replacement content.

**Stale commands vs. stale completions:** Rejecting new stale commands stops
obsolete requests arriving after supersession, not already-admitted work still
in flight. When admitted work can outlive an authority change, apply
[Overlapping mutation admission](overlapping-mutation-admission.md) to fence
late effects at the mutation boundary.

## Verify authorization binding

Verify with a supersession fixture: create proposal A, replace it with B under
the _same_ stable request and logical action IDs with changed approval-relevant
content (distinct request IDs miss the substitution fault), submit a
schema-valid stale command for A through the supported path, and assert
rejection at the decision owner before protected callbacks, persistence,
effects, or consumption while B stays pending and unchanged—then confirm a
valid command for B succeeds.

Exercise each independently implemented admission or execution path that could
omit the freshness check (plus a representative composed check when transport
can drop or substitute the identity), asserting semantic rejection at the owner
rather than mere schema parsing or dismissal. Keep stale-command rejection tests
separate from tests holding in-flight work to prove stale-completion fencing.

# User-facing failure communication

## Scope

This document defines how software turns an observed failure state into
accurate, decision-relevant communication across UIs, CLIs, APIs, notifications,
and agent output—covering effect certainty, delivery-path preservation,
primary-versus-diagnostic separation, safe recovery and retry promises, and
final presentation validation, while leaving product tone and visual design to
the consuming product.

## When to update

Update when evidence changes the durable relationship among observed failure
facts, result certainty, effect safety, user capability, delivery-path
preservation, diagnostic disclosure, supported recovery, and final presentation.

## Start from the user's decision

Treat a user-facing failure as an interface result shaped by the user's next
decision rather than the shape of an exception or backend payload. Supply the
smallest complete set of facts needed to identify: the failed action or result,
the affected object or request, which effects definitely occurred, definitely
did not occur, or remain uncertain, and what action, limitation, or escalation
applies next.

## Trace the delivered failure

Trace failures from producer to every user-facing consumer across protocol
conversion, serialization, typed-result mapping, fallback selection, and
presentation. User-visible behavior can degrade without touching message
strings: generic fallbacks can overwrite specific errors, mappings can drop
retry conditions, serialization can strip correlation identifiers, and internal
messages can leak to a broader audience.

## Separate the primary message from supporting details

Put everything needed for an immediate safe decision in the primary message
(including effect uncertainty for ambiguous mutations), without forcing every
error into a rigid template—a simple validation error needs no secondary layer.
Move bulky diagnostic evidence (paths, error codes, expected vs. observed
values, correlation IDs) to secondary disclosure or logs when reachable without
losing safe-action context.

Enforce the disclosure boundary for the receiving audience: exclude secrets and
unnecessary personal data from both user-facing and operational channels, keep
internal topology and exploit-relevant implementation details out of user
output, route needed diagnostics to an authorized operational channel, and
expose only a safe correlation identifier for escalation
([RFC 9457 §5](https://www.rfc-editor.org/rfc/rfc9457.html#section-5)).

For automatically detected input errors, identify the affected input and
describe the error in text, suggesting a known correction when it does not
compromise security or content purpose
([WCAG 2.2 Error Identification](https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html),
[Error Suggestion](https://www.w3.org/WAI/WCAG22/Understanding/error-suggestion.html)).

## Bind explanations to established facts

Separate observations from causes: a mismatch proves two values differ without
proving which is wrong or why; a timeout proves no response arrived in time
without proving whether remote work failed, stopped, or completed. State a cause
only when the implementation establishes it, surface decision-relevant
uncertainty explicitly, and treat insufficient failure data as an implementation
or observability gap rather than inventing a likely cause.

## Offer recovery that the user can perform safely

Match recovery guidance to the current user's role, permissions, available
controls, and the operation's effect contract; consumers are not automatically
maintainers, operators, or administrators. Prefer an action available in the
current context, or name the owning role and the safe handoff details when
another role must act. Make diagnostic steps concrete (what to inspect and
where)—viewing logs is investigation unless those logs define a recovery
procedure. When no reliable self-service recovery exists, state the known result
and limitation without inventing support routes or actions to satisfy a message
formula.

## Treat retry advice as a behavioral promise

Retry advice consumes an operation's effect contract and never establishes it.
Recommend retrying only when evidence indicates another attempt can help and
repeating the operation is safe.

For state-changing operations, establish before advising retry that the prior
attempt definitely had no effect, the operation is inherently idempotent, a
durable idempotency identity is enforced at every covered effect boundary, a
conditional mutation guards the expected state, or the ambiguous outcome can be
reconciled first; otherwise a lost response turns a retry into a duplicate or
irreversible effect. Apply
[Overlapping mutation admission](overlapping-mutation-admission.md) when a new
attempt can start before the earlier operation and its finalization settle. When
effects remain uncertain, explain how to inspect or reconcile before retrying,
and state prerequisites (such as waiting for conflicting work or restoring
connectivity) when a condition must change first.

## Validate the final presentation

Verify the final observable output across delivery boundaries rather than only
the producer string, adding a composed check whenever mapping, fallback, or
serialization can drop or distort information. Cover known-cause local recovery,
cross-role handoff, uncertain timeout/disconnect outcomes, fallback suppression
risks, disclosure boundaries, and internal-only diagnostics without freezing
incidental wording that satisfies the same observable contract.

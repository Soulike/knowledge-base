# Evidence for investigating check findings and failures

## Scope

This document defines how checks and operations design, capture, bound,
preserve, and deliver diagnostic evidence—including internal operator
records—so responders can locate a problem and take a concrete next step.

## When to update

Update when evidence changes how investigation needs, transient context,
collection limits, diagnostic failures, and final access determine whether a
finding or failure can be investigated.

## Design failure information with the check

Design diagnostic evidence alongside the check or operation; waiting for a live
failure is too late to recover transient state. A check that enforces policy
(for example, blocking forbidden traffic) can succeed while failing a workflow,
and an exit status or total finding count proves detection without identifying
the affected execution, object, or origin.

Select the smallest set of facts the intended responder needs for their next
step (locating the run, distinguishing affected objects, comparing expected vs.
observed behavior, or choosing the next inspection)—there is no universal field
list. Reuse existing logs, traces, or correlation identifiers only when the
referenced records hold the needed facts, survive teardown, and remain
accessible to that responder when investigation begins; a printed identifier
alone proves none of these.

## Capture facts while they exist

Identify every destruction boundary for required facts—process exit wiping
in-memory state, cleanup deleting temporary files, teardown destroying
ephemeral execution or connection environments—and capture or retain needed
context _before_ that boundary. Post-teardown logging cannot recover destroyed
context (for example, a network guard that records only a rejected-connection
count before tearing down its temporary environment loses the destinations and
execution identity needed to investigate).

## Keep collection bounded and appropriate for its audience

Bound collection volume, duration, and resource use to fit investigation and
operational constraints. Keep total finding counts distinct from retained
samples, and expose sampling, truncation, unavailable fields, and collection
failures explicitly—an incomplete sample must never look complete.

Enforce channel authorization: exclude secrets, unnecessary personal data, and
unneeded payloads, protect retained operational access, and treat values from
checked work as untrusted when recording or rendering. When details also reach
user-facing output, apply the
[separation between primary messages and supporting details](user-facing-failure-communication.md#separate-the-primary-message-from-supporting-details)
so users receive the result and safe next action without unnecessary internal
disclosure.

## Preserve the finding when diagnostics fail

Treat evidence collection, retention, and delivery as fallible operations. A
diagnostic or cleanup failure must never erase or mask an earlier check
rejection or operation failure, and successful cleanup or artifact upload never
turns a failure into success—keep the primary outcome visible and report what
evidence could not be captured or delivered.

With partial evidence, state what is established and what remains unknown
rather than guessing a root cause. A non-reproducing rerun can exercise
collection mechanics without proving the original cause or that the defect is
fixed.

## Verify the evidence the investigator can actually use

Inspect a representative failure at the _final_ accessible log, store, or
artifact—after command wrappers, output capture, serialization, cleanup, and
publication. Local collector output does not prove the retained artifact
contains it or that referenced records survive teardown. Cover collection
limits, missing-evidence paths, and diagnostic failures when they can alter the
responder's next step or obscure the primary outcome. Completion means the
delivered evidence supports the next investigation step with material gaps
explicit, not that every failure has a proven root cause.

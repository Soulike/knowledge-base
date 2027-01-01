# Cancellation in asynchronous interface design

## Scope

This document defines how asynchronous interfaces assess avoidable work when a
caller abandons a result, align cancellation authority with work ownership,
propagate cancellation signals, and specify completion boundaries.

## When to update

Update this document when evidence from asynchronous interface designs or
cancellation failures changes the relationship among caller abandonment,
avoidable execution cost, work ownership, signal propagation, and completion.

## Assess the remaining work

Evaluate remaining CPU, I/O, remote calls, and queued tasks when a caller can
stop needing a result early. Add cancellation only where remaining cost is
worth avoiding—not automatically on every short operation—and remember that a
caller stopping its wait does not stop execution producing the result.

## Match cancellation to work ownership

Cancel only work owned exclusively by departing callers:

- **Shared execution:** One caller detaching must not abort work other callers
  still await; cancel only when the last interested caller leaves and no
  independent purpose (such as refreshing a shared cache) remains. Never let a
  single caller's signal act as sole authority over shared work.
- **Effects already performed:** The interface owner decides caller-owned vs.
  independent lifetimes; abandoning a result does not undo effects that already
  occurred.

## Carry the request to avoidable work

Translate transport or framework abandonment at the entry boundary into a
cancellation signal (`AbortSignal`, request context, or equivalent), propagate
it across fan-out to resource-consuming tasks, check it before launching later
stages, and stop active work at safe supported checkpoints. Ending an outer
wait or HTTP response without propagating the signal saves no downstream work;
a signal only stops operations that observe it and whose underlying APIs
support cancellation.

## Define the completion contract

A cancellation request is not evidence that work has stopped—execution may have
already finished, stop only at a later checkpoint, or wrap a non-interruptible
dependency. Define what may continue, required cleanup, how cancellation
results differ from operational failures, and what completion means. Whenever a
subsequent action depends on prior work having stopped, await a completion
boundary covering those effects.

Verify abandonment before work starts, mid-flight, while another caller still
shares the task, and once the last interested caller leaves, confirming
cancellation reaches caller-owned work without aborting externally owned work.

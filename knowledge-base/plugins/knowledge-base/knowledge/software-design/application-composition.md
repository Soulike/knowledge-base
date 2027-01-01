# Application composition

## Scope

This document defines how application components are constructed, scoped, and
wired so their contracts hold across every supported execution path.

## When to update

Update this document when evidence from application assembly, resource
lifetimes, or intercepted execution changes the relationship between component
contracts, construction choices, and assembled application behavior.

## Make assembly decisions explicit

A component's contract defines what it provides and requires; composition
selects the concrete instances, configuration, lifetimes, and call paths that
fulfill it. Sound components still produce a broken application under wrong
wiring, lifetime mismatches, or bypassed mechanisms.

Keep assembly choices at an identifiable composition root (startup code or the
framework's configuration boundary) so business operations consume supplied
capabilities without choosing concrete implementations or querying global
configuration. Constructing owned value objects inside business operations
remains local.

Prefer explicit dependency injection (constructor or function parameters; a DI
container is optional) over service-locator lookup, which leaves hidden runtime
registry dependencies inside the consumer. Containers, annotations, and
registries do not by themselves guarantee separation or valid wiring.

## Separate construction choices from creation timing

Use a supplied factory when implementation selection happens at startup while
instance creation depends on per-call timing or runtime inputs. Omit factories
around trivial `new` calls that isolate no real choice. Lazy initialization
needs a concrete cost reason: it must not quietly hide concrete external-service
selection behind a first business call, and concurrent initialization behind a
getter still requires explicit thread-safe sharing and valid-state guarantees.

Define lifetime (application, request, or operation) and ownership together:

- **No dangling consumers:** A long-lived component must not retain a
  shorter-lived resource past that resource's lifetime.
- **Shared-state contract:** State shared across calls must satisfy its
  consumers' concurrency and isolation requirements.
- **Partial-startup cleanup:** Assign explicit acquisition and release
  ownership, including cleanup of resources acquired before a later startup step
  fails.

Treat startup as fallible. Parse required environment variables, configuration
keys, and external paths once at the composition boundary into typed domain
values; fail fast on missing or contract-invalid inputs (including forbidden
empty values) without scattering raw lookups or silent defaults through business
code. Verify startup-critical dependencies before signaling readiness; returning
from component constructors does not establish readiness.

## Connect shared mechanisms to the required paths

Wrappers, middleware, interceptors, and aspects alter how calls reach a
component without removing their effects from the application contract. Keep
each governing policy at its
[semantic owner](../code-foundation/module-responsibility-and-interfaces.md#organize-a-module-around-owned-meaning)
(the module whose contract and consumers determine the rule); composition only
attaches the mechanism where that policy must hold. Centralizing infrastructure
does not imply uniform policy across operations or move domain rules into
infrastructure.

Trace every supported entry point (HTTP handlers, background jobs, CLI paths,
direct or internal self-calls) to confirm the mechanism actually executes on
that path—proxies, decorators, and annotations are easily bypassed by internal
calls, undecorated instances, or non-HTTP entry points. Verify nesting order
against the contract (for example, authorizing before opening a transaction
differs in resource use and failure semantics from authorizing inside it).

## Verify the assembled application at its boundary

Component tests with substitutes exercise local logic, not production wiring,
lifetimes, entry-point reachability, or mechanism order. Verify consequential
assembly risks through the real configuration and entry paths using observable
outcomes; DI registration or mock-call assertions do not prove the required
effect.

Bound assembly checks to the real connections needed to expose the target fault
without booting unrelated external services, keeping evidence scope explicit,
and recheck affected paths whenever instance selection, lifetimes, entry points,
or mechanism order change.

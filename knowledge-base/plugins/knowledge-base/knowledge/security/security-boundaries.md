# Security boundaries and trust transitions

## Scope

This document defines trust-boundary enforcement from untrusted inputs to
privileged sinks and lifecycle minimization for secrets and sensitive data.

## When to update

Update this document when a real vulnerability, bypass, exposure, or
security-design review exposes an unhandled trust transition, ambiguous
representation, misplaced authorization decision, unsafe sink, mutable
destination, partial failure, or secret or sensitive-data lifecycle assumption.

## Treat trust as contextual

Control of a host or environment does not make values entering it trusted:
network input, repository content, imported artifacts, remote-service data,
dependency metadata, generated content, model or tool output, and retrieved
instructions remain untrusted until the interpreting boundary proves the
required property.

- **Non-transferable validation:** Validating a display name does not make a
  safe pathname, command argument, URL, DB parameter, or resource ID; parsing
  proves only what the parser enforces.
- **AuthN is not AuthZ:** Login, identifier possession, successful parsing, or
  trusted transport never supplies per-action, per-resource authorization under
  current policy.
- **Models propose; deterministic code authorizes:** Generated instructions and
  model decisions are untrusted data, never authority; deterministic code at
  the privileged boundary decides whether that exact operation is permitted.

## Put the trust transition at the owner

Every component that assigns security-sensitive meaning or performs a
privileged effect must be safe for every value its interface admits. Caller
validation is defense in depth unless the interface makes it non-bypassable; a
caller or call-order convention is not an enforcement boundary.

Define one accepted input grammar, reject unknown or ambiguous forms, decode
once into a **canonical representation**, validate and authorize the canonical
subject, action, resource, and destination on the trusted side, and pass that
canonical value directly to the sink. **Trap:** reconstructing a value after
authorization can resolve to a different object than the one checked.

## Trace the complete side effect

Trace `source → trust boundary → canonical value → sink → side effect` (or the
equivalent request-to-policy-to-effect control path) across success, failure,
retry, redirect, and async paths. Confirm the boundary-checked value is the
exact value reaching the sink under concrete deployment attacker preconditions,
and verify each control is mandatory, non-bypassable, fail-closed when
unavailable, and not invalidated by concurrent state changes before use.

## Use sink-safe operations

Prefer structure-preserving APIs: parameterized DB queries, argument-vector
process execution, context-specific output encoding, explicit
network-destination policy, and canonical-root or handle-bound filesystem
operations.

**TOCTOU and destination-swap trap:** Redirects, aliases, symlinks, DNS/route
rebinding, and concurrent mutations can replace an authorized target between
check and effect. Bind or recheck the final object immediately before the
effect using atomic or handle-bound primitives; apply
[Pathnames and filesystem resource identity](../filesystems/pathnames-and-resource-identity.md)
whenever a filesystem name can mutate between decision and use.

## Fail closed without partial privilege

**Hard gate:** Deny the privileged effect whenever parsing, validation,
authentication, authorization, or policy evaluation is unavailable or
inconclusive. Rejected operations must leave no partial grant, durable
mutation, leaked secret, or misleading externally visible effect. Make
multi-step privileged work transactional where practical; otherwise define
compensating cleanup that proves resource ownership before undoing anything and
surfaces both primary and cleanup failures.

**Diagnosis trap:** Keep authentication, authorization, and ACLs active while
diagnosing protected ingress (listener readiness, route/port mapping, DNS,
identity selection, authenticated path). Making an endpoint anonymous or
widening its ACL alters the boundary under test and never proves the protected
path works.

## Minimize secrets and sensitive data across the lifecycle

Collect and retain only required secrets and sensitive data with the narrowest
scope, lifetime, and exposure. Exclude protected values from source, command
lines, logs, errors, responses, telemetry, and broadly inherited process
environments unless a channel is explicitly required and authorized. Security
logging detects abuse and failed controls; it never replaces prevention.

Choose secret storage from the host threat model rather than a universal
ranking:

- **Process environment:** suitable only when private to the intended service
  identity.
- **Files:** require an owner-controlled directory, hardened creation/rewrite,
  and an existing-file plan—changing file permissions does not retroactively
  harden bytes already written to disk.
- **Rotation and fallback traps:** Treat rotation or regeneration as a
  migration (it can invalidate sessions, subscriptions, or encrypted state).
  Falling back to an ephemeral secret when persistence fails trades
  availability against stable identity and recovery—make it explicit and
  observable, never silent.

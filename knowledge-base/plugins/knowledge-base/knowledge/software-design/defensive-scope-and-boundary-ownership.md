# Defensive scope and boundary ownership

## Scope

This document defines how modules separate external translation from domain
policy, admit defensive behavior through reachable owned effects, justify and
retire staged or migration obligations, and keep test ownership aligned with
production boundaries.

## When to update

Update this document when integration, validation, trust-boundary, migration,
or test-ownership evidence changes the relationship among current scope,
reachable runtime states, external contracts, and semantic owners.

## Keep translation and policy with their owners

At an external seam (ports and adapters), an adapter owns only the translation
current callers need: invoking the external contract, decoding unchecked output,
mapping relevant failures, and encapsulating promised protocol details. Expose
the narrow capability callers need (never leak a live mutable collection to a
lookup-only consumer), and skip extra wrappers when a stable standard type or
public record already fits.

Keep domain policy—eligibility, trust classification, migration normalization,
presentation—at its
[semantic owner](../code-foundation/module-responsibility-and-interfaces.md#organize-a-module-around-owned-meaning),
the module whose contract states the decision and whose consumers depend on it.
Sharing a domain object or anticipating a future caller does not transfer
ownership.

### Rely on the supported contract and establish uncertain assumptions

Assign validation constraint by constraint on each execution path:

- **Rely on the dependency** when its configured, supported behavior enforces
  the constraint before any unsafe interpretation or effect. Translate its
  failures to match the local failure contract; differing error formats never
  justify duplicating validation.
- **Keep local checks** only for stricter rules, coercion/normalization
  differences (check the original type or value _before_ the dependency coerces
  it), or paths that bypass the dependency. For example, with an API passing
  integer dates to a coercing parser while partial queries bypass it, enforce
  strict integer checks before parsing, translate calendar errors on the full
  path, and retain month bounds only on the partial path without duplicating
  calendar logic.
- **Never reimplement an upstream input grammar:** duplicated grammars reject
  valid inputs, accept unsupported ones, or silently drift.

Do not guard missing methods or version states solely because a dynamic language
can express them; establish that a supported runtime, loader, or compatibility
contract can produce them. When documentation leaves a material dependency
behavior uncertain, run a focused probe under an identified version,
configuration, and initial state to verify the exact operation needed (not the
entire dependency contract). Keep exploratory probes out of the permanent suite;
retain boundary tests exercising the application's real invocation and
relied-upon outputs, failures, or effects—[Test effectiveness](../software-testing/test-effectiveness.md#test-at-the-owning-seam)
distinguishes mocks from evidence that the real provider accepts the call.

## Admit defensive behavior through a reachable owned effect

Admit a guard, fallback, normalization, compatibility branch, or error state
only when a concrete trace connects producer → admitting interface → supported
execution path → wrong interpretation or effect → owning module. Unchecked
network, file, database, deserialized, or human-authored inputs require runtime
decoding even when static types describe their shape. A privileged sink (such
as a module interpreting a pathname to perform a filesystem mutation) owns its
validation even when callers check earlier for user feedback.

Apply the
[two-tier module-boundary doctrine](../code-foundation/module-responsibility-and-interfaces.md#make-each-module-self-contained-across-its-interface):
strict boundaries own their protection, while closed application-internal
modules rely on the validated entry boundary when deployment excludes untrusted
local competing actors.

Defer guards when the producer is hypothetical, another module owns the policy,
or a genuine boundary excludes the state (the module's own interface/types,
internal encapsulation, an invoked dependency, or a closed application's
validated entry). Two recurring traps:

- Current external callers merely avoiding a value does not exclude it from a
  strict boundary.
- A test constructing an impossible value does not make that value part of the
  production interface.

## Justify responsibilities throughout staged changes

An explicitly approved migration stage (parallel change) can introduce an
interface or compatibility path before cutover when its responsibility, named
consumer or cutover, and ready-state contract are defined. Hypothetical future
consumers supply none of these (YAGNI); defer presumed validation, trust, or
compatibility policy until a real requirement identifies its owner. An
unavailable external API justifies a local interface and test substitute for
agreed local behavior, not claims about what the eventual provider supports.

When an obligation ends, apply the counterfactual test across active code and
unchanged supporting artifacts: _if the system had started with the migrated
design, what current requirement would justify this code?_ Trace references to a
supported consumer or explicit obligation—obsolete fixtures and selection layers
kept alive solely by their own callers do not establish a need. Remove code
whose obligation ended, and collapse inherited transitional arrangements while
preserving live contracts.

Real ongoing obligations—supported older clients, persisted formats, security,
reliability, operational commitments, rollback, or approved intermediate
stages—still justify retention. When an obligation may remain live but evidence
is missing, preserve the code and surface the unresolved decision. Bound the
audit to the changed obligation and affected dependencies.

## Let tests follow production ownership

Confirm a behavior is required, reachable, and owned at the tested seam; a test
cannot grant production a new responsibility. When ownership shifts,
[reassess tests](../software-testing/test-coverage-obligations.md#reassess-tests-after-ownership-shifts)
for the new owner while keeping wiring and locally owned behavior covered.

## Decide where proposed behavior belongs

Place a proposed branch, type, export, guard, fallback, compatibility rule, or
test at the module whose current requirement, approved stage, and independent
reason to change own it—deferring or delegating whenever a dependency or peer
module already enforces it. Apply the deletion counterfactual: if this module
disappeared, would complexity spread to callers, stay with another owner, or
vanish because no live capability needs it? Measure
[caller leverage](../code-foundation/module-responsibility-and-interfaces.md#measure-depth-by-caller-leverage)—a
thin adapter earns its keep when isolating a live external contract—otherwise
move, rely on the dependency, scope to an approved stage, or defer.

# Defensive scope and boundary ownership

## Scope

This document defines how modules divide external translation from domain
policy, when reachable owned effects justify defensive behavior, and how staged
or migration obligations establish and retire code. It gives criteria for
admitting, moving, deferring, or removing guards, fallbacks, compatibility
branches, validations, and adapters, and for keeping tests at production
ownership.

## When to update

Update this document when integration, validation, trust-boundary, migration,
or test-ownership evidence changes the relationship among current scope,
reachable runtime states, external contracts, and semantic owners.

## Keep translation and policy with their owners

At an external integration seam, start from current local and upstream
contracts. An adapter translates the external technology or contract: it may
invoke it, decode unchecked output, map relevant failures, and handle protocol
details promised to callers. These are possible responsibilities, not a
mandatory checklist. Give callers the capability they need rather than a
provider's whole interface: a live mutable collection for a lookup-only
consumer also exposes deletion. Use a restricted view or local interface when
it isolates an actual mismatch; a stable standard representation or public
record may already fit without another wrapper.

Keep domain policy with its [semantic owner](../code-foundation/module-responsibility-and-interfaces.md#organize-a-module-around-owned-meaning):
the module whose contract states the decision and whose consumers depend on it.
Eligibility, trust classification, migration normalization, and presentation
belong there unless translation itself is the owned decision. Sharing a domain
object or anticipating a future caller does not transfer ownership.

### Rely on the supported contract and establish uncertain assumptions

Compare validation ownership constraint by constraint on each supported
execution path. Rely on a dependency when its configured, supported behavior
enforces the requirement before unsafe interpretation or effect. Keep local
checks for stricter requirements, coercion or normalization differences, or
paths that bypass enforcement. When the original value or type matters, check
it before the dependency can coerce or normalize it. Translate recognized
dependency failures when that mapping satisfies the local failure contract; a
different response format alone does not justify duplicate validation. Do not
reimplement an upstream accepted-input language: it can reject supported
inputs, accept unsupported ones, or drift independently.

Do not model missing methods or version states merely because a dynamic
language could express them; establish that the supported runtime, loading
path, or compatibility contract can actually produce them. When documentation
leaves a material dependency behavior uncertain, a focused experiment under an
identified version, configuration, and initial state can establish the
operation and observable result the application needs. It does not prove the
whole dependency contract or every deployment. Exploratory probes do not
automatically belong in the permanent suite: retain boundary protection that
exercises the application's invocation and the outputs, failures, or effects
it relies on. [Test effectiveness](../software-testing/test-effectiveness.md#test-at-the-owning-seam)
distinguishes a mock from evidence that the real provider accepts the call.

## Admit defensive behavior through a reachable owned effect

Before adding a guard, fallback, normalization, compatibility branch, or error
state, trace the producer, admitting interface, supported execution path,
incorrect interpretation or effect, and module that owns preventing or
defining that result. Keep handling when that trace reaches the current
contract. Unchecked network, file, database, deserialized, or human-authored
values can require runtime decoding even when types describe their expected
shape. A privileged filesystem mutation, for example, belongs to the module
that interprets the pathname and performs the effect.

Apply the [two-tier module-boundary doctrine](../code-foundation/module-responsibility-and-interfaces.md#make-each-module-self-contained-across-its-interface):

- **Strict boundaries** include published/reusable interfaces, direct
  external/untrusted/lower-privilege entries, and privileged effect-owning
  sinks. Never rely on current callers or outer controls to protect them.
- **Closed application-internal modules** may rely on the real application
  entry's validation or controlled operator configuration when the deployment
  excludes untrusted local competing actors. `export` for composition or
  testing does not make a unit public. Validate at the real trust/entry
  boundary once; avoid redundant internal layers and hypothetical
  local-attacker hardening. A public, reusable, or external-facing promotion
  immediately requires full self-contained checks.

Defer a guard when its producer is hypothetical, a genuine boundary excludes
the state, or another module owns the policy. A module's own interface/types,
module-internal encapsulation, or an invoked dependency can exclude a state;
inside a closed application, its validated entry boundary can do so too.
Current external callers merely avoiding a value does not exclude it from a
strict boundary. A test that constructs an impossible value does not make it
part of the production interface.

## Justify responsibilities throughout staged changes

An explicitly approved stage can establish an interface or compatibility path
before a later stage switches consumers. Define the responsibility, intended
consumer or cutover, and contract the current stage must leave ready. A
possible future consumer supplies none of these; defer presumed validation,
migration, trust, or compatibility policy until a real requirement identifies
the owner. An unavailable external API can still justify a local interface and
test substitute for agreed local behavior, not a claim that the eventual
provider supports it.

When an obligation changes or ends, reassess related active code and unchanged
support artifacts: if the system had started with the migrated design, what
current requirement would justify this code? Trace reference chains to a
supported consumer or explicit obligation; a fixture reconstructing an obsolete
entry path or a selection layer kept alive by its own callers does not itself
establish a need. Remove behavior whose only obligation ended; if the
capability remains but its inherited arrangement does not, collapse that
arrangement while preserving the current contract.

Supported older clients, persisted formats, security, reliability, operational
commitments, rollback, and approved intermediate stages can retain obligations.
Preserve affected code when a potentially real obligation remains unresolved
and identify the missing evidence or decision. Bound the assessment to the
changed obligation and affected dependencies.

## Let tests follow production ownership

First establish whether behavior is required, reachable, and owned at the
tested seam. A proposed test, fixture, or passing assertion cannot grant
production a new responsibility. Then apply
[Test coverage obligations](../software-testing/test-coverage-obligations.md)
for automated protection and
[Test effectiveness](../software-testing/test-effectiveness.md) for the seam,
oracle, layer, and doubles. When ownership shifts to a dependency, static gate,
or another tested owner, verify equivalence during the change, then reassess
tests under [Reassess tests after ownership shifts](../software-testing/test-coverage-obligations.md#reassess-tests-after-ownership-shifts).
Retire internal checks while preserving wiring and locally owned behavior.
Large setup or unrelated test groups warrant inspecting the production seam,
not automatically splitting it.

## Decide where proposed behavior belongs

For a proposed branch, type, export, validation, fallback, compatibility rule,
or test, identify its current requirement or approved stage, semantic decision
and owner, independent reason to change, and real admitting interface/path.
Check whether an invoked dependency or another domain module already owns it.
If the module disappeared, would complexity spread to callers, remain with
another owner, or disappear because no current capability needs it? Evaluate
[caller leverage](../code-foundation/module-responsibility-and-interfaces.md#measure-depth-by-caller-leverage):
a thin adapter may still earn its place by isolating a live external contract.
Otherwise move the behavior to its owner, rely on the authoritative dependency,
include it in a defined stage, or defer it.

## Compare boundary cases

| Situation                                                                                                                                          | Owning decision and result                                                                                                                                                                              |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A typed SDK adapter calls supported methods and decodes unchecked responses; a hypothetical future consumer might want trust scoring.              | Keep current translation and relevant failure mapping; defer speculative policy and do not reproduce the SDK's input grammar.                                                                           |
| An API accepts integer dates through a coercing parser, while partial queries bypass it.                                                           | The API owns strict types and integer checks before parsing; translate parser calendar failures on the complete path and retain month bounds on the partial path. Do not duplicate calendar validation. |
| A filesystem module interprets a pathname and performs a privileged mutation that can escape the intended resource set.                            | The sink owns validation even if a caller checks earlier for feedback.                                                                                                                                  |
| An internal unit in a single-operator private container receives a status pathname from controlled configuration or a validated application entry. | Validate once at the real boundary; do not add hypothetical competing-actor hardening inside the unit.                                                                                                  |
| An approved stage defines an interface before a named consumer switches.                                                                           | Keep the defined interface ready; omit behavior imagined for other consumers.                                                                                                                           |

## References

- James Grenning, “Boundaries,” chapter 8 in _Clean Code: A Handbook of Agile Software Craftsmanship_, ISBN 978-0-13-235088-4.
- [Alistair Cockburn, “Hexagonal Architecture: The Original 2005 Article”](https://alistair.cockburn.us/hexagonal-architecture)
- [Martin Fowler, “Yagni”](https://martinfowler.com/bliki/Yagni.html)
- [Danilo Sato, “Parallel Change”](https://martinfowler.com/bliki/ParallelChange.html)
- [Ian Cartwright, Rob Horn, and James Lewis, “Transitional Architecture”](https://martinfowler.com/articles/patterns-legacy-displacement/transitional-architecture.html)

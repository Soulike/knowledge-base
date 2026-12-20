# Library adoption and custom implementation

## Scope

This document defines how to separate domain-owned logic from general-purpose
technical capabilities, evaluate built-in, already-declared, and mature
ecosystem solutions against custom code, verify version and target-runtime
compatibility from authoritative evidence, and govern build-versus-adopt
decisions and justified custom ownership across design, implementation,
maintenance, and review. It covers capability ownership and candidate
evaluation rather than deep package-graph vulnerability remediation or
adapter-internal policy placement.

## When to update

Update this document when engineering or review evidence changes the durable
criteria for distinguishing domain logic from general-purpose capabilities,
ordering already-available versus external candidates, verifying version and
host-runtime support, weighing total ownership and supply-chain cost, or
justifying and recording custom implementation constraints.

## Separate domain-owned logic from general-purpose capabilities

Distinguish **domain-owned logic** (product decisions, business rules, and
owned test expectations) from **general-purpose technical capabilities**
(reusable machinery, host-framework mechanisms, structured-format parsing or
validation, external integrations—including clients or SDKs targeting a single
external platform—and non-trivial test harnesses that mount, drive, or observe
framework-managed components or lifecycles). Keep domain decisions at their
semantic owner while evaluating established solutions for the technical
capability.

Surface build-versus-adopt decisions during design and proposal discussions
**before** freezing packaging, zero-dependency, or no-install CI boundaries.
Packaging and CI-install boundaries belong inside the total-ownership-cost
comparison rather than acting as unquestioned premises that force hand-rolling
external protocols or platform machinery.

Keep narrow, self-contained trivial helpers with no external-specification or
cross-platform edge-case surface—as well as pure domain logic and isolated
mocked unit tests requiring no custom harness plumbing—ceremony-free.

Reopen the ownership choice using current evidence—independent of effort or
patch rounds already spent—whenever a helper that started small grows to absorb
external-specification details, platform or runtime quirks, or repeated
edge-case patches (such as missed syntax, grammar, schema, protocol, or format
cases), or whenever a stronger established option becomes available.

## Evaluate already-available solutions before broadening

Before searching for new external dependencies or writing custom machinery,
check options already available in the project and runtime:

1. **Enclosing host-runtime and framework capabilities:** When authoring
   extensions, plugins, rules, loaders, or fixtures inside an existing host
   framework or tool (such as a linter plugin API, bundler hook, or test-runner
   runtime), inspect the host runtime's built-in APIs, hooks, lifecycle
   services, and declarative capabilities (such as schema or option validators)
   as first-class candidates. Host runtimes often invoke extensions without a
   direct source import and may live in development or workspace dependencies
   rather than runtime imports.
2. **Existing repository utilities, standard library, and platform APIs:** Check
   shared repository utilities alongside language standard-library and platform
   APIs.
3. **Directly declared mature packages:** Inspect the consuming package's or
   application's dependency manifests and imports for directly declared mature
   packages providing the capability. Use resolved lockfile metadata only to
   establish the installed version of a directly declared package—never promote
   a transitive-only dependency into this fast path.

Check built-in host, standard-library, and platform options alongside directly
declared utility packages so an existing third-party helper does not shadow a
simpler native primitive. Prefer a native primitive when it satisfies the
constraints cleanly, unless an existing declared package is already the
project's established owner or supplies needed semantics the native primitive
lacks.

Treat existing custom implementations and adapters as context to discover
requirements and consumers, not as evidence that continued custom ownership or
patching an incomplete helper is the right choice.

When no already-available candidate fits, broaden to **official SDKs** and then
**mature ecosystem packages** matching the required behavior and supported
environment. Treat any package present only as a transitive dependency as a new
dependency candidate requiring full evaluation and direct declaration before
use.

## Verify versions, host compatibility, and evidence

For every credible candidate—whether a built-in host API, directly declared
package, official SDK, or third-party library:

1. **Verify against current authoritative sources:** Establish the installed or
   proposed version and latest stable version from official release or
   package-registry metadata (and the installed host version when targeting a
   host framework or plugin runtime). Verify the supported API for the exact
   version and target runtime from source code or versioned official
   documentation. Use memory only to identify sources to inspect—never rely on
   memory of earlier compatibility gaps to skip checking an installed host API,
   and never assume feature parity across releases or hosts.
2. **Probe uncertain host parity locally:** When documentation leaves
   capability support or compatibility-layer parity uncertain (for a host
   built-in API or a third-party utility executed inside that host), verify the
   exact required operation and observable result with a minimal local probe
   against the installed host version before adopting or rejecting it. Keep
   exploratory probes separate from permanent test suites per
   [Defensive scope and boundary ownership](defensive-scope-and-boundary-ownership.md#rely-on-the-supported-contract-and-establish-uncertain-assumptions).
3. **Respect offline and restricted-lookup limits:** Verify existing repository
   utilities, standard-library or host APIs, and directly declared dependencies
   from local evidence. When network or registry lookup is unavailable (such as
   in an offline or restricted review environment), evaluate or challenge
   undocumented custom machinery from observable complexity, external-spec or
   platform surface, and exposed defects and require an adoption evaluation
   without fabricating unverified external package names, versions, or
   target-runtime compatibility claims.

## Weigh total ownership cost, supply-chain exposure, and custom boundaries

Compare credible external candidates against a local implementation on **total
ownership cost**:

- API and standards coverage, edge-case maturity, and correctness;
- real-world adoption, maintainership, and release health (treating broad
  adoption as evidence of exercised edge cases and shared maintenance, not
  automatic proof of project fit);
- documentation, type support, target-runtime and host compatibility,
  performance, footprint, and licensing;
- integration complexity, migration effort, and exit cost; and
- **supply-chain exposure:** evaluate the privilege granted to the dependency
  and its install-time hooks, sensitivity of data it handles, release and
  incident history, and provenance or integrity controls under the active
  project's dependency policy.

Count direct raw HTTP calls, hand-written protocol, authentication, pagination,
or webhook clients, ad-hoc regex or string parsers and validators for
structured or standard formats, and local wrappers reproducing a host runtime's
or SDK's supported behavior as **custom implementation** in this comparison.
Distinguish that custom machinery from a **thin translation adapter** wrapping
an authoritative SDK or external client solely to translate representations,
map failures, or isolate technology volatility.

Prefer an established solution when it satisfies the project's constraints at
lower total ownership cost than custom code. When an external command is
involved or is a candidate, evaluate semantic fit and command-boundary costs
using
[Runtime APIs and external commands](runtime-apis-and-external-commands.md#start-from-the-capability).
When placing an adapter or validation, compatibility, or policy boundary
between an adopted or custom solution and project code, apply
[Defensive scope and boundary ownership](defensive-scope-and-boundary-ownership.md#keep-translation-and-policy-with-their-owners).

## Govern adoption decisions and justified custom ownership

Follow the active project's dependency policy, supported environments, and
architectural decisions first.

- **Already-available fit:** When a built-in host API, standard-library or
  platform primitive, existing repository utility, or directly declared package
  satisfies the constraints without altering an external contract or exceeding
  authorized scope, select its supported interface without adding a dependency.
- **Decision-owner approval before new dependencies or non-trivial custom code:**
  When no already-available option fits and neither the decision owner nor
  governing project policy has already selected the approach, present the
  comparison (material options, verified evidence, tradeoffs, and a
  recommendation) to the decision owner before adding a dependency or
  implementing or continuing a non-trivial custom substitute. A request for the
  capability itself does not implicitly authorize custom implementation.
- **Justified custom ownership:** Accept custom implementation only when
  investigated options fail a **concrete, checkable hard constraint** verified
  against primary sources or repository contracts (such as target-runtime
  incompatibility, a measured bundle or cold-start ceiling, security or
  supply-chain policy, or missing required semantics)—never vague preference or
  sunk effort—or when the decision owner explicitly selects custom code after
  seeing the comparison. Keep the custom surface limited to the required
  capability, and record non-obvious constraints absent from an existing
  repository contract or architectural decision record briefly in a maintained
  artifact (code commentary, package documentation, or an ADR) so future
  maintainers and reviewers can verify why custom ownership is intentional.

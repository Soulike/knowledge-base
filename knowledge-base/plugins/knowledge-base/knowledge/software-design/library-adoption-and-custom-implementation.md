# Library adoption and custom implementation

## Scope

This document defines how to separate domain-owned logic from general-purpose
technical capabilities, prioritize built-in, declared, and ecosystem solutions
against custom code, verify version and host compatibility from authoritative
evidence, and govern build-versus-adopt decisions and justified custom
ownership.

## When to update

Update this document when engineering or review evidence changes the durable
criteria for distinguishing domain logic from general-purpose capabilities,
prioritizing already-available versus external candidates, verifying version
and host-runtime support, weighing total ownership and supply-chain cost, or
justifying and recording custom implementation constraints.

## Separate domain-owned logic from general-purpose capabilities

Keep **domain-owned logic** (product rules, business decisions, owned test
expectations) at its
[semantic owner](../code-foundation/module-responsibility-and-interfaces.md#organize-a-module-around-owned-meaning),
and evaluate established solutions for **general-purpose technical
capabilities** (reusable machinery, host-framework mechanisms,
structured-format parsing or validation, external integrations including
single-platform clients/SDKs, and non-trivial test harnesses mounting or
driving framework lifecycles). Narrow, self-contained trivial helpers with no
external-specification or cross-platform edge-case surface stay ceremony-free.

Surface build-versus-adopt choices _before_ freezing packaging,
zero-dependency, or no-install CI boundaries—those constraints belong inside
total ownership cost rather than acting as unquestioned premises forcing
hand-rolled protocols. Reopen ownership on current evidence (ignoring sunk
effort or prior patch rounds) whenever a small helper grows to absorb
external-spec or platform quirks, accumulates repeated edge-case patches
(syntax, grammar, schema, protocol, format), or faces a stronger established
alternative.

## Evaluate already-available solutions before broadening

Exhaust already-available options before evaluating new external dependencies
or writing custom machinery:

- **Enclosing host-runtime and framework APIs:** For plugins, rules, loaders,
  or fixtures inside a host tool (linter, bundler, test runner), inspect the
  host's built-in APIs, hooks, lifecycle services, and declarative validators
  first—hosts often invoke extensions without a direct source import and may
  live in development or workspace dependencies.
- **Repository utilities, standard library, and platform APIs:** Check native
  primitives alongside directly declared utilities so a third-party helper does
  not shadow a simpler native option unless it is the project's established
  owner or adds required semantics.
- **Directly declared mature packages:** Inspect consuming manifests and
  imports; use lockfiles only to establish installed versions of directly
  declared dependencies. Never treat a transitive-only dependency as
  already-available—it requires full evaluation and direct declaration.

Existing custom helpers and adapters supply requirements context, never
justification to keep patching an incomplete custom implementation. When no
already-available option fits, broaden to **official SDKs** and then **mature
ecosystem packages**.

## Verify versions, host compatibility, and evidence

Verify every credible candidate (built-in host API, declared package, official
SDK, or third-party library) against primary evidence:

- **Exact version and API support:** Confirm installed, proposed, and latest
  stable versions (plus installed host version for plugins/extensions) from
  official release/registry metadata, source, or versioned docs. Use memory
  only to locate sources—never rely on memory of past compatibility gaps to
  skip checking an installed host API, and never assume parity across releases
  or hosts.
- **Uncertain host parity:** When docs leave capability or compatibility-layer
  support uncertain, verify the exact operation with a minimal local probe
  against the installed host before adopting or rejecting it; keep exploratory
  probes separate from permanent protection per
  [Defensive scope and boundary ownership](defensive-scope-and-boundary-ownership.md#rely-on-the-supported-contract-and-establish-uncertain-assumptions).
- **Offline or restricted lookup:** Verify local utilities, host/stdlib APIs,
  and declared packages from local evidence. Without registry/network access,
  challenge undocumented custom machinery from observable complexity,
  external-spec surface, and defects and require an adoption evaluation without
  fabricating unverified external package names, versions, or compatibility
  claims.

## Weigh total ownership cost, supply-chain exposure, and custom boundaries

Compare external candidates against custom code on **total ownership cost**:
standards/edge-case coverage, adoption and maintainership (evidence of
exercised edge cases, not automatic fit), docs/types/runtime compatibility,
performance/footprint/licensing, integration/exit cost, and **supply-chain
exposure** (privilege, install hooks, data sensitivity, incident history,
provenance/integrity under project policy).

Count raw HTTP calls, hand-written protocol/auth/pagination/webhook clients,
ad-hoc regex/string parsers for structured formats, and wrappers duplicating
host or SDK behavior as **custom implementation**—distinct from a **thin
translation adapter** wrapping an authoritative SDK solely for representation
or failure translation or volatility isolation. Prefer the established solution
when it satisfies constraints at lower total ownership cost; for
external-command candidates, also evaluate semantic fit and command-boundary
costs via
[Runtime APIs and external commands](runtime-apis-and-external-commands.md#start-from-the-capability).

## Govern adoption decisions and justified custom ownership

Project dependency policy, supported environments, and ADRs govern first:

- **Already-available fit:** Use a qualifying built-in host API, stdlib/platform
  primitive, repo utility, or directly declared package without adding a
  dependency when it preserves external contracts and authorized scope.
- **Hard gate — Decision-owner approval:** When no already-available candidate
  fits and neither policy nor the decision owner has selected an approach,
  present verified options, tradeoffs, and a recommendation to the decision
  owner _before_ adding a new dependency or implementing/continuing a
  non-trivial custom substitute. Requesting a capability never implicitly
  authorizes custom implementation.
- **Hard gate — Justified custom ownership:** Accept custom machinery only when
  investigated options fail a concrete, checkable hard constraint verified
  against primary sources or repository contracts (target-runtime
  incompatibility, measured bundle/cold-start ceiling, security/supply-chain
  policy, or missing required semantics)—never vague preference or sunk
  effort—or upon explicit decision-owner approval after reviewing the
  comparison. Bound custom code to the required capability, and record
  non-obvious constraints absent from existing contracts or ADRs briefly in a
  maintained artifact (commentary, package doc, or ADR).

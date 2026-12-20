# Investigation and candidate comparison

Supporting investigation order, version verification, and total-ownership-cost
comparison for `workflow-evaluate-library-adoption`.

## Review-mode application

When co-selected or referenced by a code review, apply this reference read-only:
compare candidates and ownership costs, challenge a missing decision, and leave
dependency adoption or a packaging/CI boundary change to its decision owner.
Reviewing never authorizes edits or a unilateral dependency addition.

When web or registry lookup tools are available, verify an uninstalled
external candidate's existence, maturity and maintenance health, and
compatibility with the project's supported target runtime before naming it in a
blocking finding. Ground each factual claim in current authoritative sources;
an unknown version or compatibility is not a verified recommendation. When
offline or lookup is restricted, still flag undocumented custom machinery from
observable complexity, external-spec or platform surface, and exposed defects;
ask the author to evaluate adoption without inventing package names, versions,
or compatibility claims. Existing repository utilities, stdlib or host APIs,
and directly declared dependencies can be verified from local evidence.

## Investigate already-available solutions first

Complete these checks before writing custom local machinery or searching for
new external packages:

1. **Check enclosing host-runtime and built-in capabilities alongside directly
   declared packages:**
   - When authoring extensions, plugins, rules, loaders, or fixtures inside an
     existing host framework or tool (such as a linter plugin API, bundler
     plugin hooks, or test-runner runtime), inspect the host runtime's own
     built-in APIs, hooks, lifecycle services, and declarative capabilities
     (such as schema or option validators) as first-class candidates. Host
     runtimes often invoke extensions without a direct package import in
     extension source files and may reside in development or workspace
     dependencies rather than runtime imports.
   - Check the language standard library and platform APIs.
   - Inspect the active project's dependency manifests and imports for a mature
     package that the consuming package or application declares directly and
     that provides the capability. Use resolved dependency metadata to establish
     the installed version of a directly declared candidate, not to promote a
     transitive-only package into this fast path.
   - Check built-in host, standard-library, and platform options alongside
     directly declared utility packages so an existing third-party helper does
     not shadow a simpler native primitive. When a built-in host,
     standard-library, or platform primitive satisfies the constraints cleanly,
     prefer it over an extra external dependency unless an existing declared
     package is already the project's established owner or supplies needed
     capabilities the native primitive lacks.

   Evaluate each credible already-available candidate against the verification
   and fit criteria below before broadening the search. When one satisfies the
   constraints, select its supported interface and skip the broader ecosystem
   search.

2. **Treat existing custom implementations and adapters as context:** Use them
   to discover requirements and consumers, not as evidence that continued custom
   implementation or patching an incomplete custom helper is the right choice.
3. **Broaden to official SDKs and mature third-party packages when no
   already-available candidate fits:** Check official SDKs, then search the
   current ecosystem for mature third-party packages that fit the required
   behavior and supported environment. A package present only as a transitive
   dependency is a new dependency candidate: take it through the broader
   comparison and applicable dependency-admission process, then declare it
   directly before using it.

## Verify version support and host-runtime compatibility

For each credible candidate (including built-in host-runtime APIs and
third-party utilities targeting a host runtime):

1. Inspect current authoritative upstream sources before comparing or
   recommending the candidate. Establish the installed or proposed version and
   the latest stable version from official release or package-registry metadata
   (and the installed host version when targeting a host framework or plugin
   runtime).
2. Verify the supported API for the exact version and host environment the
   project will run from source code or versioned official API documentation.
   Use model memory only to identify sources to inspect—never rely on memory of
   earlier compatibility gaps to skip checking an installed host runtime's
   APIs, and never assume feature parity from another host or earlier release.
   Support every factual claim and recommendation with current source evidence.
3. When documentation leaves capability support or compatibility-layer parity
   uncertain (whether for a host runtime's built-in API or a third-party utility
   executed inside that host), run a minimal local verification probe that
   exercises the exact required operation and observable result against the
   installed host version before adopting or rejecting it. Keep exploratory
   probes separate from permanent test suites per
   [Defensive scope and boundary ownership](../../../knowledge/software-design/defensive-scope-and-boundary-ownership.md#rely-on-the-supported-contract-and-establish-uncertain-assumptions).

## Assess fit, security, and total ownership cost

1. For each credible candidate, assess API and standards coverage, real-world
   adoption, maintainership and release health, documentation and type support,
   compatibility with the installed host and runtime environment, performance
   and footprint, licensing, migration cost, and replacement effort.
2. When a new third-party dependency is a candidate, read
   [Dependency and supply-chain security](../../../references/security/dependency-supply-chain-security.md)
   and apply its admission criteria.
3. Treat broad adoption and sustained maintenance as evidence of exercised edge
   cases and shared maintenance, not proof that a library fits the project.
4. When no already-available candidate fits, compare the credible external
   options with a local implementation on total ownership cost: correctness,
   standards and edge cases, ongoing maintenance, security and supply-chain
   exposure, integration complexity, performance, and exit cost. Prefer an
   established solution when it satisfies the project's constraints at lower
   total ownership cost than custom code.
5. Treat direct HTTP requests, hand-written protocol clients, ad-hoc regex or
   string parsers and validators for structured or standard formats, and local
   wrappers reproducing a host runtime's or SDK's supported behavior as custom
   implementation in this comparison.

Finish when either a suitable already-available candidate is selected, or
every credible option has current upstream and host-compatibility evidence for
its version, API, fit, and total ownership cost.

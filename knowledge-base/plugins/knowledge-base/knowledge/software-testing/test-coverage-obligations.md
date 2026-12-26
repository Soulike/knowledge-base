# Test coverage obligations

## Scope

This document defines framework-independent principles for deciding whether
automated test protection is owed, locally owned, redundant, or ready to
retire. It governs whether a behavior warrants automated coverage, what belongs
to local execution versus external or static checks, and when existing or
downshifted tests should be retained, relocated, consolidated, or removed,
leaving fault-revealing test construction and test-code organization to their
own responsibilities.

## When to update

Update this document when evidence from real defects, test-suite audits,
downshifting or migration efforts, or ownership shifts changes criteria for
coverage justification, local behavioral ownership, supported input boundaries,
marginal or redundant protection, or test retirement.

## Protect behavior, not inventory

A test earns its place by detecting a realistic violation of a supported
contract without rejecting permitted changes. Establish the requirement
independently of the assertion, its name, or its author's explanation. Test
count, line coverage, and proximity to changed code are discovery aids, not
proof of protection. Useful coverage identifies:

1. the production change that should make the test fail;
2. why that change violates a live contract;
3. whether another test or static gate already rejects it;
4. whether the test observes the behavior strongly enough to distinguish the
   defect; and
5. which permitted changes—in the unit under test or compatible internal
   updates inside integrated dependencies—must leave the test passing.

Add protection when no existing test or static gate rejects the named fault.
Missing evidence for a requirement leaves an ownership question to resolve; it
does not permit removing an existing commitment.

Observable behavior changes normally need protection for the new contract.
Behavior-preserving changes—renames, pure type tightening, or removing
unreachable branches—need no ceremonial tests; existing tests verify external
equivalence during the change, but still require reassessment if ownership
shifts
([Reassess tests after ownership shifts](#reassess-tests-after-ownership-shifts)).

Static guarantees stop at their boundary. A compiler proves properties of
checked code, but a type annotation on network, database, file, or deserialized
data is not runtime validation; parsing, normalization, compatibility handling,
and rejection at those seams can require tests.

Consider a fault-revealing scenario while designing the production interface;
uncontrollable inputs or unobservable effects at the owning seam surface design
issues before dependencies harden. Test-first development supplies early
feedback without making a scenario realistic, an oracle independent, or a
transition check permanent
([Keep change-verification tests temporary](#keep-change-verification-tests-temporary)).

## Establish the owned behavior

A test must execute behavior owned by code the declared test environment can
run and observe. File type does not decide ownership: locally interpreted
configuration is local behavior, whereas declarations consumed only by an
unavailable external system lack a local seam. Parsing an external declaration
locally to assert a literal restates source without exercising external
behavior; apply platform syntax or schema validation and verify the real
integration when proportionate. Test local interpretation, transformation,
validation, or assembly and transport logic through the owning interface;
otherwise use non-test validation instead of manufacturing a test.

Execute local scripts, CLI tools, or hooks and assert outputs, exit status, or
side effects rather than matching source text, which can pass when behavior
breaks. Assert source form only when form itself is the contract (such as
compatibility with a parser unavailable locally), using a structural parser
when structure matters.

### Separate local emission logic from static external-consumer text

Moving external-consumer text—such as agent instruction blocks, generated
workflow manifests, or rendered platform configurations—from a standalone file
into a static string constant emitted by local code does not transfer ownership
of its external-runtime semantics to the local emitter. Local ownership covers
assembly, transformation, and transport behavior: injecting the block,
preserving required delimiters, encoding, or structure, escaping or formatting
values, writing to the expected destination, and handling conditional
selection, filtering, merging, or overrides—not the semantic effect of each
clause inside an unconditionally emitted static payload.

When no existing test verifies that the local emitter assembles and delivers
the static block with valid delimiters, encoding, and destination, cover that
assembly and transport contract once (observing structure or placement without
importing the constant as its own oracle or asserting every static sentence
individually). Once existing tests already cover that local path, editing or
adding a clause inside the unconditional static constant introduces no new
locally testable behavior: adding a substring or regex assertion that the new
wording appears verbatim merely restates the source constant without verifying
external-runtime compliance. Rely on existing assembly coverage for local
transport, keep platform syntax, schema, or structural validation whenever a
static edit in a structured artifact can break external parsing or a
contract-fixed form, and validate actual compliance at the external runtime or
integration evaluation boundary when proportionate.

Keep this boundary narrow: when local code conditionally selects, computes,
filters, escapes, or merges content based on inputs or configuration—or locally
interprets or enforces a rule inside the emitted text—that branching,
transformation, or enforcement logic is locally owned behavior and still earns
automated tests observing semantic differences across inputs.

For example, suppose a staging module unconditionally prepends a static
instruction constant to generated profile files, and an existing test already
verifies that staged profiles include the preamble with valid frontmatter.
Appending a new prose rule to that static constant does not warrant a new unit
test asserting that the new sentence appears verbatim in the staged file: that
check only proves the constant was copied intact (already covered by the
injection test) without proving the external runtime obeys the rule. By
contrast, conditionally emitting that rule from configuration, escaping special
characters during rendering, enforcing the restriction in local code, or
checking that a generated manifest still conforms to its external schema each
protects a distinct locally owned or contractual failure mode.

### Bound coverage to supported contracts and inputs

Evaluate a reusable module from its established interface contract separately
from current caller conventions; a consumer test proves one caller's
integration without narrowing the contract or proving reachability. Inspect the
complete interface, enforced gates, and real supported producers and paths
without forcing a separate file or layer when existing tests exercise the
owning seam.

Classify candidate inputs before treating them as coverage obligations:

1. Values blocked on every supported path by an enforced static gate, opaque
   constructor, schema, or non-bypassable runtime boundary do not become
   supported because a cast, private mutation, or impossible fixture creates
   them.
2. Values representable by the signature or shape that violate an owned
   invariant earn rejection coverage only when a real supported producer or
   path can deliver them and the module owns interpreting them or admitting
   their side effects; protect both the failure and absence of callbacks,
   persistence, or other prevented effects.
3. Values accepted by the complete interface but unused by current consumers
   remain governed by the contract; judge coverage by a distinct realistic
   fault and competing protection rather than caller demand alone.

Apply
[Defensive scope and boundary ownership](../software-design/defensive-scope-and-boundary-ownership.md)
first whenever producer, supported path, invariant, validation owner, or
effect-owning boundary is unestablished. Tests follow production ownership;
they do not create it.

## Find marginal protection

Common test shapes add little or no independent protection when:

- A test repeats a guarantee whose accept-or-reject shape is directly readable
  from a declaration; non-obvious refinements, transformations, security
  boundaries, and unchecked runtime seams remain worth exercising.
- A substring or regex check asserts verbatim clauses inside an unconditionally
  emitted static payload whose assembly and transport are already covered
  ([Separate local emission logic from static external-consumer text](#separate-local-emission-logic-from-static-external-consumer-text)).
- A test retests an upstream framework mechanism without asserting local
  transformation, arguments, side effects, failure propagation, or wiring.
- Extra inputs hit an already-covered branch without exposing a distinct
  boundary, failure mode, or reachable state dimension.
- The same result is asserted across layers when only one layer owns it.
- A narrower test mechanically translates an assertion from a retired
  higher-layer test (such as browser end-to-end or broad integration) 1:1 when
  the target production path only enters an already-covered shared handler or
  passes through to an already-tested downstream owner (such as a schema
  validator, adapter, client, or repository), adding no uncovered local branch,
  local transform or error mapping, distinct reachable state or scale
  dimension, or unverified boundary-wiring check.
- A runtime assertion repeats a property enforced across relevant code by a
  compiler, linter, schema generator, or equivalent static gate.

When a broadly expressible static property lacks a gate, prefer adding the gate
over testing one example; static analysis does not replace runtime coverage for
unchecked inputs. Redundancy and coverage gaps depend on independent failure
and production ownership, not lexical correspondence: similar tests can guard
separate branches, differently written tests can be redundant when they fail
only for the same reason, and the absence of a scenario label, caller name, or
retired higher-layer assertion wording from narrower test titles does not
establish an uncovered production fault. When downshifting broader tests to
narrower seams, retain or add narrower coverage only for locally owned
behavior, distinct reachable states, or cross-boundary wiring not already
rejected by existing local or downstream tests.

## Reassess tests after ownership shifts

Existing tests serve two roles across a behavior-preserving change: during the
change, keeping them intact verifies external equivalence; once it settles,
retained tests earn their keep only by catching locally owned faults.
Re-evaluate affected tests whenever a change keeps external behavior intact
while moving where implementation or validation lives—delegating to a host
runtime, framework, or library, shifting checks to a compiler, lint, or
declarative schema gate, extracting logic to another tested owner, or
collapsing redundant paths.

First confirm the new owner enforces the replaced contract across supported
paths, coercion rules, options, and versions rather than inferring equivalence
from a name or green run. Once confirmed, retire or relocate tests that only
retest upstream internals, static/schema engine behavior, or another layer's
owned rules, keeping focused seam tests for wiring, schema or option
registration, forwarding, local transforms and error mapping, un-delegated
guards, and reliance on configured upstream behavior.

## Retire tests bound solely to deleted code

Tests whose sole subject is deleted or retired internal production code do not
justify keeping dead production paths alive; retire those isolated tests
together with the removed implementation once reachability confirms no live
consumer or compatibility obligation remains. Keep direct seam protection for
every surviving contract—including self-guaranteed unit coverage on extracted
reusable modules independently of outer integration suites.

## Keep change-verification tests temporary

A permanent test suite protects the system's current live contracts as if the
system had started in its resulting state; it does not preserve how a change
moved away from a prior state. Checks anchored to the pre-change
state—assertions proving prior behavior or structure disappeared,
old-versus-new comparison tests, or fixtures and test-only adapters
reconstructing obsolete entry paths—provide useful verification while driving a
test-first change, refactor, or migration cutover, without earning permanent
suite membership once the change settles.

Retain a check against a prior state after the change only when the resulting
system still carries a live obligation or reachable mechanism that can produce
or reintroduce that state—such as supported older clients, live persisted or
wire-format legacy inputs, an unresolved compatibility or staged-cutover path,
a shared or upstream default, or a security boundary. When no such live
obligation or reintroduction path remains, remove the temporary transition
tests, fixtures, adapters, and pre-change-state assertions before delivering
the change—whether standalone or paired inside new-behavior tests—and express
any required exclusivity or completeness invariant directly through the current
contract.

## Source for early feedback

Robert C. Martin, “Unit Tests,” chapter 9 in _Clean Code: A Handbook of Agile Software Craftsmanship_, ISBN 978-0-13-235088-4. Chinese edition: _代码整洁之道_, translated by 韩磊, 人民邮电出版社, 2010, ISBN 978-7-115-21687-8.

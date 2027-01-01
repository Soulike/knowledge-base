# Software-development documentation

## Scope

This document defines authority, synchronization, and validation rules for
maintained documentation describing executable, versioned, or operated
software: public contracts, runtime behavior, machine-readable declarations,
generated references, executable evidence, source commentary, runbooks,
decision records, and software-change documentation impact.

## When to update

Update this document when evidence changes how software contracts, runtime
behavior, machine-enforced descriptions, generated references, executable
evidence, operational guidance, decision history, or software-change impact
interact.

## Assign authority by claim facet

Every material claim needs an owning authority
([Establish authority and evidence](maintained-document-quality.md#establish-authority-and-evidence));
for software, assign authority and evidence by the exact claim facet:

| Artifact                          | Establishes                                                                        | Does not establish alone                                                  |
| --------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Public API spec / contract doc    | Caller-visible guarantees, constraints, failures, and compatibility commitments    | Current implementation conformance                                        |
| Implementation / observed runtime | Behavior of one version and environment                                            | Intent, support status, portability, or contractual promise               |
| Type / interface declaration      | Names, signatures, types, and represented structure                                | Rationale, temporal behavior, side effects, operational limits, relations |
| Enforced schema / config          | Constraints and defaults the consumer actually validates or applies                | Semantics or defaults ignored by that consumer                            |
| Parser metadata / derived CLI     | Options, operands, usage, and defaults derived from parser data                    | Goal-oriented choices, interactions, or ungenerated operational effects   |
| Generated reference               | Mechanical projection of inputs at generation time                                 | Omitted semantics or unsuitable exposed detail                            |
| Test / executable example         | Behavior for exercised cases and environment                                       | Complete contract, unsupported cases, or rationale                        |
| Maintained prose                  | Concepts, intent, decisions, task guidance, failure models, assigned relationships | Automatic sync with executable behavior                                   |

- **Ground obligations:** Base each requirement on a supported consumer, public
  guarantee, compatibility commitment, or accepted decision. Separate required
  outcomes from producing mechanisms (prescribe a mechanism only when the
  contract requires it), and separate obligations, recommendations, and
  recipe-specific choices so examples preserve all interface-permitted choices.
- **Resolve conflicts:** When sources disagree, locate the defect among
  implementation, docs, generator, test, or an unresolved contract decision—
  weighing requirement basis alongside code conformance without defaulting to
  executing code or prose.
- **Check enforcement:** Treat declared fields by what consumers enforce;
  schema annotations, examples, and documented defaults never prove validation
  or defaulting. Machine-enforced constraints own their represented facet;
  prose owns rationale, cross-field meaning, and operational consequences.

### Point to authorities instead of hand-copying volatile snapshots

Point specs, READMEs, and architecture docs to the owner of volatile file-path
tables, directory trees, workflow steps, config keys, or component lists so
readers and coding Agents avoid copying stale identifiers into statically
unchecked code. Express volatile sets through:

- the **authoritative source** (schema, manifest, registry, entrypoint), linked
  with a mechanically checked reference where supported;
- the **discovery, derivation, or resolution mechanism**; and
- the **contract invariants** holding across incidental layout or step changes.

Keep a concrete path, list, or step sequence in prose only when the document
owns the contract, generation/checks keep it synced, it names a required
bootstrap or contract entrypoint, or it is explicitly marked as a minimal
illustrative example preserving contract-permitted choices.

## Separate public contracts from implementation commentary

Public reference docs with contractual authority cover observable behavior,
inputs, outputs, boundaries, defaults, side effects, failures, lifecycle
status, and compatibility commitments without promoting incidental
implementation detail into promises.

Reader confusion can signal missing docs or a design defect (ambiguous names,
mixed responsibilities, unnecessary distinctions). Surface design findings
before adding prose that normalizes confusion, while explaining necessary
complexity and supported distinctions; a design finding alone grants no
implementation-change authority.

Docstring placement beside a declaration never decides whether it is a public
contract, generator input, or maintainer note—the language and project contract
do. Update or remove commentary whenever code or contract changes invalidate
it.

### Keep implementation comments useful and local

Comment non-obvious local intent, assumptions, invariants, ownership,
synchronization, lifetime, tradeoffs, or failure modes at the smallest
implementation boundary supplying context and invalidation:

- **Explain why, not syntax:** Clarify obscure names or tangled code directly
  when authorized; comment why a non-obvious constraint or step exists and what
  breaks if removed. Verify and state non-obvious dependency contracts at the
  call; keep external policies/defaults at their owner and note only the local
  relationship.
- **Make warnings concrete and scoped:** Name the exact value, step, resource,
  owner, and forbidden effect (e.g., "caller owns this file handle; helper must
  leave it open"). Avoid implying defaults from unrelated setters or collapsing
  distinct failure causes into one; rationale states intended constraint, not
  proven conformance.
- **Separate local comments from public references:** Repeating a declaration
  adds noise locally even when systematic public reference docs need its full
  caller contract.
- **Bound TODOs and hygiene:** State the unresolved condition (and context to
  find its tracked decision when one exists) in TODOs (neither proof of
  capability nor license for speculative behavior) and revisit or remove them
  when conditions change. Keep obsolete code, edit history, and authorship in
  VCS; drop commented-out code, banners, closing-brace labels, and repeated
  signatures while preserving required notices and tool-consumed annotations
  per contract. Match consumer-supported markup, verify source and rendered
  views, and audit associated comments as a whole on code changes.

## Derive and test documentation carefully

Generate reference facts from declarations, schemas, IDLs, or parser metadata
when inputs own them and generation shares their update path; review output for
omitted semantics, misleading layout, unsafe examples, and leaked internals.

Validate executable examples when drift or reuse carries real cost
(representative, safe, comprehensible, preserving contract-permitted choices;
[Validate the result](maintained-document-quality.md#validate-the-result) owns
general validation). Enforce cross-artifact equality only for a justified
generation, compatibility, or published-example promise, updating promise and
check together. Compilation, execution, and output checks establish only their
exercised cases and assertions.

## Give operational and decision records distinct jobs

- **Runbooks/playbooks:** Own concrete operational response—trigger, affected
  system/impact, prerequisites/access, safe diagnostics, mitigation, recovery,
  verification, escalation, stop conditions. Reassess on alert, topology,
  dependency, permission, command, or behavior change; consider automating
  repeated deterministic procedures while keeping judgment and failure
  handling.
- **Architectural decision records:** Own historical decision context,
  alternatives, and consequences; mark rejection or supersession to preserve
  history, leaving the coherent present model to current architecture docs.

## Treat documentation impact as software-change impact

Changes to implementation, public interfaces, config semantics, schemas, CLI
behavior, feature exposure, deprecation, operations, or test/example
expectations can invalidate maintained claims and generated views. For each
affected facet, resolve its owning authority and consumers, mechanical
derivation/checking path, required human-judgment updates (explanations, task
guidance, migration, operations), and publication synchronization point: ship
docs with behavior when immediately visible, or bind versioned/staged releases
to an explicit synchronization point.

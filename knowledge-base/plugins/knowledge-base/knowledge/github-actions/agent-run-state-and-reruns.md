# Agent run state and reruns in GitHub Actions

## Scope

This document defines state, transport, validation, publication, and rerun
invariants for GitHub Actions workflows where an Agent inspects a selected
subject and carries decisions into later steps, jobs, safe-output handlers, or
external effects—covering subject, execution, transport, and publication
identities, prompt/runtime parity, transport coverage limits, publication
gates, and resumable replay.

## When to update

Update when a multi-stage, safe-output, publication, or rerun failure exposes
an unhandled subject substitution, prompt/runtime mismatch, incomplete
decision, transport ambiguity, effect-authorization bypass, attempt mix-up,
repeated publication, or partial-publication recovery case, or when stronger
evidence changes these invariants.

## Bind one run contract and identity model

Apply
[workflow outcome integrity](../automation/workflow-outcome-integrity.md#define-what-completion-must-prove)
to the final accepted result. Establish one pre-launch run contract binding the
prompt and every downstream consumer (launcher, transport, validator,
safe-output handler, publisher) to the same values: immutable subject identity,
execution and rerun-attempt identity, complete target/review surface, declared
runtime capabilities (repository, network, history, remote services, side
effects), accepted decision states and transport, and state-to-effect mappings.
Never independently reconstruct subject, targets, or execution identity from a
moving branch, ambient workspace, current remote state, or later job context;
carry and verify trusted identities at every boundary.

**Prompt/runtime parity:** Prompt and launcher must declare and expose the same
visible revision, repository history, local/remote operations, and side-effect
capabilities—missing required evidence blocks completion, while undeclared
capability leaves the operating boundary ambiguous. Update prompt and launcher
together; keep CLI flags and tool names in executable config.

**Four distinct identities:**

- **Subject identity** _(owned by the selecting/inspecting job)_: immutable
  content or change inspected.
- **Execution identity** _(owned by the trusted runner/launcher)_: concrete
  invocation and rerun attempt producing evidence. Workflow `run_id` stays
  stable across reruns, so current-attempt gates must also authenticate
  attempt-specific evidence (such as producing job instance and time window).
- **Transport identity**: attempt-local handoff artifact or safe-output stream;
  never reuse an artifact name as a publication key unless the external effect
  is intentionally attempt-specific.
- **Publication identity**: external effect a retry recognizes as already
  completed. Choose from effect semantics: include execution identity for
  attempt-specific effects, or stay stable across retries by subject, scope,
  and target for one logical result.

## Frame and validate decision transport

- **Transcript vs. payload:** Process output mixes commentary, progress, tool
  calls, retries, usage records, and final answers; disabling streaming or
  instructing structured-only output never turns a raw transcript into a result
  payload. Treat transcripts as protocol data, never direct parser input.
- **Framed transport:** Require machine-detectable framing (structured terminal
  answer, dedicated result artifact, or narrowly scoped safe-output tools) with
  one unambiguous completed terminal state. Reject missing, duplicate,
  out-of-order, ambiguous, malformed, and unsupported envelopes; never salvage
  results by stripping prose or code fences or scanning unframed text for
  structured substrings.
- **Cross-boundary authentication:** Across step, job, process, or rerun
  boundaries, export and embed trusted subject and execution/attempt identities
  inside transferred results alongside the transport identity, and compare them
  against producer-selected and runner-owned values before use. Dependency
  edges, artifact names, current environment, or `run_id` alone never
  authenticate which rerun attempt produced a decision. Without a validated
  decision, take an explicit execution-failure path: a fallback checkout may
  supply trusted failure-reporting tooling, never reattribute a missing
  subject, execution/attempt identity, or artifact to another subject or
  attempt.
- **Untrusted safe-output and layered validation:** Safe-output requests remain
  untrusted Agent output—withholding credentials narrows reachable effects
  without making the requested action, subject, destination, or body
  authoritative. Even when safe-output enforces schema, cardinality, fixed
  fields, sanitization, and permission separation, a repository gate still
  enforces task-contract compliance. Validate the transport envelope separately
  before domain, coverage, and publication checks so transport changes cannot
  weaken contract gates. Apply one canonical validator at every deserialization
  boundary—rechecking subject, execution/attempt evidence, scope, represented
  coverage, exact shape, and state invariants—and pass the validated structure
  downstream without raw re-parsing or a weaker secondary contract.
- **Represented coverage limits:** Match transport structure to the completion
  claim. Per-target coverage requires one authenticated entry per target,
  rejecting missing, duplicate, or unknown entries. A transport carrying only
  requested effects plus a terminal `no action` or `incomplete` signal proves
  effect shape and terminal selection, not unrepresented per-target
  classification: document that validation limit, define exact allowed fields
  per state so success, required change, inconclusive work, and execution
  failure cannot collide, make incomplete work a distinct failing terminal
  state, and never claim a passing transport check proves unencoded analysis.

## Put publication policy at the privileged boundary

Immediately before using credentials, the effect-owning component must
authorize canonical subject, accepted execution/attempt, operation,
destination, and complete effect. Validate injected fields, reject extra fields
that widen effects, and bind destinations (issue, review, comment, label,
branch, etc.) to trusted workflow state—never accept an Agent-supplied
identifier merely because it parses.

Prefer gating before publication when the complete effect is available. When a
platform or safe-output runtime publishes first and a repository gate
authenticates afterward, treat the published object as a non-transactional
residual effect that a failing gate may leave visible; the later gate still
owns required status, derived labels, and current-subject authentication.

Authenticate post-publication objects only from properties the Agent cannot
forge alone: API-reported author and object state, exact subject revision,
framework-owned attribution appended after sanitization, and current remote
state. Never trust a hidden marker inside the Agent body (the Agent controls it
or sanitization may strip it).

Recheck mutable subject state after applying derived labels or conclusions; if
the subject changed, remove only gate-owned effects and fail. Never claim
cleanup of external effects the gate cannot safely identify or undo.

## Make partial publication resumable

When a workflow fails after publishing some units, assign each independently
publishable unit a durable publication identity, embed it in the owned external
effect, and check the current destination before retrying so reruns skip
completed units and publish the remainder.

Separate **replay detection** (whether this workflow already performed the
selected create or update) from **semantic deduplication** (whether an existing
external item already represents the same finding); both may inspect the same
destination, yet they answer different questions and need not share an
identity.

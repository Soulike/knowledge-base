# Tool interface design for AI agents

## Scope

This document defines how to design model-facing tool interfaces for
non-deterministic language-model agents across function-calling APIs, agent
SDKs, and tool servers. Transport wire formats, client confirmation hints, and
protocol error envelopes belong to the consuming protocol specification.

## When to update

Update this document when empirical agent evaluations, model tool-calling
behavior, or authoritative tool-use guidance changes how tool boundaries,
descriptions, parameter schemas, output representations, context limits, or
error messages affect model reliability.

## Design tools for non-deterministic callers

Shape tool boundaries around agent tasks and decisions inside a finite shared
context window rather than mirroring backend endpoints or tables one-to-one:

- **Consolidate high-frequency lookups:** Combine chained reads that build one
  working context into a single task-oriented tool (e.g., `get_customer_context`
  over separate profile, transaction, and note calls) to keep intermediate
  payloads out of context and cut wrong-step risk.
- **Keep boundaries distinct:** Avoid overlapping tools that compete on model
  selection; split operations when authorization scopes, safety confirmation,
  or side-effect guarantees differ (such as read-only search versus
  irreversible mutation).
- **Namespace multi-service toolsets consistently:** Group names by service and
  resource (e.g., `billing_invoices_search`, `billing_customers_get`). Prefix
  versus suffix layout affects routing accuracy differently across models;
  evaluate naming on realistic tasks when routing accuracy matters.

## Write descriptions to route and onboard the model

Descriptions act as runtime prompt guidance for a caller with no backend
visibility:

- **Intent, triggers, and exclusions:** State what the tool does, when to pick
  it, and explicit non-use boundaries against look-alike sibling tools.
- **Misleading defaults and omissions:** Call out what the tool skips or omits
  when its name implies broader coverage (e.g., archived records, image
  results, or full page bodies omitted from summaries).
- **Domain syntax and state rules:** State query operators, filter syntax,
  state-handle lifetimes, prerequisite calls, and resource relationships
  directly.
- **Single-owner placement:** Put shared syntax or format rules once at the
  owning level—in the tool description when cross-parameter, or on the single
  owning parameter.

## Constrain inputs and guard against model biases

- **Schema owns structure; descriptions own semantics:** Enforce types,
  `required`, `enum`, numeric bounds, and formats in JSON Schema, using
  concrete identity/format parameter names (`user_id`, `start_date_iso`). Use
  parameter `description` for meaning, concrete format examples (e.g.,
  `"City and country, e.g. Bogota, Colombia"`), defaults, and effects on output
  shape or token cost; attach schema-validated input examples for complex
  nested objects when the platform supports them.
- **Counter model argument habits:** Models routinely fabricate optional inputs
  (client IP addresses, session tokens) and inject biases (appending the
  current year to search queries). Add explicit negative or conditional rules
  forbidding those values unless supplied or needed.

## Return high-signal, context-efficient payloads

- **Strip noise and pair labels with chaining IDs:** Return only fields that
  inform reasoning or follow-up calls. Models reason more reliably over
  meaningful names, labels, and explicit status strings than opaque codes;
  retain stable technical IDs or handles alongside readable context when
  chaining requires them, or expose a granularity toggle (e.g.,
  `response_format`: `"concise"` vs `"detailed"`) defaulting to low-token
  readable output.
- **Prefer explicit absence and document scales:** Omit absent fields or use
  nullable types or explicit status fields over numeric sentinels such as `-1`.
  For retained upstream scores or legacy sentinels, document range, units,
  thresholds, and sentinel meanings on output field descriptions.
- **Bound payload volume at design time:** Host tool-result caps (commonly
  ~10k–25k tokens or tens of KB before warning, truncation, or disk spilling)
  sit far below full model context windows, and token density varies widely
  across languages and formats:
  - **Filter upstream first:** Prefer server-side filtering, reranking, and
    field selection so irrelevant data never enters the payload.
  - **Match bounds to shape and cost:** For ordered multi-item results, keep
    top-ranked entries intact within budget (truncating the first entry only
    when it alone exceeds budget) rather than cutting every entry mid-record.
    For single large documents or blobs, use offset/range parameters (adding
    short-lived server-side caching only when upstream lacks pagination,
    bills/rate-limits strictly per call, and brief staleness is acceptable),
    granularity controls, a hard cap, or lazy resource links when the host and
    protocol support deferred fetch.
- **Truncate safely with steering feedback:** Never truncate silently. Report
  what was omitted and how to narrow the query or fetch remaining slices, and
  cut at safe character boundaries without splitting multi-byte UTF-8 sequences
  or UTF-16 surrogate pairs.
- **Pick serialization empirically:** JSON, Markdown, and XML vary in task
  accuracy and token cost across models and tasks; decide from evaluations
  rather than assuming one universal format.

## Return actionable, honest tool execution errors

Tool errors steer the model's next step. Applying
[user-facing failure communication](../software-design/user-facing-failure-communication.md#start-from-the-users-decision),
report only established failure facts, keep uncertain side effects explicit on
state-changing calls, and permit retry only when the operation's effect
contract makes repetition safe:

- **Model-recoverable:** For malformed operators, invalid dates, out-of-range
  limits, unreachable URLs, or expired handles, state what failed, why, and
  concrete valid examples or next calls (narrowing a filter, trying another
  URL, or creating a fresh handle).
- **Transient / rate-limited:** Mark temporary outages or rate limits as
  transient and allow bounded retry only when the effect contract confirms
  repetition is safe (idempotent or already reconciled).
- **Terminal / user-owned:** For missing credentials, insufficient permissions,
  or exhausted quotas/billing limits (such as HTTP 402), explicitly instruct
  the model **not** to retry, name the missing prerequisite or role without
  exposing secrets or internal topology, and include only safe diagnostic IDs.

## Evaluate tool specs against real traces

Static review misses runtime model habits. Validate prototypes on realistic
multi-step tasks and inspect raw tool-call traces alongside model reasoning for
tool confusion, fabricated optional arguments, validation failures, oversized
payloads, and futile retry loops.

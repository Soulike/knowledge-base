# Model compatibility in gh-aw Copilot workflows

## Scope

This document defines how to verify whether a `gh-aw` workflow using the
Copilot engine can run a selected model with the intended API protocol,
reasoning effort, and context limits—separating provider access from client
configuration, distinguishing runtime model-information sources, and bounding
what configuration and runtime evidence can prove. Scope follows the Copilot
engine regardless of model vendor; other `gh-aw` engines have distinct
execution paths.

## When to update

Update when `gh-aw` or Agent Workflow Firewall (AWF) changes model discovery,
alias resolution, protocol selection, pricing admission/accounting, or CLI
installation; when Copilot CLI or SDK changes BYOK capability resolution,
reasoning/context handling, or effective-config inspection; or when GitHub
changes workflow auth or model-metadata contracts. Recheck the active execution
path after changing any of these components.

## Define what model compatibility means

Account access, a passing run, and honored configuration are separate claims. A
compatible model requires both provider permission for the workflow's actual
identity **and** execution-environment configuration matching the required
protocol, reasoning effort, and context capacity. Treat model names as
candidates, not a portable allowlist: neither subscription lists nor `gh-aw`'s
catalog certifies both (a provider-recognized model can fall back to generic
client capacity defaults; a client-configured model can be denied to the
workflow credential).

**Evidence baseline:** Unless noted locally, checks ran on **2026-09-05**
(`gh-aw v0.87.10/v0.88.2`, `AWF v0.28.10/v0.28.12`, `Copilot CLI v1.0.80/v1.0.83`)
and **2026-09-12** (`gh-aw v0.88.7` and checksummed macOS arm64
`Copilot CLI v1.0.79/v1.0.80/v1.0.83`), with CLI observations reproduced on
**2026-10-03** in the
[offline reproduction record](https://github.com/Soulike/knowledge-base/pull/167)
(exact assets/hashes, positive-controlled native catalog probes, shipped
resolver inspection, and provider-help output). These are dated evidence
boundaries, not version pins or cross-platform/future-release guarantees.

## Identify the actual execution path

Record every input that changes effective capabilities for one model name:
`gh-aw` compiler and generated runtime versions, AWF version, launched CLI
binary, CLI-only vs. SDK mode, provider/auth route, selected vs. resolved
provider/wire-model identity, reasoning effort, and context requirements.

- **Workflow identity vs. local login:** `gh-aw` supports Actions-token
  inference via `copilot-requests: write` and other modes; verify whose policy
  and model access apply via the
  [gh-aw authentication contract](https://github.github.com/gh-aw/reference/auth/),
  not local Copilot login.
- **Normal Copilot auth vs. BYOK proxy:** In the inspected sandboxed CLI path,
  AWF injects a proxy endpoint via Copilot BYOK configuration while keeping the
  upstream credential outside the agent container. Upstream can still be GitHub
  Copilot—BYOK denotes client connection mode, not necessarily another
  vendor—so capability metadata can diverge from a locally authenticated picker
  ([AWF agent environment](https://github.com/github/gh-aw-firewall/blob/v0.28.12/docs/api-proxy-sidecar.md#agent-container),
  [Copilot BYOK configuration](https://github.com/github/gh-aw/blob/v0.88.2/docs/src/content/docs/reference/engines.md#copilot-bring-your-own-key-byok-mode)).
- **`version: latest` trap:** The inspected `gh-aw` installer checks runner
  caches before downloading and, without an explicit version, may consult a
  compatibility matrix and then a baked-in default
  ([Version-resolution implementation](https://github.com/github/gh-aw/blob/v0.88.2/actions/setup/sh/install_copilot_cli.sh#L539-L595)).
  Confirm the launched CLI binary/version from run logs; compiler upgrades
  alone do not confirm a CLI change.

## Keep model-information sources separate

| Source                         | Establishes                                                    | Leaves unestablished                             |
| ------------------------------ | -------------------------------------------------------------- | ------------------------------------------------ |
| Provider metadata & policy     | Models/capabilities advertised for that identity & integration | Client consumption or application                |
| `gh-aw` catalog & aliases      | Known metadata & resolution rules in that `gh-aw` version      | Provider entitlement or CLI context budget       |
| Copilot CLI selection metadata | Models recognized/listed by that CLI version                   | Matching BYOK numeric-limit config               |
| Copilot CLI BYOK resolution    | Client behavior & limits from overrides, catalog, or defaults  | Provider entitlement or task-sufficient defaults |
| AWF discovery & pricing        | Proxy routes, discovered model data, & pricing                 | CLI protocol, effort, or context config          |

`gh aw models` lists catalog entries, aliases, and observed model data for
candidate discovery and resolution inspection—not entitlement or CLI capability
certification (check installed help and the
[model-report implementation](https://github.com/github/gh-aw/blob/v0.88.2/pkg/cli/models_command.go)).

**Observed catalog mismatch (`gpt-5.6-sol`):**

- `Copilot CLI v1.0.79` and `v1.0.80` recognized `gpt-5.6-sol` in
  model-selection metadata, yet their BYOK numeric-limit catalog reported it
  absent while known-model positive controls returned numeric prompt,
  context-window, and output limits. Without a catalog match or explicit
  overrides, the resolver applied generic defaults of **128,000 prompt
  tokens**, a **200,000-token context window**, and **no model-specific
  max-output value**
  ([Copilot CLI v1.0.79 release](https://github.com/github/copilot-cli/releases/tag/v1.0.79),
  [Copilot CLI v1.0.80 release](https://github.com/github/copilot-cli/releases/tag/v1.0.80)).
- Simultaneously, `gh-aw v0.88.7` listed `gpt-5.6-sol` with pricing, provider
  type, and `wire_api: responses`; its harness applied `wire_api` but had no
  catalog capacity fields for the CLI—proving catalog disagreement and client
  fallback, not provider entitlement or capacity
  ([gh-aw model metadata](https://github.com/github/gh-aw/blob/v0.88.7/actions/setup/js/models.json#L498-L506),
  [Copilot harness](https://github.com/github/gh-aw/blob/v0.88.7/actions/setup/js/copilot_harness.cjs#L443-L483)).

**Positive-control rule and `v1.0.83` limit:** Always query at least one known
model through the same catalog interface as a positive control before relying
on an absent result. `Copilot CLI v1.0.83` omits the `catalogIsModelInCatalog`
and `catalogLookupModelLimits` native queries present in `v1.0.79/v1.0.80`
while retaining model-selection metadata for `gpt-5.6-sol`, leaving numeric
capacity unresolved—record it as unresolved rather than carrying forward an
earlier fallback or inferring limits from selection recognition
([Copilot CLI v1.0.83 release](https://github.com/github/copilot-cli/releases/tag/v1.0.83)).

**BYOK precedence and model-ID split:** `Copilot CLI v1.0.80/v1.0.83`
(`copilot help providers`) resolves token limits as **explicit env values →
built-in catalog → defaults**. `COPILOT_PROVIDER_MODEL_ID` selects
behavior/capability lookup, whereas `COPILOT_PROVIDER_WIRE_MODEL` names the
provider deployment/wire identifier
([SDK provider identity contract](https://github.com/github/copilot-sdk/blob/v1.0.13/nodejs/src/types.ts#L3147-L3161),
[BYOK model-discovery documentation](https://github.com/github/copilot-sdk/blob/v1.0.13/docs/auth/byok.md#custom-model-listing)).
Map a deployment to its actual base model—never substitute an unrelated known
model just to silence warnings—and require direct capability evidence for
unknown variants rather than assuming configuration from a shared name.

## Check the settings that affect execution

### Model identity and API protocol

Distinguish a concrete model ID from a selector (`auto` or `gh-aw` alias); for
fixed-model tasks, inspect both resolved identity and proxy rewriting.

**Default-to-`completions` trap:** The inspected `gh-aw` harness keeps an
existing `COPILOT_PROVIDER_WIRE_API`, otherwise reads catalog `wire_api`, and
leaves it unset when absent. **When no other layer supplies it**, OpenAI-compatible and
Azure BYOK providers (including the inspected AWF-to-Copilot proxy route)
default to `completions`, routing provider-recognized models to an unsupported
API. Inspect the resolved environment directly
([Harness selection](https://github.com/github/gh-aw/blob/v0.88.2/actions/setup/js/copilot_harness.cjs#L443-L481),
[provider-type and wire-API contract](https://github.com/github/copilot-sdk/blob/v1.0.13/nodejs/src/types.ts#L3079-L3088)).

Provider type selects request family. `COPILOT_PROVIDER_WIRE_API` selects (not
discovers) wire format for OpenAI-compatible and Azure BYOK providers and is
not a generic switch across other provider types; match the actual
provider/model contract rather than forcing `responses` globally or editing
only URL paths.

**`model-fallback` scope:** In inspected AWF versions, disabling
`model-fallback` stops middle-power fallback without removing all alias or
model-family resolution, and does not govern CLI generic token-limit defaults
([AWF model resolution](https://github.com/github/gh-aw-firewall/blob/v0.28.12/containers/api-proxy/model-resolver.js#L93-L153)).
Check the owner and exact scope of every fallback affecting a fixed-model
requirement.

### Reasoning effort and context limits

CLI parser acceptance or echoed/stored `high`/`xhigh` effort values do not
prove model/provider support or request application; verify effective behavior
on the actual path.

`--context long_context` selects a tier without guaranteeing numeric budgets.
Separate client prompt limit, output-token limit/reserve, and total context
window (a 1M total window is not automatically a 1M input budget); a small
passing request never proves large-budget retention.

`COPILOT_PROVIDER_MAX_PROMPT_TOKENS` and `COPILOT_PROVIDER_MAX_OUTPUT_TOKENS`
configure explicit client-side BYOK limits from the model/provider capability
contract—never from desired budgets or name guesses, as client overrides cannot
enlarge provider capacity. Recheck after model, CLI, or execution-mode changes
([Documented token-limit overrides](https://github.com/github/gh-aw/blob/v0.88.2/docs/src/content/docs/reference/engines.md#copilot-bring-your-own-key-byok-mode)).

### AIC admission is a separate check

A missing `gh-aw` catalog entry does not imply missing AI Credits (AIC)
pricing: AWF can resolve pricing from provider runtime data, other catalogs, or
fallback prices. Unresolved pricing behavior differs by AWF version:

- **AWF `v0.28.12`:** Active per-run AIC limit + unresolved pricing + no
  configured default → rejects with `unknown_model_ai_credits`
  ([Pricing resolution and rejection](https://github.com/github/gh-aw-firewall/blob/v0.28.12/containers/api-proxy/guards/ai-credits-guard.js)).
- **AWF `v0.29.5`:** Active guard calls `checkModelPricing`, warns, and allows
  unpriced inference; unpriced usage is excluded from AIC totals, so budget
  enforcement can undercount spending
  ([Pricing check and accounting](https://github.com/github/gh-aw-firewall/blob/v0.29.5/containers/api-proxy/guards/ai-credits-guard.js#L306-L333),
  [guard consumer](https://github.com/github/gh-aw-firewall/blob/v0.29.5/containers/api-proxy/proxy-guards.js#L154-L180)).

When AIC budgets matter, inspect the launched AWF guard and pricing coverage
across every model and pricing tier the run can use; keep unknown-pricing
warnings and accounting gaps visible. AIC admission is orthogonal to protocol
and context compatibility—disabling budget checks fixes neither; diagnose
pricing rejections/warnings separately from request-format errors or
client-capacity fallbacks.

## Interpret validation evidence narrowly

Validate on the intended execution path and classify each candidate strictly as
**confirmed compatible for the required configuration**, **demonstrated
incompatible**, or **unresolved** (an explicit validation limit, never a
positive result). Re-evaluate when provider metadata, auth route, runtime
versions, or model selector change.

- **Run success vs. silent downgrade:** Check startup warnings and exposed
  effective settings; record unverified fields explicitly.
- **SDK snapshot vs. CLI invocation:** `SDK v1.0.13` experimental session
  snapshots are bounded by represented fields and initialization conditions;
  establish equivalence before using an SDK snapshot to gate an ordinary CLI
  run on the same binary, without assuming independent preflight is either
  universally reliable or permanently impossible
  ([SDK session snapshot contract](https://github.com/github/copilot-sdk/blob/v1.0.13/nodejs/src/generated/rpc.ts#L6916-L6942)).
- **Per-invocation scope:** Main-agent evidence covers only that invocation;
  evaluate separate threat-detection processes and sub-agents independently when
  they select another model or effort.

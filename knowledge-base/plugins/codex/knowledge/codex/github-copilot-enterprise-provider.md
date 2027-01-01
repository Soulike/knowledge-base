# GitHub Copilot Enterprise provider for Codex

## Scope

This document records a verified Codex custom-provider configuration and its
credential, model-availability, and failure-diagnosis boundaries for GitHub
Copilot Enterprise subscriptions. GitHub enterprise provisioning, model
recommendations, and unrelated transport, retry, timeout, or WebSocket tuning
fall outside its scope.

## When to update

Update this document when Codex changes its custom-provider or command-backed
authentication schema, GitHub changes the Copilot Enterprise endpoint, its
Responses API compatibility, or the Copilot CLI integration headers, the GitHub
CLI changes how credentials are obtained, or observed model discovery, access,
or error behavior diverges from this guidance.

## Preconditions

The `github.com` account authenticated in the GitHub CLI must hold Copilot
Enterprise entitlement for the target model; verify host and account without
printing tokens via `gh auth status -h github.com`. Custom providers and
command-backed auth are general Codex features, while this GitHub endpoint
combination reflects verified operation rather than an OpenAI compatibility
guarantee; valid config grants neither authentication nor entitlement.

## Configuration

Add to `~/.codex/config.toml`, replacing `<currently-supported-model>` with a
model validated under the active account, enterprise policy, and intended
integration identity:

```toml
model_provider = "github-copilot-enterprise"
model = "<currently-supported-model>"

[model_providers.github-copilot-enterprise]
name = "GitHub Copilot Enterprise"
base_url = "https://api.enterprise.githubcopilot.com"
wire_api = "responses"

[model_providers.github-copilot-enterprise.auth]
command = "gh"
args = ["auth", "token", "-h", "github.com"]
```

`wire_api = "responses"` selects the Responses protocol required by this
endpoint; the nested `auth` table fetches tokens dynamically from `gh`.

## Identify requests as Copilot CLI

To identify requests as Copilot CLI, add `http_headers` directly to the single
`[model_providers.github-copilot-enterprise]` table (never declare it twice)
while keeping `base_url`, `wire_api`, and the `auth` table unchanged; omit
`http_headers` when CLI identification is not intended:

```toml
[model_providers.github-copilot-enterprise]
name = "GitHub Copilot Enterprise"
base_url = "https://api.enterprise.githubcopilot.com"
wire_api = "responses"
http_headers = { "Copilot-Integration-Id" = "copilot-developer-cli", "Editor-Version" = "CopilotCLI/1.0" }
```

These headers identify the integration only—they neither authenticate requests
nor bypass entitlement. Integration identity can affect routing and attribution
([GitHub SDK integration-ID guidance](https://docs.github.com/en/copilot/how-tos/copilot-sdk/setup/multi-tenancy#integration-id)),
quota buckets, and model allowlists
([AWF request-header implementation](https://github.com/github/gh-aw-firewall/blob/v0.29.5/containers/api-proxy/request-headers.js#L108-L125)).

## Select a model from current availability

Model IDs are dynamic per provider, account, enterprise policy, and integration
identity. Validate availability under the exact intended integration identity
and account policy: a model list or working call under another integration ID
does not prove availability with `http_headers` set, and Codex defaults,
remembered names, or another account's access are not authoritative. Keep
`<currently-supported-model>` in reusable examples rather than turning a model
that worked once into a durable recommendation.

## Protect the credential boundary

The auth command must emit only the credential on `stdout`. Never copy
`gh auth token -h github.com` output into `config.toml`, docs, logs, issues, or
PRs (check login state with `gh auth status -h github.com`). On auth-command
failure, repair the GitHub CLI login for `github.com` rather than hardcoding a
token.

## Diagnose by boundary

After editing `config.toml`, start a new Codex session and send a small test
request. Isolate one failing boundary at a time while preserving the verified
endpoint, protocol, and dynamic auth:

- **Auth command failure or empty credential:** GitHub CLI login or host state.
- **HTTP `401` or `403` after auth command succeeds:** Expired/insufficient
  credentials, missing Copilot Enterprise entitlement, enterprise policy, or
  endpoint authorization.
- **Model-not-found or model-access error after auth succeeds:** Model
  availability under the intended integration identity, subscription, or
  enterprise policy (distinct from endpoint/auth failure).
- **Request-shape or unsupported-protocol error:** Responses API compatibility
  or `wire_api`.
- **Connection stability, retries, timeouts, or WebSocket behavior:** Separate
  transport concerns; omit from provider setup without independent evidence.

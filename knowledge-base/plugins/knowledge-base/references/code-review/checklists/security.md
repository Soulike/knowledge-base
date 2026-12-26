# Security checklist

Evaluate trust boundaries, attacker-controlled flows, privilege enforcement,
secret handling, and supply-chain integrity so untrusted inputs or dependencies
cannot bypass controls or expose sensitive data.

## What to inspect

- Map untrusted/lower-privilege inputs (request params, files,
  `pull_request_target` candidate branch content, third-party APIs, LLM/tool
  outputs) across trust transitions, controls, sinks, secrets/PII, crypto, and
  dependency/action/installer surfaces, checking documented repository threat
  models and accepted ADRs (e.g., intentional instruction-level boundaries
  versus hard execution barriers) for enforced guarantees.

## Defect signals

- **Containment and trust transitions:** Path traversal, symlink escape, or
  TOCTOU containment bypasses; SSRF, open redirects, or unsafe deserialization;
  privileged workflows (`pull_request_target`) executing, sourcing, or trusting
  candidate branch code/config.
- **Access control and injection:** Missing/bypassable auth, object/tenant
  authz, or privilege checks; fail-open defaults; weakened session/token/CSRF/
  CORS validation; client-side-only enforcement; unescaped untrusted input
  reaching shell, SQL/query, template, HTML/DOM XSS, CRLF header, unsafe
  YAML/JSON, or privileged prompt sinks; or bypassable security regexes.
- **Secrets, crypto, and supply chain:** Hardcoded secrets or credential/PII
  leaks (logs, errors, artifacts, URLs, `.git/config`); weak/misused crypto or
  predictable randomness; attacker-triggered exhaustion, ReDoS (CWE-1333), or
  quota bypasses; unpinned/unverified actions or installers; risky lifecycle
  scripts; or vulnerable/suspicious dependencies.

## Severity calibration

- **`High` (blocking):** Verified reachable auth/authz bypasses, privilege
  escalations, injections, path/symlink/TOCTOU containment escapes, SSRF/unsafe
  deserialization, exposed secrets/credentials, or untrusted-code/supply-chain
  trust-boundary execution.
- **`Medium` (blocking):** Verified defense-in-depth gaps or regressions,
  fail-open fallbacks, or baseline weaknesses requiring preconditions
  (CSRF/CORS/session hardening, secondary-token crypto/randomness, excessive
  PII/sensitive telemetry logging, constrained ReDoS/abuse, or unpinned
  actions/installers violating baselines).
- **Threat-model boundary:** Respect documented threat models and accepted
  ADRs; treat explicitly accepted tradeoffs as out of scope unless violated or
  bypassed.

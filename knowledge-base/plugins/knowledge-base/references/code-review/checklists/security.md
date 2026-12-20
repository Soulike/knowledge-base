# Security checklist

Evaluate trust boundaries, attacker-controlled data flows, privilege
enforcement, secret handling, and supply-chain integrity so untrusted inputs or
dependencies cannot bypass security controls or expose sensitive data.

## What to inspect

- **Trust boundaries and documented threat models:** Map untrusted or
  lower-privilege inputs (request parameters, files, untrusted candidate branch
  content in `pull_request_target` workflows, third-party API responses,
  LLM/tool outputs) across every trust transition, and inspect documented
  repository threat models and accepted ADRs (such as intentional
  instruction-level boundaries versus hard execution barriers) to establish
  enforced guarantees.
- **Access-control and execution sinks:** Inspect authentication, object- and
  tenant-level authorization, privilege boundaries, session/token/CSRF/CORS
  controls, and server-side enforcement, alongside command, query, template,
  HTML/DOM, HTTP header, YAML/JSON deserializer, security-regex, and
  prompt-instruction sinks.
- **Secrets, cryptography, and supply-chain surfaces:** Inspect credential
  handling across code, logs, errors, artifacts, URLs, and `.git/config`;
  cryptographic primitives and randomness; PII persistence; and changes to
  dependency manifests, lockfiles, lifecycle scripts, external actions, or
  installers.

## Defect signals

- **Containment and trust-transition failures:** Path traversal, symlink
  escape, or TOCTOU containment bypasses; SSRF, open redirects, or unsafe
  deserialization; and privileged workflows (such as `pull_request_target`)
  executing, sourcing, or trusting untrusted candidate branch code or config.
- **Access-control and fail-open weaknesses:** Missing or bypassable
  authentication, object/tenant authorization, or privilege checks; fail-open
  defaults on error or absent configuration; weakened session, token, CSRF, or
  CORS validation; and client-side-only enforcement.
- **Injection and sanitization bypasses:** Unescaped or interpolated untrusted
  input reaching shell commands, SQL/query builders, templates, HTML/DOM XSS
  sinks, HTTP headers (CRLF), or unsafe YAML/JSON parsers; bypassable
  regex-based security validation or sanitization; and untrusted text able to
  override privileged prompt instructions.
- **Secret exposure, weak cryptography, and abuse/supply-chain hazards:**
  Hardcoded secrets; credentials or excessive PII leaked to logs, errors,
  artifacts, URLs, or `.git/config`; weak or misused cryptographic primitives
  or predictable randomness on security values; attacker-triggered resource
  exhaustion, ReDoS (CWE-1333), or quota bypasses; unpinned or unverified
  external actions and installers; risky lifecycle scripts; and vulnerable or
  suspicious dependency updates.

## Severity calibration

- **`High` (blocking):** Verified reachable authentication or authorization
  bypasses, privilege escalations, injections (command, SQL, template, HTML/DOM
  XSS, CRLF, prompt), path traversal or symlink/TOCTOU containment escapes,
  SSRF or unsafe deserialization, hardcoded or exposed secrets or credentials,
  or untrusted-code and supply-chain trust-boundary execution.
- **`Medium` (blocking):** Verified defense-in-depth regressions, fail-open
  fallbacks, or baseline security weaknesses requiring additional preconditions
  (weakened CSRF/CORS/session hardening, weak cryptography or predictable
  randomness on secondary tokens, excessive PII or sensitive telemetry logging,
  constrained ReDoS or resource-abuse vectors, or unpinned third-party actions
  or installers violating repository pinning baselines).
- **Threat-model boundary:** Respect documented repository threat models and
  accepted ADRs; treat explicitly documented, accepted architectural tradeoffs
  as out of scope unless the change violates their documented guarantees or
  introduces a new reachable bypass.

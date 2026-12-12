# Security checklist

Evaluate trust boundaries, attacker-controlled data flows, privilege
enforcement, secret handling, and supply-chain integrity so untrusted inputs or
dependencies cannot bypass security controls or expose sensitive data.

## Focus areas

- **Trust boundaries and untrusted inputs:** Trace untrusted data (request
  parameters, files, untrusted candidate branch content in
  `pull_request_target` workflows, third-party API responses, LLM/tool outputs)
  across trust transitions. Check path traversal, symlink escape, TOCTOU
  containment bypasses, SSRF, open redirects, and unsafe deserialization.
- **Authentication, authorization, and access control:** Verify identity
  checks, object- and tenant-level authorization, privilege boundaries,
  fail-closed defaults, session/token validation, CSRF/CORS boundaries, and
  removal of bypassable client-side-only enforcement.
- **Injection and output encoding:** Inspect shell/command construction, SQL
  and query builders, template rendering, HTML sanitization and DOM XSS sinks,
  regex-based security validation or sanitization bypasses, header/CRLF
  injection, YAML/JSON parsing pitfalls, and prompt-injection boundaries where
  untrusted text could override privileged instructions.
- **Secrets, cryptography, and privacy-safe telemetry:** Detect hardcoded
  secrets, credential leaks in logs/errors/artifacts/URLs/`.git/config`,
  weak or misused cryptographic primitives, predictable randomness, and
  excessive PII/secret persistence.
- **Abuse cases and supply-chain security:** Check for attacker-triggered
  resource exhaustion (including ReDoS / catastrophic regex backtracking on
  untrusted input, CWE-1333) or quota bypass, unpinned or unverified external
  actions and installers, risky lifecycle scripts, and vulnerable or suspicious
  changes in dependency manifests and lockfiles.

## Evidence and verification bar

- For every finding, identify the concrete trust boundary, the
  attacker-controlled input or untrusted source, the missing or flawed control
  in the proposed change, and a realistic exploitation or exposure mechanism.
- Respect documented repository threat models and accepted ADRs (for example,
  intentional instruction-level boundaries vs. hard execution barriers) rather
  than reporting already-accepted architectural tradeoffs as new bugs.
- Do not report hypothetical vulnerabilities without a reachable entry point
  or concrete weakness.

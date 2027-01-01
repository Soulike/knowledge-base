# Dependency and supply-chain security

## Scope

This document defines third-party dependency trust, resolved-graph integrity,
installation privilege, compatibility verification, finding triage, and
remediation invariants across package ecosystems.

## When to update

Update this document when package-manager behavior, a supply-chain incident, a
dependency remediation, or vulnerability-triage evidence changes how manifest
intent, resolved occurrences, artifact provenance, installation effects,
compatibility, reachability, or exceptions must be established.

## Admit only a necessary dependency

Admit a dependency only for a needed capability whose ownership, maintenance,
runtime and install privilege, data sensitivity, release/incident history, and
exit cost fit the trust boundary it enters. Weigh supply-chain and
compatibility cost against custom-code correctness, edge-case coverage, and
maintenance burden—a small local implementation is not automatically safer or
cheaper, and API convenience alone never justifies new supply-chain surface.

## Separate intent from the resolved graph

Review both the **manifest** (declared intent) and the **lockfile / resolved
graph** (installed artifacts): a direct upgrade can leave a vulnerable
transitive occurrence elsewhere, while a lockfile-only edit hides which
declared dependency pulls it in. Trace every affected resolved node through its
top-level parent to every runtime, build, test, and release consumer; remove
unused declarations and regenerate resolution via the package manager rather
than editing individual resolved entries.

**Overrides** alter resolution without updating consumers' stated ranges: keep
them narrow, verify compatibility across every affected consumer, and use them
only when removal or a supported direct/parent upgrade cannot yield a secure
graph.

## Treat supply-chain inputs as untrusted

Package names, versions, registry responses, manifests, archives, signatures,
integrity hashes, and generated lockfiles all cross a trust boundary. Enforce
configured source, provenance, and integrity controls; an install failure never
justifies widening registry or integrity exceptions.

**Hard gate — Install-time code is privileged:** Keep automatic lifecycle
script execution disabled by default, permitting native builds, generators, or
package-supplied code only through a narrow, reviewed allowlist or enforceable
policy after inspecting executed code, identity, and network, filesystem,
credential, and environment access.

## Establish freshness and compatibility independently

A clean install proves artifacts are fetchable and installable, not that
selected versions satisfy freshness or security policy—evaluate policy at the
merge or release boundary and record the evidence. For upgrades, check
advisories, behavioral changes, runtime/toolchain requirements, and every
consumer of the resolved version; forcing a patched transitive outside a
parent's supported range or runtime contract trades a reported vulnerability for
an untested breakage.

## Establish package-specific finding evidence

Treat scanner, audit, and advisory alerts as leads until package-specific
evidence confirms every affected resolved node, vulnerable behavior,
reachability, attacker preconditions, impact, existing controls, and the
advisory/release affected range. Preserve enough graph and consumer detail to
reevaluate the disposition if packages or deployment change.

## Prefer structural remediation

Prefer removing an unused dependency chain (once its top-level parent and all
consumers are proven unnecessary), otherwise upgrading a supported direct or
parent release to move _every_ affected occurrence outside the vulnerable
range. Use owned-boundary containment only when no compatible update exists,
with residual risk stated explicitly.

Verify remediation by proving affected nodes are absent or outside the
vulnerable range, comparing audit output against the prior baseline, and
validating every affected consumer; keep unrelated findings visible without
silently expanding remediation scope.

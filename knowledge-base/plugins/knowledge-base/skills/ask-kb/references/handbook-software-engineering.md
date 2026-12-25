# Software engineering Handbook

## Foundation

Read all eight documents in full for work on production code, automated test
code, or developer-facing APIs; for a scoped question on one foundation topic,
match only the relevant document:

- **Identifier naming:**
  [Meaningful names in code](../../../knowledge/code-foundation/meaningful-naming.md)
- **Function interfaces, parameters, and decomposition:**
  [Understandable function interfaces and decomposition](../../../knowledge/code-foundation/function-design.md)
- **Visual grouping, proximity, and reading order:**
  [Source-code layout for reading](../../../knowledge/code-foundation/source-code-layout.md)
- **Closed-set variant dispatch:**
  [Exhaustive branching over finite variants](../../../knowledge/code-foundation/exhaustive-branching.md)
- **Failure representation, classification, propagation, and handling:**
  [Failure signals and handling in code](../../../knowledge/code-foundation/failure-signals-and-handling.md)
- **Module cohesion, seams, and semantic ownership:**
  [Module responsibility and interfaces](../../../knowledge/code-foundation/module-responsibility-and-interfaces.md)
- **Regular expressions, ad-hoc string matching, and text parsing:**
  [Regular expressions and ad-hoc string matching](../../../knowledge/code-foundation/regular-expressions-and-string-matching.md)
- **Unchecked hardcoding, literal paths or steps, and silent-drift coupling:**
  [Statically unchecked hardcoding](../../../knowledge/code-foundation/statically-unchecked-hardcoding.md)

## Conditional packages

### Defensive scope and external boundaries

External integrations or adapters, runtime validation, defensive guards,
fallbacks, or compatibility or staged migration paths:
[Defensive scope and boundary ownership](../../../knowledge/software-design/defensive-scope-and-boundary-ownership.md).

### Library adoption and custom implementation

General-purpose technical capabilities, external integrations, host-framework
plugins or extensions, non-trivial test harnesses, dependency or
zero-dependency packaging choices, or repeated edge-case patches in a
general-purpose technical helper or capability:
[Library adoption and custom implementation](../../../knowledge/software-design/library-adoption-and-custom-implementation.md).

### Security boundaries and secrets

API endpoints or other entry points for untrusted requests or data, privileged
effects across a trust boundary, or handling credentials, secrets, or sensitive
data:
[Security boundaries and trust transitions](../../../knowledge/security/security-boundaries.md).

### Third-party dependencies and supply chain

Third-party dependency choices (adoption, upgrades, overrides, or removal),
package provenance or integrity, dependency resolution or installation, or
dependency vulnerability findings:
[Dependency and supply-chain security](../../../knowledge/security/dependency-supply-chain-security.md).

### Application composition

Application composition, startup assembly, dependency wiring, component
lifetimes, or shared wrappers/middleware:
[Application composition](../../../knowledge/software-design/application-composition.md).

### Features and externally observable operations

User features, APIs, and other externally observable operations. Multi-state,
failure-prone, or background operations match even when only the happy path is
described:

- [Failure and recovery in externally observable operations](../../../knowledge/software-design/operation-failure-and-recovery.md)
- [Communicating failures to users and API consumers](../../../knowledge/software-design/user-facing-failure-communication.md)
- [Diagnostic evidence for failed operations](../../../knowledge/software-design/failure-diagnostic-evidence.md)

### Asynchronous and concurrent behavior

Asynchronous or concurrent behavior (lifecycle, coordination, contention,
retries, cancellation, shared-state invariants, or overlapping mutations):

- [Cancellation of asynchronous operations](../../../knowledge/software-design/asynchronous-operation-cancellation.md)
- [Shared-state concurrency](../../../knowledge/software-design/shared-state-concurrency.md)
- [Admitting overlapping mutations](../../../knowledge/software-design/overlapping-mutation-admission.md)

### Human authorization

Approval, consent, confirmation, or preview-before-effect flows, or software
authorization by a human decision:
[Human decisions that authorize software effects](../../../knowledge/software-design/human-decision-authorization.md).

### External commands

Calling command-line tools from code, migrating shell behavior into a language
runtime, command-boundary side effects, and executable selection or `PATH`:

- [Runtime APIs and external commands](../../../knowledge/software-design/runtime-apis-and-external-commands.md)
- [Executable selection and PATH](../../../knowledge/software-design/executable-selection-and-path.md)

### Local HTTP port allocation

Choosing, allocating, or migrating listening ports or port ranges for local
HTTP, HTTPS, or WebSocket services, or browser/WHATWG Fetch port blocking:
[Local HTTP port allocation](../../../knowledge/networking/local-http-port-allocation.md).

### Native programs from PowerShell

Read both documents in full for PowerShell code or Windows pipe-hang diagnosis
involving native programs; for a standalone question, match only the relevant
topic:

- **Carrying arguments from PowerShell launch interfaces to native programs:**
  [Native-process arguments from PowerShell](../../../knowledge/powershell/native-process-arguments.md)
- **Windows native-command handle inheritance and redirected-pipe EOF draining:**
  [Native-command handle inheritance and redirection in PowerShell](../../../knowledge/powershell/native-command-handles-and-redirection.md)

### GitHub API permissions

GitHub API integration and operation permission scopes:
[GitHub Actions permissions](../../../knowledge/github-actions/permissions.md).

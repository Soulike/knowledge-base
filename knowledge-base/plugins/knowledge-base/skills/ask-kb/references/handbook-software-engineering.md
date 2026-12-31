# Software engineering Handbook

## Foundation

Read all four documents in full for work on production code, automated test
code, or developer-facing APIs; for a scoped question on one foundation topic,
match only the relevant document:

- **Function interfaces, parameters, and decomposition:**
  [Understandable function interfaces and decomposition](../../../knowledge/code-foundation/function-design.md)
- **Failure representation, classification, propagation, and handling:**
  [Failure signals and handling in code](../../../knowledge/code-foundation/failure-signals-and-handling.md)
- **Module cohesion, seams, and semantic ownership:**
  [Module responsibility and interfaces](../../../knowledge/code-foundation/module-responsibility-and-interfaces.md)
- **Unchecked hardcoding, literal paths or steps, and silent-drift coupling:**
  [Statically unchecked hardcoding](../../../knowledge/code-foundation/statically-unchecked-hardcoding.md)

## Conditional packages

### Text parsing and string matching

Parsing, extracting data from, or matching text or strings:
[Regular expressions and ad-hoc string matching](../../../knowledge/code-foundation/regular-expressions-and-string-matching.md).

### Closed-set variant dispatch

Dispatching over a closed set of variants:
[Exhaustive branching over finite variants](../../../knowledge/code-foundation/exhaustive-branching.md).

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

Third-party package dependency choices (adoption, upgrades, overrides, or
removal), package provenance or integrity, dependency resolution or
installation, or dependency vulnerability findings:
[Dependency and supply-chain security](../../../knowledge/security/dependency-supply-chain-security.md).

### Application composition

Application composition, startup assembly, dependency wiring, component
lifetimes, or shared wrappers/middleware:
[Application composition](../../../knowledge/software-design/application-composition.md).

### User-facing and API failure responses

User-facing or API failure responses:
[Communicating failures to users and API consumers](../../../knowledge/software-design/user-facing-failure-communication.md).

### Failure diagnostic evidence

Failure diagnostic evidence for checks, jobs, or operations:
[Diagnostic evidence for failed operations](../../../knowledge/software-design/failure-diagnostic-evidence.md).

### Async cancellation and timeouts

Asynchronous interface or lifecycle design, cancellation, timeouts, or shutdown:
[Cancellation of asynchronous operations](../../../knowledge/software-design/asynchronous-operation-cancellation.md).

### Shared mutable state concurrency

Concurrent access to shared mutable state:
[Shared-state concurrency](../../../knowledge/software-design/shared-state-concurrency.md).

### Overlapping mutations

Overlapping mutations targeting the same resource:
[Admitting overlapping mutations](../../../knowledge/software-design/overlapping-mutation-admission.md).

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

### Native-process arguments from PowerShell

Passing arguments from PowerShell to native executables:
[Native-process arguments from PowerShell](../../../knowledge/powershell/native-process-arguments.md).

### Native-command handle inheritance and redirection in PowerShell

Redirected pipes, handle inheritance, or Windows pipe-hang diagnosis for native
commands in PowerShell:
[Native-command handle inheritance and redirection in PowerShell](../../../knowledge/powershell/native-command-handles-and-redirection.md).

### GitHub API permissions

GitHub API integration or determining permission scopes for GitHub API
operations:
[GitHub Actions permissions](../../../knowledge/github-actions/permissions.md).

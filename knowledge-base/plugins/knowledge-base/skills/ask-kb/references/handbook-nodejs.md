# Node.js Handbook

## Conditional packages

### npm clean installation

Lockfile-driven clean installation (`npm ci`) or cache reuse with the npm CLI:
[npm clean-install cache reuse](../../../knowledge/npm/clean-install-cache.md).

### Node.js asynchronous and synchronous filesystem APIs

Any Node.js filesystem operation (single-step or multi-step), or choosing
`node:fs/promises` versus synchronous `*Sync` APIs:
[Asynchronous Node.js filesystem APIs](../../../knowledge/nodejs/asynchronous-filesystem-apis.md).

### Multi-step Node.js filesystem operations

Multi-step Node.js filesystem operations in shared, untrusted,
containment-sensitive, or competing-actor namespaces (not process-private
isolated storage such as a single-user container's private `tmpfs` or an
exclusive app directory with no untrusted local actors), or direct questions
about `FileHandle` identity and open-flag primitives:
[Node.js filesystem identity primitives](../../../knowledge/nodejs/filesystem-identity-primitives.md).

### Node.js `file:` URLs and filesystem paths

Converting between `file:` URLs and operating-system filesystem paths, passing
`file:` URLs to filesystem, module, or child-process interfaces, or resolving a
filesystem or module location from `import.meta.url` in Node.js:
[Node.js file URLs and filesystem paths](../../../knowledge/nodejs/file-urls-and-filesystem-paths.md).

### Node.js child-process execution

Spawning or executing child processes (`node:child_process`), stdio settlement,
timeout or abort behavior, or descendant-lifetime handling:
[Node.js child-process stdio settlement and descendant lifetimes](../../../knowledge/nodejs/child-process-stdio-and-lifetime.md).

### Node.js outbound HTTP requests

Node.js outbound HTTP or HTTPS client behavior (built-in `fetch`, `node:http`,
or `node:https`):
[Node.js outbound HTTP requests](../../../knowledge/nodejs/outbound-http-requests.md).

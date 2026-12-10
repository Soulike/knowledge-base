# Node.js Handbook

## Conditional packages

### npm clean installation

When using the npm CLI for lockfile-driven clean installation or cache
optimization, or directly learning or explaining that subject, read
[npm clean-install cache reuse](../../../knowledge/npm/clean-install-cache.md) in
full.

### Node.js asynchronous and synchronous filesystem APIs

When designing, implementing, reviewing, or diagnosing Node.js code that
performs any filesystem operation (whether single-step or multi-step), or when
directly learning or explaining when to choose `node:fs/promises` versus
synchronous `*Sync` APIs, read
[Asynchronous Node.js filesystem APIs](../../../knowledge/nodejs/asynchronous-filesystem-apis.md)
in full.

### Multi-step Node.js filesystem operations

When designing, implementing, reviewing, or directly learning about a
multi-step Node.js filesystem operation or Node.js `FileHandle` identity and
open-flag primitives, read
[Node.js filesystem identity primitives](../../../knowledge/nodejs/filesystem-identity-primitives.md)
in full.

### Node.js `file:` URLs and filesystem paths

When Node.js code converts between `file:` URLs and operating-system
filesystem paths, passes `file:` URLs to filesystem, module, or child-process
interfaces, or resolves a filesystem or module location from `import.meta.url`,
or when directly learning or explaining those Node.js conversions and
primitives, read
[Node.js file URLs and filesystem paths](../../../knowledge/nodejs/file-urls-and-filesystem-paths.md)
in full.

### Node.js child-process execution

When designing, implementing, reviewing, or diagnosing Node.js code that spawns
or executes child processes (`node:child_process`), or when directly learning or
explaining Node.js child-process stdio settlement, timeout or abort behavior, or
descendant-lifetime handling, read
[Node.js child-process stdio settlement and descendant lifetimes](../../../knowledge/nodejs/child-process-stdio-and-lifetime.md)
in full.

### Node.js outbound HTTP requests

When designing, implementing, reviewing, or diagnosing Node.js code that makes
outbound HTTP or HTTPS requests, or when directly learning or explaining
Node.js outbound HTTP client behavior (built-in `fetch`, `node:http`, or
`node:https`), read
[Node.js outbound HTTP requests](../../../knowledge/nodejs/outbound-http-requests.md)
in full.

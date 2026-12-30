# Filesystems Handbook

## Foundation

General filesystem operations and pathname-based resources (one indivisible
foundation—read all three documents together in full, including for scoped
questions):

- [Filesystem path-length compatibility](../../../knowledge/filesystems/path-length-compatibility.md)
- [Pathnames and filesystem resource identity](../../../knowledge/filesystems/pathnames-and-resource-identity.md)
- [Runtime filesystem APIs and native commands](../../../knowledge/filesystems/runtime-apis-and-native-commands.md)

## Conditional packages

### Node.js asynchronous and synchronous filesystem APIs

Any Node.js filesystem operation (single-step or multi-step, such as reads,
writes, directory scans, initialization, or cleanup), or choosing
`node:fs/promises` versus synchronous `*Sync` APIs:
[Asynchronous Node.js filesystem APIs](../../../knowledge/nodejs/asynchronous-filesystem-apis.md).
Evaluate independently of
[Multi-step Node.js filesystem operations](#multi-step-nodejs-filesystem-operations);
both apply to multi-step Node.js filesystem work.

### Multi-step Node.js filesystem operations

Multi-step Node.js filesystem operations in shared, untrusted,
containment-sensitive, or competing-actor namespaces (not process-private
isolated storage such as a single-user container's private `tmpfs` or an
exclusive app directory with no untrusted local actors):
[Node.js filesystem identity primitives](../../../knowledge/nodejs/filesystem-identity-primitives.md)
together with the complete [Foundation](#foundation).

### Node.js `file:` URLs and filesystem paths

Converting between `file:` URLs and operating-system filesystem paths, passing
`file:` URLs to filesystem, module, or child-process interfaces, or resolving a
filesystem or module location from `import.meta.url` in Node.js:
[Node.js file URLs and filesystem paths](../../../knowledge/nodejs/file-urls-and-filesystem-paths.md).

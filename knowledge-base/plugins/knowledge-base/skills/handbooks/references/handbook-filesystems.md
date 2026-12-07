# Filesystems Handbook

## Foundation

For designing, implementing, reviewing, diagnosing, testing, or understanding
filesystem operations and pathname-based resources—including direct learning or
explanation about general filesystem operations, because these three documents
form one indivisible package—read all three in full:

- [Filesystem path-length compatibility](../../../knowledge/filesystems/path-length-compatibility.md)
- [Pathnames and filesystem resource identity](../../../knowledge/filesystems/pathnames-and-resource-identity.md)
- [Runtime filesystem APIs and native commands](../../../knowledge/filesystems/runtime-apis-and-native-commands.md)

## Conditional packages

### Node.js asynchronous and synchronous filesystem APIs

When designing, implementing, reviewing, or diagnosing Node.js code that
performs any filesystem operation (whether single-step or multi-step, such as
reads, writes, directory scans, initialization, or cleanup), or when directly
learning or explaining when to choose `node:fs/promises` versus synchronous
`*Sync` APIs, read
[Asynchronous Node.js filesystem APIs](../../../knowledge/nodejs/asynchronous-filesystem-apis.md)
in full. Evaluate independently of
[Multi-step Node.js filesystem operations](#multi-step-nodejs-filesystem-operations);
both apply to multi-step Node.js filesystem work.

### Multi-step Node.js filesystem operations

When designing, implementing, reviewing, or directly learning about a
multi-step Node.js filesystem operation, read
[Node.js filesystem identity primitives](../../../knowledge/nodejs/filesystem-identity-primitives.md)
in full together with the complete [Foundation](#foundation).

### Node.js `file:` URLs and filesystem paths

When Node.js code converts between `file:` URLs and operating-system
filesystem paths, passes `file:` URLs to filesystem, module, or child-process
interfaces, or resolves a filesystem or module location from `import.meta.url`,
or when directly learning or explaining those Node.js conversions, read
[Node.js file URLs and filesystem paths](../../../knowledge/nodejs/file-urls-and-filesystem-paths.md)
in full.

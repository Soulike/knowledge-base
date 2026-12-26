import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  buildDocumentQualityManifest,
  createDocumentQualityManifest,
} from "./manifest.ts";
import { parseDocumentQualityManifest } from "./manifest-validation.ts";

const catalog = `# Knowledge catalog

## Documents

| File Path | Knowledge Type |
| --- | --- |
| [knowledge/a.md](a.md) | time-sensitive |
| [knowledge/b.md](b.md) | evergreen |
`;

const tracked = [
  "README.md",
  "AGENTS.md",
  ".agents/skills/check/SKILL.md",
  ".agents/skills/check/references/detail.md",
  "knowledge-base/plugins/knowledge-base/knowledge/index.md",
  "knowledge-base/plugins/knowledge-base/knowledge/a.md",
  "knowledge-base/plugins/knowledge-base/knowledge/b.md",
];

const catalogs = {
  "knowledge-base/plugins/knowledge-base/knowledge/index.md": catalog,
};

describe("createDocumentQualityManifest", () => {
  it("derives valid document-quality manifests for changed subsets, quiet windows, and full sweeps", () => {
    const revision = "d".repeat(40);

    const changed = createDocumentQualityManifest({
      catalogs,
      revision,
      selection: {
        admittedFileCount: 2,
        basis: "since-days",
        maxFiles: 10,
        mode: "changed",
        selectedFileCount: 2,
        sinceDays: 8,
        windowEnd: "2026-12-19T12:00:00Z",
        windowStart: "2026-12-11T12:00:00Z",
      },
      targetChanges: [
        {
          changedFiles: ["README.md"],
          changedLines: 50,
          commitCount: 1,
          commits: [
            {
              committedAt: "2026-12-18T12:00:00Z",
              sha: "1".repeat(40),
              subject: "docs: update root README",
            },
          ],
          targetId: "README.md",
        },
        {
          changedFiles: [".agents/skills/check/references/detail.md"],
          changedLines: 20,
          commitCount: 3,
          commits: [
            {
              committedAt: "2026-12-19T08:00:00Z",
              sha: "2".repeat(40),
              subject: "refactor: clarify check reference",
            },
          ],
          targetId: ".agents/skills/check/SKILL.md",
        },
      ],
      trackedPaths: tracked,
    });
    assert.deepEqual(changed.reviewTargetIds, [
      ".agents/skills/check/SKILL.md",
      "README.md",
    ]);
    assert.deepEqual(parseDocumentQualityManifest(changed, revision), changed);

    const quiet = createDocumentQualityManifest({
      catalogs,
      revision,
      selection: {
        admittedFileCount: 0,
        baseRef: "HEAD",
        baseRevision: revision,
        basis: "base-ref",
        maxFiles: 10,
        mode: "changed",
        selectedFileCount: 0,
      },
      targetChanges: [],
      trackedPaths: tracked,
    });
    assert.deepEqual(quiet.reviewTargetIds, []);
    assert.deepEqual(parseDocumentQualityManifest(quiet, revision), quiet);

    const all = createDocumentQualityManifest({
      catalogs,
      revision,
      selection: { mode: "all" },
      trackedPaths: tracked,
    });
    assert.deepEqual(all.reviewTargetIds, [
      ".agents/skills/check/SKILL.md",
      "AGENTS.md",
      "knowledge-base/plugins/knowledge-base/knowledge/a.md",
      "knowledge-base/plugins/knowledge-base/knowledge/b.md",
      "README.md",
    ]);
    assert.deepEqual(parseDocumentQualityManifest(all, revision), all);
  });

  it("reorders unsorted targetChanges and reviewTargetIds to match canonical targetCatalog order", () => {
    const revision = "e".repeat(40);
    const readmeChange = {
      changedFiles: ["README.md"],
      changedLines: 50,
      commitCount: 1,
      commits: [
        {
          committedAt: "2026-12-18T12:00:00Z",
          sha: "1".repeat(40),
          subject: "docs: update README",
        },
      ],
      targetId: "README.md",
    };
    const knowledgeBChange = {
      changedFiles: ["knowledge-base/plugins/knowledge-base/knowledge/b.md"],
      changedLines: 20,
      commitCount: 2,
      commits: [
        {
          committedAt: "2026-12-18T18:00:00Z",
          sha: "2".repeat(40),
          subject: "docs: refine knowledge b",
        },
      ],
      targetId: "knowledge-base/plugins/knowledge-base/knowledge/b.md",
    };
    const skillChange = {
      changedFiles: [".agents/skills/check/references/detail.md"],
      changedLines: 30,
      commitCount: 3,
      commits: [
        {
          committedAt: "2026-12-19T08:00:00Z",
          sha: "3".repeat(40),
          subject: "refactor: clarify check reference",
        },
      ],
      targetId: ".agents/skills/check/SKILL.md",
    };
    const selection = {
      admittedFileCount: 3,
      basis: "since-days" as const,
      maxFiles: 10,
      mode: "changed" as const,
      selectedFileCount: 3,
      sinceDays: 8,
      windowEnd: "2026-12-19T12:00:00Z",
      windowStart: "2026-12-11T12:00:00Z",
    };

    const created = createDocumentQualityManifest({
      catalogs,
      revision,
      selection,
      targetChanges: [readmeChange, knowledgeBChange, skillChange],
      trackedPaths: tracked,
    });
    assert.deepEqual(created.reviewTargetIds, [
      ".agents/skills/check/SKILL.md",
      "knowledge-base/plugins/knowledge-base/knowledge/b.md",
      "README.md",
    ]);
    assert.ok("targetChanges" in created);
    assert.deepEqual(created.targetChanges, [
      skillChange,
      knowledgeBChange,
      readmeChange,
    ]);

    const built = buildDocumentQualityManifest({
      revision,
      selection: { ...selection, maxFiles: 2, selectedFileCount: 2 },
      targetCatalog: created.targetCatalog,
      targetChanges: [readmeChange, skillChange],
    });
    assert.deepEqual(built.reviewTargetIds, [
      ".agents/skills/check/SKILL.md",
      "README.md",
    ]);
    assert.ok("targetChanges" in built);
    assert.deepEqual(built.targetChanges, [skillChange, readmeChange]);
  });

  it("rejects mutable revisions and unknown target ids in targetChanges", () => {
    assert.throws(
      () =>
        createDocumentQualityManifest({
          catalogs,
          revision: "main",
          selection: { mode: "all" },
          trackedPaths: tracked,
        }),
      /lowercase 40-character Git SHA/u,
    );
    assert.throws(
      () =>
        createDocumentQualityManifest({
          catalogs,
          revision: "d".repeat(40),
          selection: {
            admittedFileCount: 1,
            baseRef: "HEAD~1",
            baseRevision: "c".repeat(40),
            basis: "base-ref",
            maxFiles: 10,
            mode: "changed",
            selectedFileCount: 1,
          },
          targetChanges: [
            {
              changedFiles: ["UNKNOWN.md"],
              changedLines: 50,
              commitCount: 1,
              commits: [
                {
                  committedAt: "2026-12-18T12:00:00Z",
                  sha: "1".repeat(40),
                  subject: "docs: unknown",
                },
              ],
              targetId: "UNKNOWN.md",
            },
          ],
          trackedPaths: tracked,
        }),
      /is not present in target catalog/u,
    );
  });
});

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  parseDocumentQualityManifest,
  parseIsoInstant,
  parseIsoInstantEpochMs,
  parsePositiveSafeInteger,
  type DocumentQualityManifest,
} from "./manifest-validation.ts";

const revision = "a".repeat(40);
const targetCatalog = [
  {
    files: ["README.md"],
    id: "README.md",
    kind: "documentation",
  },
  {
    files: ["knowledge/a.md"],
    id: "knowledge/a.md",
    kind: "knowledge",
    knowledgeType: "time-sensitive",
  },
  {
    files: ["knowledge/b.md"],
    id: "knowledge/b.md",
    kind: "knowledge",
    knowledgeType: "evergreen",
  },
  {
    files: ["skills/a/SKILL.md", "skills/a/references/detail.md"],
    id: "skills/a/SKILL.md",
    kind: "skill",
  },
  {
    files: ["references/agents/shared.md"],
    id: "references/agents/shared.md",
    kind: "shared-reference",
  },
] satisfies DocumentQualityManifest["targetCatalog"];

const activeWindowManifest: Extract<
  DocumentQualityManifest,
  { targetChanges: unknown }
> = {
  revision,
  reviewTargetIds: ["README.md", "skills/a/SKILL.md"],
  scope: "document-quality",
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
  targetCatalog,
  targetChanges: [
    {
      changedFiles: ["README.md"],
      changedLines: 50,
      commitCount: 1,
      commits: [
        {
          committedAt: "2026-12-18T10:00:00Z",
          sha: "1".repeat(40),
          subject: "docs: clarify setup",
        },
      ],
      targetId: "README.md",
    },
    {
      changedFiles: ["skills/a/references/detail.md"],
      changedLines: 20,
      commitCount: 2,
      commits: [
        {
          committedAt: "2026-12-19T09:00:00+08:00",
          sha: "2".repeat(40),
          subject: "refactor: tighten reference",
        },
      ],
      targetId: "skills/a/SKILL.md",
    },
  ],
};

describe("parseDocumentQualityManifest", () => {
  it("accepts active changed windows, quiet empty windows, base-ref ranges, and full-catalog sweeps", () => {
    const quietWindow: DocumentQualityManifest = {
      revision,
      reviewTargetIds: [],
      scope: "document-quality",
      selection: {
        admittedFileCount: 0,
        basis: "since-days",
        maxFiles: 10,
        mode: "changed",
        selectedFileCount: 0,
        sinceDays: 8,
        windowEnd: "2026-12-19T12:00:00Z",
        windowStart: "2026-12-11T12:00:00Z",
      },
      targetCatalog,
      targetChanges: [],
    };
    const baseRefRange: DocumentQualityManifest = {
      revision,
      reviewTargetIds: ["README.md"],
      scope: "document-quality",
      selection: {
        admittedFileCount: 1,
        baseRef: "origin/main~3",
        baseRevision: "c".repeat(40),
        basis: "base-ref",
        maxFiles: 10,
        mode: "changed",
        selectedFileCount: 1,
      },
      targetCatalog,
      targetChanges: [
        {
          changedFiles: ["README.md"],
          changedLines: 50,
          commitCount: 1,
          commits: [
            {
              committedAt: "2026-12-18T10:00:00Z",
              sha: "1".repeat(40),
              subject: "docs: update README",
            },
          ],
          targetId: "README.md",
        },
      ],
    };
    const fullSweep: DocumentQualityManifest = {
      revision,
      reviewTargetIds: targetCatalog.map((target) => target.id),
      scope: "document-quality",
      selection: { mode: "all" },
      targetCatalog,
    };

    for (const candidate of [
      activeWindowManifest,
      quietWindow,
      baseRefRange,
      fullSweep,
    ]) {
      assert.deepEqual(
        parseDocumentQualityManifest(candidate, revision),
        candidate,
      );
    }
  });

  it("rejects malformed or inconsistent file-selection metadata and line counts", () => {
    const { selection, targetChanges } = activeWindowManifest;
    const [firstChange, secondChange] = targetChanges;
    assert.ok(firstChange !== undefined && secondChange !== undefined);

    for (const { updates, pattern } of [
      {
        updates: { maxFiles: 0 },
        pattern: /maxFiles must be a positive safe integer/u,
      },
      {
        updates: { admittedFileCount: -1 },
        pattern: /admittedFileCount must be a non-negative safe integer/u,
      },
      {
        updates: { selectedFileCount: 1.5 },
        pattern: /selectedFileCount must be a non-negative safe integer/u,
      },
      {
        updates: { maxFiles: 1 },
        pattern:
          /selectedFileCount must equal the smaller of admittedFileCount and maxFiles/u,
      },
      {
        updates: { admittedFileCount: 3 },
        pattern:
          /selectedFileCount must equal the smaller of admittedFileCount and maxFiles/u,
      },
      {
        updates: { admittedFileCount: 7, maxFiles: 2 },
        pattern:
          /admittedFileCount exceeds the number of files in the target catalog/u,
      },
      {
        updates: { unexpected: true },
        pattern: /unsupported fields: unexpected/u,
      },
    ]) {
      assert.throws(
        () =>
          parseDocumentQualityManifest(
            {
              ...activeWindowManifest,
              selection: { ...selection, ...updates },
            },
            revision,
          ),
        pattern,
      );
    }

    const { maxFiles, ...withoutMaxFiles } = selection;
    assert.throws(
      () =>
        parseDocumentQualityManifest(
          {
            ...activeWindowManifest,
            selection: withoutMaxFiles,
          },
          revision,
        ),
      /maxFiles must be a positive safe integer/u,
    );
    assert.throws(
      () =>
        parseDocumentQualityManifest(
          {
            ...activeWindowManifest,
            selection: { mode: "all", maxFiles },
          },
          revision,
        ),
      /unsupported fields: maxFiles/u,
    );

    const { changedLines, ...withoutChangedLines } = secondChange;
    for (const { change, pattern } of [
      {
        change: withoutChangedLines,
        pattern: /changedLines must be a positive safe integer/u,
      },
      {
        change: { ...secondChange, changedLines: 0 },
        pattern: /changedLines must be a positive safe integer/u,
      },
      {
        change: { ...secondChange, changedLines: 1 },
        pattern:
          /changedLines cannot be less than its changed file or commit count/u,
      },
      {
        change: { ...secondChange, lines: changedLines },
        pattern: /unsupported fields: lines/u,
      },
    ]) {
      assert.throws(
        () =>
          parseDocumentQualityManifest(
            {
              ...activeWindowManifest,
              targetChanges: [firstChange, change],
            },
            revision,
          ),
        pattern,
      );
    }
  });

  it("rejects mismatched revision or scope, invalid selections, targetChanges mismatches, and malformed timestamps", () => {
    const [firstChange, secondChange] = activeWindowManifest.targetChanges;
    assert.ok(firstChange !== undefined && secondChange !== undefined);
    const [firstCommit] = firstChange.commits;
    assert.ok(firstCommit !== undefined);

    assert.throws(
      () => parseDocumentQualityManifest(activeWindowManifest, "b".repeat(40)),
      /does not match the workflow subject/u,
    );

    const invalidCases: Array<{ candidate: unknown; pattern: RegExp }> = [
      {
        candidate: {
          ...activeWindowManifest,
          scope: "evergreen-knowledge",
        },
        pattern: /manifest scope must be document-quality/u,
      },
      {
        candidate: {
          revision,
          reviewTargetIds: [],
          scope: "document-quality",
          targetCatalog,
        },
        pattern: /manifest selection must be an object/u,
      },
      {
        candidate: {
          revision,
          reviewTargetIds: [],
          scope: "document-quality",
          selection: { mode: "all" },
          targetCatalog,
        },
        pattern: /review target ids must be a non-empty array/u,
      },
      {
        candidate: {
          revision,
          reviewTargetIds: targetCatalog.map((target) => target.id),
          scope: "document-quality",
          selection: { mode: "all" },
          targetCatalog,
          targetChanges: [],
        },
        pattern: /unsupported fields: targetChanges/u,
      },
      {
        candidate: {
          ...activeWindowManifest,
          selection: {
            ...activeWindowManifest.selection,
            sinceDays: 0,
          },
        },
        pattern: /sinceDays must be a positive safe integer/u,
      },
      {
        candidate: {
          ...activeWindowManifest,
          selection: {
            ...activeWindowManifest.selection,
            windowStart: "2026-02-30T12:00:00Z",
          },
        },
        pattern: /windowStart must be a valid ISO-8601 timestamp/u,
      },
      {
        candidate: {
          ...activeWindowManifest,
          selection: {
            ...activeWindowManifest.selection,
            windowStart: "2026-12-19T12:00:00Z",
            windowEnd: "2026-12-19T12:00:00Z",
          },
        },
        pattern: /windowStart must precede windowEnd/u,
      },
      {
        candidate: {
          ...activeWindowManifest,
          selection: {
            admittedFileCount: 2,
            baseRef: "main",
            baseRevision: "not-a-sha",
            basis: "base-ref",
            maxFiles: 10,
            mode: "changed",
            selectedFileCount: 2,
          },
        },
        pattern: /baseRevision must be a lowercase 40-character Git SHA/u,
      },
      {
        candidate: {
          ...activeWindowManifest,
          reviewTargetIds: ["skills/a/SKILL.md", "README.md"],
          targetChanges: [secondChange, firstChange],
        },
        pattern: /must follow target catalog order/u,
      },
      {
        candidate: {
          ...activeWindowManifest,
          targetChanges: [firstChange],
        },
        pattern: /targetChanges must match reviewTargetIds one-to-one/u,
      },
      {
        candidate: {
          ...activeWindowManifest,
          targetChanges: [
            {
              ...firstChange,
              changedFiles: ["knowledge/a.md"],
            },
            secondChange,
          ],
        },
        pattern: /not owned by that target/u,
      },
      {
        candidate: {
          ...activeWindowManifest,
          targetChanges: [
            {
              ...firstChange,
              commitCount: 1,
              commits: [
                firstCommit,
                {
                  committedAt: "2026-12-17T10:00:00Z",
                  sha: "3".repeat(40),
                  subject: "docs: second commit",
                },
              ],
            },
            secondChange,
          ],
        },
        pattern: /commitCount cannot be less than commits length/u,
      },
      {
        candidate: {
          ...activeWindowManifest,
          targetChanges: [
            {
              ...firstChange,
              commitCount: 2,
              commits: [firstCommit, firstCommit],
            },
            secondChange,
          ],
        },
        pattern: /duplicates commit/u,
      },
      {
        candidate: {
          ...activeWindowManifest,
          targetChanges: [
            {
              ...firstChange,
              commits: [
                {
                  committedAt: "2026-12-18 10:00:00",
                  sha: "1".repeat(40),
                  subject: "docs: missing offset",
                },
              ],
            },
            secondChange,
          ],
        },
        pattern: /committedAt must be a valid ISO-8601 timestamp/u,
      },
      {
        candidate: {
          ...activeWindowManifest,
          targetCatalog: [
            {
              files: ["README.md", "OTHER.md"],
              id: "README.md",
              kind: "documentation",
            },
            ...targetCatalog.slice(1),
          ],
        },
        pattern: /Documentation target 'README\.md' must own exactly its file/u,
      },
    ];

    for (const { candidate, pattern } of invalidCases) {
      assert.throws(
        () => parseDocumentQualityManifest(candidate, revision),
        pattern,
      );
    }
  });

  it("validates positive safe integers and strict ISO-8601 instants with offsets", () => {
    assert.equal(parsePositiveSafeInteger(1, "count"), 1);
    assert.equal(parsePositiveSafeInteger(8, "sinceDays"), 8);
    for (const badInt of [
      0,
      -1,
      1.5,
      Number.NaN,
      Number.MAX_SAFE_INTEGER + 1,
      "8",
    ]) {
      assert.throws(
        () => parsePositiveSafeInteger(badInt, "count"),
        /positive safe integer/u,
      );
    }

    assert.equal(
      parseIsoInstantEpochMs("2026-12-19T12:00:00Z"),
      Date.UTC(2026, 11, 19, 12, 0, 0, 0),
    );
    assert.equal(
      parseIsoInstantEpochMs("2026-12-19T20:00:00+08:00"),
      Date.UTC(2026, 11, 19, 12, 0, 0, 0),
    );
    assert.equal(
      parseIsoInstantEpochMs("2024-02-29T00:00:00.5Z"),
      Date.UTC(2024, 1, 29, 0, 0, 0, 500),
    );

    for (const badInstant of [
      "-000711-08-06T12:00:00Z",
      "2026-02-29T12:00:00Z",
      "2026-02-30T12:00:00Z",
      "2026-12-19T12:00:00",
      "2026-12-19 12:00:00Z",
      "2026-12-19T12:00:00+24:00",
      "2026-12-19T12:00:00+08:60",
      "2026-13-01T00:00:00Z",
    ]) {
      assert.equal(parseIsoInstantEpochMs(badInstant), undefined);
      assert.throws(
        () => parseIsoInstant(badInstant, "timestamp"),
        /valid ISO-8601 timestamp with UTC offset/u,
      );
    }
  });
});

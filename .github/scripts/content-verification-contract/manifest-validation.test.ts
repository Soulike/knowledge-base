import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { VerificationManifest } from "./manifest.ts";
import { parseVerificationManifest } from "./manifest-validation.ts";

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
] satisfies VerificationManifest["targetCatalog"];
const manifests = {
  "document-quality": {
    revision,
    reviewTargetIds: ["README.md", "skills/a/SKILL.md"],
    scope: "document-quality",
    selection: {
      basis: "since-days",
      mode: "changed",
      sinceDays: 8,
      windowEnd: "2026-12-19T12:00:00Z",
      windowStart: "2026-12-11T12:00:00Z",
    },
    targetCatalog,
    targetChanges: [
      {
        changedFiles: ["README.md"],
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
  },
  "evergreen-knowledge": {
    revision,
    reviewTargetIds: ["knowledge/b.md"],
    scope: "evergreen-knowledge",
    targetCatalog,
  },
  "maintained-agent-content": {
    revision,
    reviewTargetIds: ["skills/a/SKILL.md", "references/agents/shared.md"],
    scope: "maintained-agent-content",
    targetCatalog,
  },
  "time-sensitive-knowledge": {
    revision,
    reviewTargetIds: ["knowledge/a.md"],
    scope: "time-sensitive-knowledge",
    targetCatalog,
  },
} satisfies Record<string, VerificationManifest>;

describe("parseVerificationManifest", () => {
  it("authenticates every manifest scope, revision, catalog, and review subset", () => {
    for (const candidate of Object.values(manifests)) {
      assert.deepEqual(
        parseVerificationManifest(candidate, revision, candidate.scope),
        candidate,
      );
      assert.throws(
        () =>
          parseVerificationManifest(candidate, "b".repeat(40), candidate.scope),
        /Content verification manifest/u,
      );
      assert.throws(
        () =>
          parseVerificationManifest(
            candidate,
            revision,
            candidate.scope === "time-sensitive-knowledge"
              ? "evergreen-knowledge"
              : "time-sensitive-knowledge",
          ),
        /Content verification manifest/u,
      );
    }
  });

  it("rejects duplicate catalog identities and an incomplete review subset", () => {
    const manifest = manifests["time-sensitive-knowledge"];
    assert.throws(
      () =>
        parseVerificationManifest(
          {
            ...manifest,
            targetCatalog: [
              manifest.targetCatalog[0],
              manifest.targetCatalog[0],
            ],
          },
          revision,
          manifest.scope,
        ),
      /Content verification manifest/u,
    );
    assert.throws(
      () =>
        parseVerificationManifest(
          { ...manifest, reviewTargetIds: ["knowledge/b.md"] },
          revision,
          manifest.scope,
        ),
      /Content verification manifest/u,
    );
  });

  it("keeps documentation targets out of maintained-agent-content and rejects empty full-catalog subsets", () => {
    const maintained = manifests["maintained-agent-content"];
    assert.throws(
      () =>
        parseVerificationManifest(
          {
            ...maintained,
            reviewTargetIds: [
              "README.md",
              "skills/a/SKILL.md",
              "references/agents/shared.md",
            ],
          },
          revision,
          "maintained-agent-content",
        ),
      /Content verification manifest/u,
    );

    for (const scope of [
      "time-sensitive-knowledge",
      "evergreen-knowledge",
      "maintained-agent-content",
    ] as const) {
      assert.throws(
        () =>
          parseVerificationManifest(
            { ...manifests[scope], reviewTargetIds: [] },
            revision,
            scope,
          ),
        /Content verification manifest/u,
      );
      assert.throws(
        () =>
          parseVerificationManifest(
            { ...manifests[scope], selection: { mode: "all" } },
            revision,
            scope,
          ),
        /Content verification manifest/u,
      );
    }
  });

  it("accepts quiet empty windows, base-ref ranges, and full-catalog sweeps for document-quality", () => {
    const quietWindow: VerificationManifest = {
      revision,
      reviewTargetIds: [],
      scope: "document-quality",
      selection: {
        basis: "since-days",
        mode: "changed",
        sinceDays: 8,
        windowEnd: "2026-12-19T12:00:00Z",
        windowStart: "2026-12-11T12:00:00Z",
      },
      targetCatalog,
      targetChanges: [],
    };
    const baseRefRange: VerificationManifest = {
      revision,
      reviewTargetIds: ["README.md"],
      scope: "document-quality",
      selection: {
        baseRef: "origin/main~3",
        baseRevision: "c".repeat(40),
        basis: "base-ref",
        mode: "changed",
      },
      targetCatalog,
      targetChanges: [
        {
          changedFiles: ["README.md"],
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
    const fullSweep: VerificationManifest = {
      revision,
      reviewTargetIds: targetCatalog.map((target) => target.id),
      scope: "document-quality",
      selection: { mode: "all" },
      targetCatalog,
    };

    for (const candidate of [quietWindow, baseRefRange, fullSweep]) {
      assert.deepEqual(
        parseVerificationManifest(candidate, revision, "document-quality"),
        candidate,
      );
    }
  });

  it("rejects invalid document-quality selections, target change mismatches, and malformed timestamps", () => {
    const valid = manifests["document-quality"];
    const [firstChange, secondChange] = valid.targetChanges;
    assert.ok(firstChange !== undefined && secondChange !== undefined);
    const [firstCommit] = firstChange.commits;
    assert.ok(firstCommit !== undefined);
    const invalidCases: Array<{ candidate: unknown; pattern: RegExp }> = [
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
          ...valid,
          selection: {
            ...valid.selection,
            sinceDays: 0,
          },
        },
        pattern: /sinceDays must be a positive safe integer/u,
      },
      {
        candidate: {
          ...valid,
          selection: {
            ...valid.selection,
            windowStart: "2026-02-30T12:00:00Z",
          },
        },
        pattern: /windowStart must be a valid ISO-8601 timestamp/u,
      },
      {
        candidate: {
          ...valid,
          selection: {
            ...valid.selection,
            windowStart: "2026-12-19T12:00:00Z",
            windowEnd: "2026-12-19T12:00:00Z",
          },
        },
        pattern: /windowStart must precede windowEnd/u,
      },
      {
        candidate: {
          ...valid,
          selection: {
            baseRef: "main",
            baseRevision: "not-a-sha",
            basis: "base-ref",
            mode: "changed",
          },
        },
        pattern: /baseRevision must be a lowercase 40-character Git SHA/u,
      },
      {
        candidate: {
          ...valid,
          reviewTargetIds: ["skills/a/SKILL.md", "README.md"],
          targetChanges: [secondChange, firstChange],
        },
        pattern: /must follow target catalog order/u,
      },
      {
        candidate: {
          ...valid,
          targetChanges: [firstChange],
        },
        pattern: /targetChanges must match reviewTargetIds one-to-one/u,
      },
      {
        candidate: {
          ...valid,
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
          ...valid,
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
          ...valid,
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
          ...valid,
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
        () =>
          parseVerificationManifest(candidate, revision, "document-quality"),
        pattern,
      );
    }
  });
});

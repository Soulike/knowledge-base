import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  parseContentVerificationManifest,
  selectContentVerificationTargets,
  type ContentVerificationManifest,
} from "./manifest-validation.ts";
import {
  contentVerificationTargetBucket,
  getContentVerificationPublicationMetadata,
  parseContentVerificationScope,
  type ContentVerificationBatch,
} from "./scope.ts";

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
] satisfies ContentVerificationManifest["targetCatalog"];

const manifests = {
  "evergreen-knowledge": {
    batch: { mode: "all" },
    revision,
    reviewTargetIds: ["knowledge/b.md"],
    scope: "evergreen-knowledge",
    targetCatalog,
  },
  "maintained-agent-content": {
    batch: { mode: "all" },
    revision,
    reviewTargetIds: ["skills/a/SKILL.md", "references/agents/shared.md"],
    scope: "maintained-agent-content",
    targetCatalog,
  },
  "time-sensitive-knowledge": {
    batch: { mode: "all" },
    revision,
    reviewTargetIds: ["knowledge/a.md"],
    scope: "time-sensitive-knowledge",
    targetCatalog,
  },
} satisfies Record<string, ContentVerificationManifest>;

describe("content-verification scope and manifest validation", () => {
  it("parses only the three category scopes and supplies publication metadata", () => {
    assert.equal(
      parseContentVerificationScope("time-sensitive-knowledge"),
      "time-sensitive-knowledge",
    );
    assert.equal(
      parseContentVerificationScope("evergreen-knowledge"),
      "evergreen-knowledge",
    );
    assert.equal(
      parseContentVerificationScope("maintained-agent-content"),
      "maintained-agent-content",
    );
    assert.throws(
      () => parseContentVerificationScope("document-quality"),
      /Content verification scope must be one of/u,
    );
    assert.deepEqual(
      getContentVerificationPublicationMetadata("time-sensitive-knowledge"),
      {
        allowedClassifications: [
          "modification-required",
          "verification-inconclusive",
        ],
        heading: "Content verification finding",
        scopeName: "time-sensitive Knowledge",
        workflow: "verify-time-sensitive-knowledge",
      },
    );
    assert.deepEqual(
      getContentVerificationPublicationMetadata("evergreen-knowledge"),
      {
        allowedClassifications: [
          "modification-required",
          "verification-inconclusive",
        ],
        heading: "Content verification finding",
        scopeName: "evergreen Knowledge",
        workflow: "verify-evergreen-knowledge",
      },
    );
    assert.deepEqual(
      getContentVerificationPublicationMetadata("maintained-agent-content"),
      {
        allowedClassifications: [
          "modification-required",
          "verification-inconclusive",
        ],
        heading: "Content verification finding",
        scopeName: "maintained Agent content",
        workflow: "verify-maintained-agent-content",
      },
    );
  });

  it("authenticates every full-catalog manifest scope, revision, catalog, and review subset", () => {
    for (const candidate of Object.values(manifests)) {
      assert.deepEqual(
        parseContentVerificationManifest(candidate, revision, candidate.scope),
        candidate,
      );
      assert.throws(
        () =>
          parseContentVerificationManifest(
            candidate,
            "b".repeat(40),
            candidate.scope,
          ),
        /Content verification manifest/u,
      );
      assert.throws(
        () =>
          parseContentVerificationManifest(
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

  it("rejects duplicate catalog identities, incomplete subsets, empty review lists, extra keys, and documentation leakage", () => {
    const timeSensitive = manifests["time-sensitive-knowledge"];
    assert.throws(
      () =>
        parseContentVerificationManifest(
          {
            ...timeSensitive,
            targetCatalog: [
              timeSensitive.targetCatalog[0],
              timeSensitive.targetCatalog[0],
            ],
          },
          revision,
          "time-sensitive-knowledge",
        ),
      /Content verification manifest/u,
    );
    assert.throws(
      () =>
        parseContentVerificationManifest(
          { ...timeSensitive, reviewTargetIds: ["knowledge/b.md"] },
          revision,
          "time-sensitive-knowledge",
        ),
      /Content verification manifest/u,
    );

    const maintained = manifests["maintained-agent-content"];
    assert.throws(
      () =>
        parseContentVerificationManifest(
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
          parseContentVerificationManifest(
            { ...manifests[scope], reviewTargetIds: [] },
            revision,
            scope,
          ),
        /manifest review target ids do not match the selected scope batch/u,
      );
      assert.throws(
        () =>
          parseContentVerificationManifest(
            { ...manifests[scope], selection: { mode: "all" } },
            revision,
            scope,
          ),
        /unsupported fields: selection/u,
      );
    }
  });

  it("authenticates each batch variant and rejects contradictory or malformed metadata", () => {
    const timeSensitive = manifests["time-sensitive-knowledge"];
    const autoBatch = {
      mode: "bucket",
      bucketCount: 2,
      bucketIndex: 1,
      selectedBy: "auto",
      resolvedAt: "2028-02-03T00:00:00.000Z",
    } as const;
    const candidate = { ...timeSensitive, batch: autoBatch };
    assert.deepEqual(
      parseContentVerificationManifest(candidate, revision, candidate.scope),
      candidate,
    );

    const manualNonEmpty = {
      ...timeSensitive,
      batch: {
        mode: "bucket",
        bucketCount: 2,
        bucketIndex: 1,
        selectedBy: "manual",
      } as const,
      reviewTargetIds: ["knowledge/a.md"],
    };
    assert.deepEqual(
      parseContentVerificationManifest(
        manualNonEmpty,
        revision,
        manualNonEmpty.scope,
      ),
      manualNonEmpty,
    );

    const manualEmpty = {
      ...timeSensitive,
      batch: {
        mode: "bucket",
        bucketCount: 2,
        bucketIndex: 2,
        selectedBy: "manual",
      } as const,
      reviewTargetIds: [],
    };
    assert.deepEqual(
      parseContentVerificationManifest(
        manualEmpty,
        revision,
        manualEmpty.scope,
      ),
      manualEmpty,
    );

    for (const [batch, diagnostic] of [
      [{ mode: "all", bucketIndex: 1 }, /unsupported fields: bucketIndex/u],
      [{ ...autoBatch, bucketCount: 3 }, /batch bucketCount must be 2/u],
      [
        { ...autoBatch, bucketIndex: "1" },
        /batch bucketIndex must be an integer/u,
      ],
      [{ ...autoBatch, bucketIndex: 2 }, /does not match its UTC resolvedAt/u],
      [
        { ...autoBatch, selectedBy: "manual" },
        /unsupported fields: resolvedAt/u,
      ],
      [{ ...autoBatch, selectedBy: "schedule" }, /batch selectedBy must be/u],
      [
        { ...autoBatch, resolvedAt: undefined },
        /valid ISO-8601 UTC timestamp/u,
      ],
      [
        { ...autoBatch, resolvedAt: "2027-02-29T00:00:00Z" },
        /valid ISO-8601 UTC timestamp/u,
      ],
      [
        { ...autoBatch, resolvedAt: "2028-02-03T00:00:00" },
        /valid ISO-8601 UTC timestamp/u,
      ],
    ] as const) {
      assert.throws(
        () =>
          parseContentVerificationManifest(
            { ...candidate, batch },
            revision,
            candidate.scope,
          ),
        diagnostic,
      );
    }
  });

  it("validates batch policy and empty scopes in selectContentVerificationTargets", () => {
    assert.deepEqual(
      selectContentVerificationTargets(
        "time-sensitive-knowledge",
        targetCatalog,
        {
          mode: "bucket",
          bucketCount: 2,
          bucketIndex: 1,
          selectedBy: "manual",
        },
      ).map((target) => target.id),
      ["knowledge/a.md"],
    );
    assert.deepEqual(
      selectContentVerificationTargets(
        "time-sensitive-knowledge",
        targetCatalog,
        {
          mode: "bucket",
          bucketCount: 2,
          bucketIndex: 2,
          selectedBy: "manual",
        },
      ),
      [],
    );

    const invalidBatches: ReadonlyArray<[ContentVerificationBatch, RegExp]> = [
      [
        {
          mode: "bucket",
          bucketCount: 3,
          bucketIndex: 1,
          selectedBy: "manual",
        },
        /batch bucketCount must be 2 for scope 'time-sensitive-knowledge'/u,
      ],
      [
        {
          mode: "bucket",
          bucketCount: 2,
          bucketIndex: 0,
          selectedBy: "manual",
        },
        /batch bucketIndex must be an integer from 1 to 2/u,
      ],
      [
        {
          mode: "bucket",
          bucketCount: 2,
          bucketIndex: 3,
          selectedBy: "manual",
        },
        /batch bucketIndex must be an integer from 1 to 2/u,
      ],
      [
        {
          mode: "bucket",
          bucketCount: 2,
          bucketIndex: 2,
          selectedBy: "auto",
          resolvedAt: "2028-02-03T00:00:00.000Z",
        },
        /does not match its UTC resolvedAt/u,
      ],
    ];
    for (const [batch, diagnostic] of invalidBatches) {
      assert.throws(
        () =>
          selectContentVerificationTargets(
            "time-sensitive-knowledge",
            targetCatalog,
            batch,
          ),
        diagnostic,
      );
    }

    assert.throws(
      () =>
        selectContentVerificationTargets("maintained-agent-content", [
          { files: ["README.md"], id: "README.md", kind: "documentation" },
        ]),
      {
        message:
          /^Content verification manifest: scope 'maintained-agent-content' did not discover any targets\.$/u,
      },
    );
  });

  it("rejects non-positive or non-safe-integer bucketCount in contentVerificationTargetBucket", () => {
    const validBucket = contentVerificationTargetBucket("knowledge/a.md", 2);
    assert.ok(validBucket === 1 || validBucket === 2);

    for (const invalidBucketCount of [
      0,
      -1,
      1.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.MAX_SAFE_INTEGER + 1,
    ]) {
      assert.throws(
        () =>
          contentVerificationTargetBucket("knowledge/a.md", invalidBucketCount),
        {
          name: "RangeError",
          message: /bucketCount must be a positive safe integer/u,
        },
      );
    }
  });
});

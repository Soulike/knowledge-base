import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  parseContentVerificationManifest,
  type ContentVerificationManifest,
} from "./manifest-validation.ts";
import {
  getContentVerificationPublicationMetadata,
  parseContentVerificationScope,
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
        /manifest review target ids must be a non-empty array/u,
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
});

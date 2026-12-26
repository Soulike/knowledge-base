import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createContentVerificationManifest } from "./manifest.ts";
import {
  parseContentVerificationManifest,
  selectContentVerificationTargets,
} from "./manifest-validation.ts";

const catalog = `# Knowledge catalog

## Documents

| File Path | Knowledge Type |
| --- | --- |
| [knowledge/a.md](a.md) | time-sensitive |
| [knowledge/b.md](b.md) | evergreen |
`;

describe("content-verification manifest creation", () => {
  it("derives stable manifests for all three category scopes while isolating documentation targets", () => {
    const revision = "a".repeat(40);
    const tracked = [
      "README.md",
      "AGENTS.md",
      ".agents/skills/check/SKILL.md",
      ".agents/skills/check/references/detail.md",
      "knowledge-base/plugins/knowledge-base/knowledge/b.md",
      "knowledge-base/plugins/knowledge-base/knowledge/a.md",
      "knowledge-base/plugins/knowledge-base/knowledge/index.md",
    ];
    const catalogs = {
      "knowledge-base/plugins/knowledge-base/knowledge/index.md": catalog,
    };

    const expectedCatalog = [
      {
        files: [
          ".agents/skills/check/SKILL.md",
          ".agents/skills/check/references/detail.md",
        ],
        id: ".agents/skills/check/SKILL.md",
        kind: "skill",
      },
      { files: ["AGENTS.md"], id: "AGENTS.md", kind: "agent-content" },
      {
        files: ["knowledge-base/plugins/knowledge-base/knowledge/a.md"],
        id: "knowledge-base/plugins/knowledge-base/knowledge/a.md",
        kind: "knowledge",
        knowledgeType: "time-sensitive",
      },
      {
        files: ["knowledge-base/plugins/knowledge-base/knowledge/b.md"],
        id: "knowledge-base/plugins/knowledge-base/knowledge/b.md",
        kind: "knowledge",
        knowledgeType: "evergreen",
      },
      { files: ["README.md"], id: "README.md", kind: "documentation" },
    ];

    assert.deepEqual(
      createContentVerificationManifest({
        batch: { mode: "all" },
        scope: "time-sensitive-knowledge",
        revision,
        trackedPaths: tracked,
        catalogs,
      }),
      {
        batch: { mode: "all" },
        revision,
        reviewTargetIds: [
          "knowledge-base/plugins/knowledge-base/knowledge/a.md",
        ],
        scope: "time-sensitive-knowledge",
        targetCatalog: expectedCatalog,
      },
    );
    assert.deepEqual(
      createContentVerificationManifest({
        batch: { mode: "all" },
        scope: "evergreen-knowledge",
        revision,
        trackedPaths: tracked,
        catalogs,
      }),
      {
        batch: { mode: "all" },
        revision,
        reviewTargetIds: [
          "knowledge-base/plugins/knowledge-base/knowledge/b.md",
        ],
        scope: "evergreen-knowledge",
        targetCatalog: expectedCatalog,
      },
    );
    assert.deepEqual(
      createContentVerificationManifest({
        batch: { mode: "all" },
        scope: "maintained-agent-content",
        revision,
        trackedPaths: tracked,
        catalogs,
      }),
      {
        batch: { mode: "all" },
        revision,
        reviewTargetIds: [".agents/skills/check/SKILL.md", "AGENTS.md"],
        scope: "maintained-agent-content",
        targetCatalog: expectedCatalog,
      },
    );
  });

  it("rejects mutable revisions and scopes that discover zero targets", () => {
    const tracked = [
      "knowledge-base/plugins/knowledge-base/knowledge/index.md",
      "knowledge-base/plugins/knowledge-base/knowledge/a.md",
      "knowledge-base/plugins/knowledge-base/knowledge/b.md",
    ];
    const catalogs = {
      "knowledge-base/plugins/knowledge-base/knowledge/index.md": catalog,
    };

    assert.throws(
      () =>
        createContentVerificationManifest({
          batch: { mode: "all" },
          scope: "time-sensitive-knowledge",
          revision: "main",
          trackedPaths: tracked,
          catalogs,
        }),
      /lowercase 40-character Git SHA/u,
    );
    assert.throws(
      () =>
        selectContentVerificationTargets("maintained-agent-content", [
          { files: ["README.md"], id: "README.md", kind: "documentation" },
        ]),
      /did not discover any targets/u,
    );
  });

  it("derives valid multi-plugin and Skill-only plugin manifests across every category scope", () => {
    const revision = "b".repeat(40);
    const secondCatalog = `# Knowledge catalog

## Documents

| File Path | Knowledge Type |
| --- | --- |
| [knowledge/c.md](c.md) | evergreen |
| [knowledge/d.md](d.md) | time-sensitive |
`;
    const tracked = [
      "knowledge-base/plugins/knowledge-base/knowledge/index.md",
      "knowledge-base/plugins/knowledge-base/knowledge/a.md",
      "knowledge-base/plugins/knowledge-base/knowledge/b.md",
      "knowledge-base/plugins/knowledge-base/references/shared.md",
      "knowledge-base/plugins/knowledge-base/skills/handbook-base/SKILL.md",
      "knowledge-base/plugins/codex/knowledge/index.md",
      "knowledge-base/plugins/codex/knowledge/c.md",
      "knowledge-base/plugins/codex/knowledge/d.md",
      "knowledge-base/plugins/codex/references/codex.md",
      "knowledge-base/plugins/codex/skills/handbook-codex/SKILL.md",
      "knowledge-base/plugins/utilities/README.md",
      "knowledge-base/plugins/utilities/skills/workflow-retry/SKILL.md",
    ];
    const catalogs = {
      "knowledge-base/plugins/knowledge-base/knowledge/index.md": catalog,
      "knowledge-base/plugins/codex/knowledge/index.md": secondCatalog,
    };

    const timeSensitive = createContentVerificationManifest({
      batch: { mode: "all" },
      scope: "time-sensitive-knowledge",
      revision,
      trackedPaths: tracked,
      catalogs,
    });
    assert.deepEqual(timeSensitive.reviewTargetIds, [
      "knowledge-base/plugins/codex/knowledge/d.md",
      "knowledge-base/plugins/knowledge-base/knowledge/a.md",
    ]);
    assert.deepEqual(
      parseContentVerificationManifest(
        timeSensitive,
        revision,
        "time-sensitive-knowledge",
      ),
      timeSensitive,
    );

    const evergreen = createContentVerificationManifest({
      batch: { mode: "all" },
      scope: "evergreen-knowledge",
      revision,
      trackedPaths: tracked,
      catalogs,
    });
    assert.deepEqual(evergreen.reviewTargetIds, [
      "knowledge-base/plugins/codex/knowledge/c.md",
      "knowledge-base/plugins/knowledge-base/knowledge/b.md",
    ]);
    assert.deepEqual(
      parseContentVerificationManifest(
        evergreen,
        revision,
        "evergreen-knowledge",
      ),
      evergreen,
    );

    const maintained = createContentVerificationManifest({
      batch: { mode: "all" },
      scope: "maintained-agent-content",
      revision,
      trackedPaths: tracked,
      catalogs,
    });
    assert.deepEqual(maintained.reviewTargetIds, [
      "knowledge-base/plugins/codex/references/codex.md",
      "knowledge-base/plugins/codex/skills/handbook-codex/SKILL.md",
      "knowledge-base/plugins/knowledge-base/references/shared.md",
      "knowledge-base/plugins/knowledge-base/skills/handbook-base/SKILL.md",
      "knowledge-base/plugins/utilities/skills/workflow-retry/SKILL.md",
    ]);
    assert.deepEqual(
      parseContentVerificationManifest(
        maintained,
        revision,
        "maintained-agent-content",
      ),
      maintained,
    );
  });
});

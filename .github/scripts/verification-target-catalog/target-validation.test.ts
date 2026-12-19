import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  parseJsonObject,
  parseNonEmptyExactReviewTargetIds,
  parseNonEmptyString,
  parseRevision,
  parseSha,
  parseTarget,
  parseTargetCatalog,
  requireExactKeys,
} from "./target-validation.ts";

describe("verification target validation primitives", () => {
  it("parses valid target catalogs across all five target kinds", () => {
    const catalog = [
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
        files: ["references/shared.md"],
        id: "references/shared.md",
        kind: "shared-reference",
      },
      {
        files: ["AGENTS.md"],
        id: "AGENTS.md",
        kind: "agent-content",
      },
      {
        files: [
          ".github/scripts/ai-review/prompts/review.md",
          ".github/scripts/ai-review/prompts/skills.md",
        ],
        id: ".github/scripts/ai-review/prompts",
        kind: "agent-content",
      },
    ];

    assert.deepEqual(parseTargetCatalog(catalog), catalog);
  });

  it("rejects malformed targets, duplicate ids, overlapping files, and invalid kinds", () => {
    assert.throws(
      () => parseTargetCatalog([]),
      /target catalog must be a non-empty array/u,
    );
    assert.throws(
      () =>
        parseTargetCatalog([
          { files: ["README.md"], id: "README.md", kind: "documentation" },
          { files: ["README.md"], id: "README.md", kind: "documentation" },
        ]),
      /is duplicated/u,
    );
    assert.throws(
      () =>
        parseTargetCatalog([
          { files: ["README.md"], id: "README.md", kind: "documentation" },
          {
            files: ["skills/a/SKILL.md", "README.md"],
            id: "skills/a/SKILL.md",
            kind: "skill",
          },
        ]),
      /belongs to multiple targets/u,
    );

    const invalidTargets: Array<{ candidate: unknown; pattern: RegExp }> = [
      {
        candidate: {
          files: ["README.md", "OTHER.md"],
          id: "README.md",
          kind: "documentation",
        },
        pattern: /Documentation target 'README\.md' must own exactly its file/u,
      },
      {
        candidate: {
          files: ["README.md"],
          id: "README.md",
          kind: "documentation",
          knowledgeType: "evergreen",
        },
        pattern: /has Knowledge Type without Knowledge kind/u,
      },
      {
        candidate: {
          files: ["knowledge/a.md"],
          id: "knowledge/a.md",
          kind: "knowledge",
          knowledgeType: "invalid",
        },
        pattern: /must own exactly its Knowledge leaf/u,
      },
      {
        candidate: {
          files: ["skills/a/references/detail.md", "skills/a/SKILL.md"],
          id: "skills/a/SKILL.md",
          kind: "skill",
        },
        pattern: /must begin with its SKILL\.md entrypoint/u,
      },
      {
        candidate: {
          files: ["references/a.md", "references/b.md"],
          id: "references/a.md",
          kind: "shared-reference",
        },
        pattern: /must own exactly its file/u,
      },
      {
        candidate: {
          files: ["other/a.md"],
          id: "prompts",
          kind: "agent-content",
        },
        pattern: /must own its instruction or prompt bundle/u,
      },
      {
        candidate: {
          files: ["a.md"],
          id: "a.md",
          kind: "unknown",
        },
        pattern: /has an unsupported kind/u,
      },
      {
        candidate: {
          extra: true,
          files: ["README.md"],
          id: "README.md",
          kind: "documentation",
        },
        pattern: /unsupported fields: extra/u,
      },
    ];

    for (const { candidate, pattern } of invalidTargets) {
      assert.throws(
        () => parseTarget(candidate, new Set(), new Set()),
        pattern,
      );
    }
  });

  it("validates revisions, SHAs, exact keys, and exact review subsets", () => {
    const validSha = "a".repeat(40);
    assert.equal(parseSha(validSha, "commit sha"), validSha);
    assert.equal(parseRevision(validSha), validSha);
    assert.equal(parseRevision(validSha, validSha), validSha);

    assert.throws(
      () => parseSha("A".repeat(40), "commit sha"),
      /lowercase 40-character Git SHA/u,
    );
    assert.throws(
      () => parseRevision("main"),
      /lowercase 40-character Git SHA/u,
    );
    assert.throws(
      () => parseRevision(validSha, "b".repeat(40)),
      /does not match the workflow subject/u,
    );

    assert.deepEqual(parseJsonObject({ a: 1 }, "record"), { a: 1 });
    for (const badObj of [null, [], "text", 42]) {
      assert.throws(
        () => parseJsonObject(badObj, "record"),
        /must be an object/u,
      );
    }
    assert.equal(parseNonEmptyString("ok", "field"), "ok");
    for (const badStr of ["", "   ", 123, null]) {
      assert.throws(
        () => parseNonEmptyString(badStr, "field"),
        /must be a non-empty string/u,
      );
    }

    assert.doesNotThrow(() =>
      requireExactKeys({ a: 1, b: 2 }, ["a", "b", "c"], "record"),
    );
    assert.throws(
      () => requireExactKeys({ a: 1, extra: 2 }, ["a"], "record"),
      /unsupported fields: extra/u,
    );

    assert.deepEqual(
      parseNonEmptyExactReviewTargetIds(["a", "b"], ["a", "b"]),
      ["a", "b"],
    );
    for (const badIds of [[], ["a"], ["b", "a"], ["a", "a"], ["a", "c"]]) {
      assert.throws(
        () => parseNonEmptyExactReviewTargetIds(badIds, ["a", "b"]),
        /Verification manifest/u,
      );
    }
  });
});

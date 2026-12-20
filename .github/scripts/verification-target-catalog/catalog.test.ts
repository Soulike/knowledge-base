import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { discoverVerificationTargetCatalog } from "./catalog.ts";

const catalog = `# Knowledge catalog

## Documents

| File Path | Knowledge Type |
| --- | --- |
| [knowledge/a.md](a.md) | time-sensitive |
| [knowledge/b.md](b.md) | evergreen |
`;

describe("discoverVerificationTargetCatalog", () => {
  it("discovers Knowledge, Skills, shared references, agent content, and live READMEs once in canonical order", () => {
    const tracked = [
      ".agents/references/authoring.md",
      ".agents/skills/add/references/local.md",
      ".agents/skills/add/SKILL.md",
      ".agents/skills/add/tests/local/case.md",
      ".github/scripts/ai-review/prompts/review.md",
      ".github/scripts/ai-review/prompts/skills.md",
      ".github/workflows/README.md",
      ".github/workflows/verify-maintained-agent-content.md",
      ".github/workflows/shared/content-verification.md",
      ".github/workflows/shared/agentic-runtime.md",
      "AGENTS.md",
      "GLOSSARY.md",
      "GLOSSARY-MAP.md",
      "README.md",
      "docs/README.md",
      "docs/adr/0001-use-gh-aw-for-agentic-github-workflows.md",
      "docs/agents/domain.md",
      "knowledge-base/AGENTS.md",
      "knowledge-base/GLOSSARY.md",
      "knowledge-base/README.md",
      "knowledge-base/docs/agents/domain.md",
      "knowledge-base/docs/research/workflow-handbook-skill-discovery.md",
      "knowledge-base/plugins/knowledge-base/README.md",
      "knowledge-base/plugins/knowledge-base/knowledge/a.md",
      "knowledge-base/plugins/knowledge-base/knowledge/b.md",
      "knowledge-base/plugins/knowledge-base/knowledge/index.md",
      "knowledge-base/plugins/knowledge-base/references/shared.md",
      "knowledge-base/plugins/knowledge-base/skills/root/SKILL.md",
      "knowledge-base/plugins/knowledge-base/skills/root/README.md",
      "knowledge-base/plugins/knowledge-base/skills/root/tests/local/case.md",
      "knowledge-base/plugins/knowledge-base/skills/root/tests/README.md",
      "knowledge-base/plugins/example/README.md",
      "knowledge-base/plugins/example/references/plugin.md",
      "knowledge-base/plugins/example/skills/check/assets/example.json",
      "knowledge-base/plugins/example/skills/check/SKILL.md",
      "knowledge-base/plugins/example/skills/check/tests/local/case.md",
    ];

    assert.deepEqual(
      discoverVerificationTargetCatalog(tracked, {
        "knowledge-base/plugins/knowledge-base/knowledge/index.md": catalog,
      }),
      [
        {
          files: [".agents/references/authoring.md"],
          id: ".agents/references/authoring.md",
          kind: "shared-reference",
        },
        {
          files: [
            ".agents/skills/add/SKILL.md",
            ".agents/skills/add/references/local.md",
          ],
          id: ".agents/skills/add/SKILL.md",
          kind: "skill",
        },
        {
          files: [
            ".github/scripts/ai-review/prompts/review.md",
            ".github/scripts/ai-review/prompts/skills.md",
          ],
          id: ".github/scripts/ai-review/prompts",
          kind: "agent-content",
        },
        {
          files: [".github/workflows/README.md"],
          id: ".github/workflows/README.md",
          kind: "documentation",
        },
        {
          files: [".github/workflows/shared/agentic-runtime.md"],
          id: ".github/workflows/shared/agentic-runtime.md",
          kind: "shared-reference",
        },
        {
          files: [".github/workflows/shared/content-verification.md"],
          id: ".github/workflows/shared/content-verification.md",
          kind: "shared-reference",
        },
        {
          files: [".github/workflows/verify-maintained-agent-content.md"],
          id: ".github/workflows/verify-maintained-agent-content.md",
          kind: "agent-content",
        },
        {
          files: ["AGENTS.md"],
          id: "AGENTS.md",
          kind: "agent-content",
        },
        {
          files: ["docs/agents/domain.md"],
          id: "docs/agents/domain.md",
          kind: "agent-content",
        },
        {
          files: ["GLOSSARY-MAP.md"],
          id: "GLOSSARY-MAP.md",
          kind: "agent-content",
        },
        {
          files: ["GLOSSARY.md"],
          id: "GLOSSARY.md",
          kind: "agent-content",
        },
        {
          files: ["knowledge-base/AGENTS.md"],
          id: "knowledge-base/AGENTS.md",
          kind: "agent-content",
        },
        {
          files: ["knowledge-base/docs/agents/domain.md"],
          id: "knowledge-base/docs/agents/domain.md",
          kind: "agent-content",
        },
        {
          files: ["knowledge-base/GLOSSARY.md"],
          id: "knowledge-base/GLOSSARY.md",
          kind: "agent-content",
        },
        {
          files: ["knowledge-base/plugins/example/README.md"],
          id: "knowledge-base/plugins/example/README.md",
          kind: "documentation",
        },
        {
          files: ["knowledge-base/plugins/example/references/plugin.md"],
          id: "knowledge-base/plugins/example/references/plugin.md",
          kind: "shared-reference",
        },
        {
          files: [
            "knowledge-base/plugins/example/skills/check/SKILL.md",
            "knowledge-base/plugins/example/skills/check/assets/example.json",
          ],
          id: "knowledge-base/plugins/example/skills/check/SKILL.md",
          kind: "skill",
        },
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
        {
          files: ["knowledge-base/plugins/knowledge-base/README.md"],
          id: "knowledge-base/plugins/knowledge-base/README.md",
          kind: "documentation",
        },
        {
          files: ["knowledge-base/plugins/knowledge-base/references/shared.md"],
          id: "knowledge-base/plugins/knowledge-base/references/shared.md",
          kind: "shared-reference",
        },
        {
          files: [
            "knowledge-base/plugins/knowledge-base/skills/root/SKILL.md",
            "knowledge-base/plugins/knowledge-base/skills/root/README.md",
          ],
          id: "knowledge-base/plugins/knowledge-base/skills/root/SKILL.md",
          kind: "skill",
        },
        {
          files: ["knowledge-base/README.md"],
          id: "knowledge-base/README.md",
          kind: "documentation",
        },
        {
          files: ["README.md"],
          id: "README.md",
          kind: "documentation",
        },
      ],
    );
  });

  it("ignores legacy plugin directories and rejects invalid catalog paths", () => {
    const tracked = [
      "knowledge-base/plugins/knowledge-base/knowledge/index.md",
      "knowledge-base/plugins/knowledge-base/knowledge/a.md",
      "knowledge-base/plugins/knowledge-base/knowledge/b.md",
      "knowledge-base/plugin/knowledge/index.md",
      "knowledge-base/plugin/knowledge/legacy.md",
      "knowledge-base/plugin/references/legacy.md",
      "knowledge-base/plugin/README.md",
      "plugins/legacy/references/shared.md",
      "plugins/legacy/GLOSSARY.md",
      "plugins/legacy/docs/agents/domain.md",
      "plugins/legacy/README.md",
    ];
    const catalogs = {
      "knowledge-base/plugins/knowledge-base/knowledge/index.md": catalog,
    };

    assert.deepEqual(discoverVerificationTargetCatalog(tracked, catalogs), [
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
    ]);
    assert.throws(
      () =>
        discoverVerificationTargetCatalog(tracked, {
          ...catalogs,
          "knowledge-base/plugin/knowledge/index.md": catalog,
        }),
      /Invalid Knowledge catalog path 'knowledge-base\/plugin\/knowledge\/index\.md'/u,
    );
  });

  it("discovers targets across multiple isomorphic plugins including Skill-only plugins", () => {
    const singleLeafCatalog = `# Knowledge catalog

## Documents

| File Path | Knowledge Type |
| --- | --- |
| [knowledge/a.md](a.md) | evergreen |
`;
    const tracked = [
      "knowledge-base/plugins/knowledge-base/knowledge/index.md",
      "knowledge-base/plugins/knowledge-base/knowledge/a.md",
      "knowledge-base/plugins/knowledge-base/AGENTS.md",
      "knowledge-base/plugins/knowledge-base/GLOSSARY.md",
      "knowledge-base/plugins/knowledge-base/GLOSSARY-MAP.md",
      "knowledge-base/plugins/knowledge-base/docs/agents/domain.md",
      "knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md",
      "knowledge-base/plugins/knowledge-base/skills/ask-kb/SKILL.md",
      "knowledge-base/plugins/generative-media/knowledge/index.md",
      "knowledge-base/plugins/generative-media/knowledge/a.md",
      "knowledge-base/plugins/generative-media/references/still-image-prompt-contract.md",
      "knowledge-base/plugins/generative-media/skills/workflow-design-image-generation-prompts/SKILL.md",
      "knowledge-base/plugins/generative-media/skills/workflow-design-image-generation-prompts/references/local.md",
      "knowledge-base/plugins/utilities/LICENSE",
      "knowledge-base/plugins/utilities/README.md",
      "knowledge-base/plugins/utilities/plugin.json",
      "knowledge-base/plugins/utilities/skills/workflow-retry-via-local-proxy/SKILL.md",
      "knowledge-base/plugins/utilities/skills/workflow-retry-via-local-proxy/agents/openai.yaml",
    ];

    assert.deepEqual(
      discoverVerificationTargetCatalog(tracked, {
        "knowledge-base/plugins/knowledge-base/knowledge/index.md":
          singleLeafCatalog,
        "knowledge-base/plugins/generative-media/knowledge/index.md":
          singleLeafCatalog,
      }),
      [
        {
          files: ["knowledge-base/plugins/generative-media/knowledge/a.md"],
          id: "knowledge-base/plugins/generative-media/knowledge/a.md",
          kind: "knowledge",
          knowledgeType: "evergreen",
        },
        {
          files: [
            "knowledge-base/plugins/generative-media/references/still-image-prompt-contract.md",
          ],
          id: "knowledge-base/plugins/generative-media/references/still-image-prompt-contract.md",
          kind: "shared-reference",
        },
        {
          files: [
            "knowledge-base/plugins/generative-media/skills/workflow-design-image-generation-prompts/SKILL.md",
            "knowledge-base/plugins/generative-media/skills/workflow-design-image-generation-prompts/references/local.md",
          ],
          id: "knowledge-base/plugins/generative-media/skills/workflow-design-image-generation-prompts/SKILL.md",
          kind: "skill",
        },
        {
          files: ["knowledge-base/plugins/knowledge-base/AGENTS.md"],
          id: "knowledge-base/plugins/knowledge-base/AGENTS.md",
          kind: "agent-content",
        },
        {
          files: [
            "knowledge-base/plugins/knowledge-base/docs/agents/domain.md",
          ],
          id: "knowledge-base/plugins/knowledge-base/docs/agents/domain.md",
          kind: "agent-content",
        },
        {
          files: ["knowledge-base/plugins/knowledge-base/GLOSSARY-MAP.md"],
          id: "knowledge-base/plugins/knowledge-base/GLOSSARY-MAP.md",
          kind: "agent-content",
        },
        {
          files: ["knowledge-base/plugins/knowledge-base/GLOSSARY.md"],
          id: "knowledge-base/plugins/knowledge-base/GLOSSARY.md",
          kind: "agent-content",
        },
        {
          files: ["knowledge-base/plugins/knowledge-base/knowledge/a.md"],
          id: "knowledge-base/plugins/knowledge-base/knowledge/a.md",
          kind: "knowledge",
          knowledgeType: "evergreen",
        },
        {
          files: [
            "knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md",
          ],
          id: "knowledge-base/plugins/knowledge-base/references/agents/skill-authoring.md",
          kind: "shared-reference",
        },
        {
          files: [
            "knowledge-base/plugins/knowledge-base/skills/ask-kb/SKILL.md",
          ],
          id: "knowledge-base/plugins/knowledge-base/skills/ask-kb/SKILL.md",
          kind: "skill",
        },
        {
          files: ["knowledge-base/plugins/utilities/README.md"],
          id: "knowledge-base/plugins/utilities/README.md",
          kind: "documentation",
        },
        {
          files: [
            "knowledge-base/plugins/utilities/skills/workflow-retry-via-local-proxy/SKILL.md",
            "knowledge-base/plugins/utilities/skills/workflow-retry-via-local-proxy/agents/openai.yaml",
          ],
          id: "knowledge-base/plugins/utilities/skills/workflow-retry-via-local-proxy/SKILL.md",
          kind: "skill",
        },
      ],
    );
  });

  it("fails deterministically on catalog mismatches, missing catalogs, nested catalogs, and unnormalized tracked paths", () => {
    const validCatalog = `# Knowledge catalog

## Documents

| File Path | Knowledge Type |
| --- | --- |
| [knowledge/a.md](a.md) | evergreen |
`;

    assert.throws(
      () =>
        discoverVerificationTargetCatalog(
          [
            "knowledge-base/plugins/alpha/knowledge/index.md",
            "knowledge-base/plugins/alpha/knowledge/a.md",
            "knowledge-base/plugins/beta/knowledge/index.md",
            "knowledge-base/plugins/beta/knowledge/extra.md",
          ],
          {
            "knowledge-base/plugins/alpha/knowledge/index.md": validCatalog,
            "knowledge-base/plugins/beta/knowledge/index.md": validCatalog,
          },
        ),
      /Cannot select Knowledge from invalid catalog 'knowledge-base\/plugins\/beta\/knowledge\/index\.md':/u,
    );

    assert.throws(
      () =>
        discoverVerificationTargetCatalog(
          [
            "knowledge-base/plugins/alpha/knowledge/index.md",
            "knowledge-base/plugins/alpha/knowledge/a.md",
            "knowledge-base/plugins/beta/knowledge/orphan.md",
          ],
          {
            "knowledge-base/plugins/alpha/knowledge/index.md": validCatalog,
          },
        ),
      /Knowledge directory 'knowledge-base\/plugins\/beta\/knowledge' is missing its Knowledge catalog/u,
    );

    assert.throws(
      () =>
        discoverVerificationTargetCatalog(
          [
            "knowledge-base/plugins/alpha/knowledge/index.md",
            "knowledge-base/plugins/alpha/knowledge/a.md",
            "knowledge-base/plugins/beta/knowledge/index.md",
            "knowledge-base/plugins/beta/knowledge/a.md",
          ],
          {
            "knowledge-base/plugins/alpha/knowledge/index.md": validCatalog,
          },
        ),
      /Missing Knowledge catalog content for 'knowledge-base\/plugins\/beta\/knowledge\/index\.md'/u,
    );

    assert.throws(
      () =>
        discoverVerificationTargetCatalog(
          [
            "knowledge-base/plugins/alpha/knowledge/index.md",
            "knowledge-base/plugins/alpha/knowledge/a.md",
          ],
          {
            "knowledge-base/plugins/alpha/knowledge/index.md": validCatalog,
            "knowledge-base/plugins/beta/knowledge/index.md": validCatalog,
          },
        ),
      /Knowledge catalog 'knowledge-base\/plugins\/beta\/knowledge\/index\.md' is not present in tracked files/u,
    );

    assert.throws(
      () =>
        discoverVerificationTargetCatalog(
          [
            "knowledge-base/plugins/alpha/knowledge/index.md",
            "knowledge-base/plugins/alpha/knowledge/sub/index.md",
          ],
          {
            "knowledge-base/plugins/alpha/knowledge/index.md": validCatalog,
          },
        ),
      /Nested Knowledge catalog/u,
    );

    for (const badPath of [
      "",
      "/README.md",
      "docs\\a.md",
      "../README.md",
      "./README.md",
    ]) {
      assert.throws(
        () =>
          discoverVerificationTargetCatalog(
            [
              badPath,
              "knowledge-base/plugins/alpha/knowledge/index.md",
              "knowledge-base/plugins/alpha/knowledge/a.md",
            ],
            {
              "knowledge-base/plugins/alpha/knowledge/index.md": validCatalog,
            },
          ),
        /is not a normalized repository path/u,
      );
    }
  });
});

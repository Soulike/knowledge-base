import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  publishVerificationFindings,
  type FindingIssue,
  type FindingIssueRepository,
} from "./finding-publication.ts";
import type {
  VerificationFinding,
  VerificationManifest,
} from "@knowledge-base/content-verification-contract";

const revision = "a".repeat(40);
const manifest: VerificationManifest = {
  revision,
  reviewTargetIds: ["knowledge/a.md"],
  scope: "time-sensitive-knowledge",
  targetCatalog: [
    {
      files: ["knowledge/a.md"],
      id: "knowledge/a.md",
      kind: "knowledge",
      knowledgeType: "time-sensitive",
    },
    {
      files: ["skills/check/SKILL.md"],
      id: "skills/check/SKILL.md",
      kind: "skill",
    },
    {
      files: ["references/check.md"],
      id: "references/check.md",
      kind: "shared-reference",
    },
  ],
};

const primaryFinding: VerificationFinding = {
  classification: "modification-required",
  finding:
    "Rewrite the two patch-layered exceptions as one current rule without losing the supported fallback.",
  findingId: "coherent-rule",
  relatedTargetIds: ["skills/check/SKILL.md", "references/check.md"],
  targetId: "knowledge/a.md",
};
const findings: VerificationFinding[] = [primaryFinding];

class FakeIssueRepository implements FindingIssueRepository {
  readonly created: Array<{
    assignees: string[];
    body: string;
    labels: string[];
    title: string;
  }> = [];
  openIssues: FindingIssue[] = [];

  async createIssue(
    input: (typeof this.created)[number],
  ): Promise<FindingIssue> {
    this.created.push(input);
    return {
      authorLogin: "github-actions[bot]",
      body: input.body,
      labels: input.labels,
      number: String(100 + this.created.length),
      pullRequest: false,
      state: "open",
      title: input.title,
    };
  }

  async listOpenIssues(): Promise<FindingIssue[]> {
    return this.openIssues;
  }
}

const context = {
  runUrl: "https://github.com/Soulike/knowledge-base/actions/runs/123",
};

describe("publishVerificationFindings", () => {
  it("completes an authenticated no-finding result without repository calls", async () => {
    const result = await publishVerificationFindings(manifest, [], context, {
      async createIssue() {
        assert.fail("A no-action result must not create an issue.");
      },
      async listOpenIssues() {
        assert.fail("A no-action result has no publication to deduplicate.");
      },
    });
    assert.deepEqual(result, { created: [], suppressed: [] });
  });

  it("constructs and publishes one trusted issue per final finding", async () => {
    const repository = new FakeIssueRepository();

    const result = await publishVerificationFindings(
      manifest,
      findings,
      context,
      repository,
    );

    assert.equal(result.created.length, 1);
    assert.deepEqual(repository.created[0]?.labels, [
      "automated-verification",
      "modification-required",
    ]);
    assert.match(
      repository.created[0]?.title ?? "",
      /^\[time-sensitive Knowledge modification required\] knowledge\/a\.md$/u,
    );
    assert.match(
      repository.created[0]?.body ?? "",
      /content-verification-finding/u,
    );
    assert.match(
      repository.created[0]?.body ?? "",
      /skills\/check\/SKILL\.md/u,
    );
    assert.match(repository.created[0]?.body ?? "", new RegExp(revision, "u"));
  });

  it("publishes independent findings separately and routes inconclusive work to a human", async () => {
    const repository = new FakeIssueRepository();
    const secondFinding: VerificationFinding = {
      classification: "verification-inconclusive",
      finding:
        "Current authoritative sources do not establish whether the exception remains necessary.",
      findingId: "exception-evidence",
      relatedTargetIds: [],
      targetId: "knowledge/a.md",
    };

    await publishVerificationFindings(
      manifest,
      [...findings, secondFinding],
      context,
      repository,
    );

    assert.equal(repository.created.length, 2);
    assert.deepEqual(repository.created[1]?.labels, [
      "automated-verification",
      "ready-for-human",
    ]);
  });

  it("cannot reconstruct an HTML comment delimiter from Agent finding text", async () => {
    const repository = new FakeIssueRepository();
    await publishVerificationFindings(
      manifest,
      [
        {
          ...primaryFinding,
          finding: "Untrusted prefix --><!----> must remain quoted text.",
        },
      ],
      context,
      repository,
    );

    const body = repository.created[0]?.body ?? "";
    assert.doesNotMatch(body, /--><!---->/u);
    assert.match(body, /--&gt;&lt;!----&gt;/u);
    assert.equal(body.match(/<!-- content-verification-finding:/gu)?.length, 1);
  });

  it("suppresses only an exact open issue that appears at the write boundary", async () => {
    const repository = new FakeIssueRepository();
    const first = await publishVerificationFindings(
      manifest,
      findings,
      context,
      repository,
    );
    assert.equal(first.created.length, 1);
    repository.openIssues = first.created;

    const second = await publishVerificationFindings(
      manifest,
      [
        {
          ...primaryFinding,
          findingId: "same-content-new-run-id",
          relatedTargetIds: ["references/check.md", "skills/check/SKILL.md"],
        },
      ],
      {
        ...context,
        runUrl: "https://github.com/Soulike/knowledge-base/actions/runs/124",
      },
      repository,
    );

    assert.deepEqual(second, {
      created: [],
      suppressed: [
        {
          findingId: "same-content-new-run-id",
          issueNumber: "101",
          reason: "publication_race",
        },
      ],
    });
    assert.equal(repository.created.length, 1);
  });

  it("preserves an earlier publication when a later repository write fails", async () => {
    const created: FindingIssue[] = [];
    const repository: FindingIssueRepository = {
      async createIssue(input) {
        if (created.length === 1) {
          throw new Error("Repository write failed.");
        }
        const issue: FindingIssue = {
          authorLogin: "github-actions[bot]",
          body: input.body,
          labels: input.labels,
          number: "101",
          pullRequest: false,
          state: "open",
          title: input.title,
        };
        created.push(issue);
        return issue;
      },
      async listOpenIssues() {
        return [];
      },
    };

    await assert.rejects(
      () =>
        publishVerificationFindings(
          manifest,
          [
            primaryFinding,
            {
              ...primaryFinding,
              finding: "A second independent correction.",
              findingId: "second-correction",
            },
          ],
          context,
          repository,
        ),
      /Repository write failed/u,
    );
    assert.equal(created.length, 1);
  });

  it("publishes document-quality findings with workflow marker, title prefix, labels, and exact-race suppression", async () => {
    const documentQualityManifest: VerificationManifest = {
      revision,
      reviewTargetIds: ["README.md"],
      scope: "document-quality",
      selection: {
        basis: "since-days",
        mode: "changed",
        sinceDays: 8,
        windowEnd: "2026-12-19T12:00:00Z",
        windowStart: "2026-12-11T12:00:00Z",
      },
      targetCatalog: [
        { files: ["README.md"], id: "README.md", kind: "documentation" },
        ...manifest.targetCatalog,
      ],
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
    const qualityFinding: VerificationFinding = {
      classification: "modification-required",
      finding:
        "README contains two contradictory setup instructions added in separate edits.",
      findingId: "readme-contradiction",
      relatedTargetIds: ["skills/check/SKILL.md"],
      targetId: "README.md",
    };
    const repository = new FakeIssueRepository();

    const first = await publishVerificationFindings(
      documentQualityManifest,
      [qualityFinding],
      context,
      repository,
    );
    assert.equal(first.created.length, 1);
    assert.equal(
      repository.created[0]?.title,
      "[document quality modification required] README.md",
    );
    assert.deepEqual(repository.created[0]?.labels, [
      "automated-verification",
      "modification-required",
    ]);
    assert.match(
      repository.created[0]?.body ?? "",
      /"scope":"document-quality"/u,
    );
    assert.match(
      repository.created[0]?.body ?? "",
      /"workflow":"verify-document-quality"/u,
    );
    assert.match(
      repository.created[0]?.body ?? "",
      /^- Scope: document quality$/mu,
    );

    repository.openIssues = first.created;
    const second = await publishVerificationFindings(
      documentQualityManifest,
      [{ ...qualityFinding, findingId: "retry-run-id" }],
      {
        runUrl: "https://github.com/Soulike/knowledge-base/actions/runs/124",
      },
      repository,
    );
    assert.deepEqual(second, {
      created: [],
      suppressed: [
        {
          findingId: "retry-run-id",
          issueNumber: "101",
          reason: "publication_race",
        },
      ],
    });
    assert.equal(repository.created.length, 1);
  });

  it("rejects verification-inconclusive findings for document-quality before touching the repository", async () => {
    const documentQualityManifest: VerificationManifest = {
      revision,
      reviewTargetIds: ["README.md"],
      scope: "document-quality",
      selection: {
        basis: "since-days",
        mode: "changed",
        sinceDays: 8,
        windowEnd: "2026-12-19T12:00:00Z",
        windowStart: "2026-12-11T12:00:00Z",
      },
      targetCatalog: [
        { files: ["README.md"], id: "README.md", kind: "documentation" },
      ],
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

    await assert.rejects(
      () =>
        publishVerificationFindings(
          documentQualityManifest,
          [
            {
              ...primaryFinding,
              targetId: "README.md",
              relatedTargetIds: [],
            },
            {
              classification: "verification-inconclusive",
              finding: "Cannot publish inconclusive in document-quality.",
              findingId: "forbidden-inconclusive",
              relatedTargetIds: [],
              targetId: "README.md",
            },
          ],
          context,
          {
            async createIssue() {
              assert.fail(
                "Must not create any issue when findings are invalid.",
              );
            },
            async listOpenIssues() {
              assert.fail("Must not query issues when findings are invalid.");
            },
          },
        ),
      /document-quality findings must use classification modification-required/u,
    );
  });
});

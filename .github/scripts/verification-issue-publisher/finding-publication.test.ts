import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  publishVerificationFindings,
  type FindingIssue,
  type FindingIssueRepository,
  type VerificationFinding,
  type VerificationPublicationSpec,
} from "./finding-publication.ts";

const revision = "a".repeat(40);
const defaultSpec: VerificationPublicationSpec = {
  allowedClassifications: [
    "modification-required",
    "verification-inconclusive",
  ],
  revision,
  scope: "time-sensitive-knowledge",
  scopeName: "time-sensitive Knowledge",
  workflow: "verify-time-sensitive-knowledge",
};

const primaryFinding: VerificationFinding = {
  classification: "modification-required",
  finding:
    "Rewrite the two patch-layered exceptions as one current rule without losing the supported fallback.",
  findingId: "coherent-rule",
  relatedTargetIds: ["skills/check/SKILL.md", "references/check.md"],
  targetId: "knowledge/a.md",
};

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
    const result = await publishVerificationFindings(defaultSpec, [], context, {
      async createIssue() {
        assert.fail("A no-action result must not create an issue.");
      },
      async listOpenIssues() {
        assert.fail("A no-action result has no publication to deduplicate.");
      },
    });
    assert.deepEqual(result, { created: [], suppressed: [] });
  });

  it("constructs and publishes one trusted issue per final finding from caller-supplied spec", async () => {
    const repository = new FakeIssueRepository();

    const result = await publishVerificationFindings(
      defaultSpec,
      [primaryFinding],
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
      /^<!-- content-verification-finding: \{"classification":"modification-required","relatedTargets":\["references\/check\.md","skills\/check\/SKILL\.md"\],"revision":"a{40}","scope":"time-sensitive-knowledge","target":"knowledge\/a\.md","version":1,"workflow":"verify-time-sensitive-knowledge"\} -->/u,
    );
    assert.match(
      repository.created[0]?.body ?? "",
      /^# Automated verification finding$/mu,
    );
    assert.match(
      repository.created[0]?.body ?? "",
      /^- Scope: time-sensitive Knowledge$/mu,
    );
  });

  it("renders a caller-supplied H1 heading while preserving the deduplication marker", async () => {
    const repository = new FakeIssueRepository();
    const documentQualitySpec: VerificationPublicationSpec = {
      allowedClassifications: ["modification-required"],
      heading: "Document quality finding",
      revision,
      scope: "document-quality",
      scopeName: "document quality",
      workflow: "verify-document-quality",
    };

    const first = await publishVerificationFindings(
      documentQualitySpec,
      [primaryFinding],
      context,
      repository,
    );
    assert.equal(first.created.length, 1);
    const body = repository.created[0]?.body ?? "";
    assert.match(body, /^<!-- content-verification-finding: \{/u);
    assert.match(body, /^# Document quality finding$/mu);
    assert.doesNotMatch(body, /^# Content verification finding$/mu);

    repository.openIssues = first.created;
    const duplicate = await publishVerificationFindings(
      documentQualitySpec,
      [{ ...primaryFinding, findingId: "different-run-id" }],
      {
        runUrl: "https://github.com/Soulike/knowledge-base/actions/runs/999",
      },
      repository,
    );
    assert.equal(duplicate.created.length, 0);
    assert.equal(duplicate.suppressed.length, 1);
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
      defaultSpec,
      [primaryFinding, secondFinding],
      context,
      repository,
    );

    assert.equal(repository.created.length, 2);
    assert.deepEqual(repository.created[1]?.labels, [
      "automated-verification",
      "ready-for-human",
    ]);
  });

  it("escapes HTML delimiters and user mentions from Agent finding text", async () => {
    const repository = new FakeIssueRepository();
    await publishVerificationFindings(
      defaultSpec,
      [
        {
          ...primaryFinding,
          finding:
            "Untrusted prefix --><!----> and @maintainer must remain safe quoted text.",
        },
      ],
      context,
      repository,
    );

    const body = repository.created[0]?.body ?? "";
    assert.doesNotMatch(body, /--><!---->/u);
    assert.match(body, /--&gt;&lt;!----&gt;/u);
    assert.match(body, /@\u200bmaintainer/u);
    assert.equal(body.match(/<!-- content-verification-finding:/gu)?.length, 1);
  });

  it("suppresses only an exact open issue that appears at the write boundary", async () => {
    const repository = new FakeIssueRepository();
    const first = await publishVerificationFindings(
      defaultSpec,
      [primaryFinding],
      context,
      repository,
    );
    assert.equal(first.created.length, 1);
    repository.openIssues = first.created;

    const second = await publishVerificationFindings(
      defaultSpec,
      [
        {
          ...primaryFinding,
          findingId: "same-content-new-run-id",
          relatedTargetIds: ["references/check.md", "skills/check/SKILL.md"],
        },
      ],
      {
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
          defaultSpec,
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

  it("enforces caller-supplied allowedClassifications and spec validity before touching the repository", async () => {
    const restrictedSpec: VerificationPublicationSpec = {
      allowedClassifications: ["modification-required"],
      revision,
      scope: "custom-audit",
      scopeName: "custom audit",
      workflow: "verify-custom-audit",
    };

    const repository = new FakeIssueRepository();
    const published = await publishVerificationFindings(
      restrictedSpec,
      [
        {
          classification: "modification-required",
          finding: "Contradictory setup steps.",
          findingId: "custom-contradiction",
          relatedTargetIds: ["skills/check/SKILL.md"],
          targetId: "README.md",
        },
      ],
      context,
      repository,
    );
    assert.equal(published.created.length, 1);
    assert.equal(
      repository.created[0]?.title,
      "[custom audit modification required] README.md",
    );
    assert.match(
      repository.created[0]?.body ?? "",
      /"scope":"custom-audit".*"workflow":"verify-custom-audit"/u,
    );

    const untouchedRepository: FindingIssueRepository = {
      async createIssue() {
        assert.fail("Must not create any issue when findings are invalid.");
      },
      async listOpenIssues() {
        assert.fail("Must not query issues when findings are invalid.");
      },
    };

    await assert.rejects(
      () =>
        publishVerificationFindings(
          restrictedSpec,
          [
            {
              ...primaryFinding,
              relatedTargetIds: [],
              targetId: "README.md",
            },
            {
              classification: "verification-inconclusive",
              finding: "Disallowed classification.",
              findingId: "disallowed-classification",
              relatedTargetIds: [],
              targetId: "README.md",
            },
          ],
          context,
          untouchedRepository,
        ),
      /classification 'verification-inconclusive' is not allowed/u,
    );

    for (const badSpec of [
      { ...restrictedSpec, allowedClassifications: [] },
      { ...restrictedSpec, heading: "" },
      { ...restrictedSpec, heading: "   " },
      { ...restrictedSpec, heading: "First line\nSecond line" },
      { ...restrictedSpec, revision: "main" },
      { ...restrictedSpec, scope: "   " },
      { ...restrictedSpec, scopeName: "" },
      { ...restrictedSpec, workflow: "" },
    ]) {
      await assert.rejects(
        () =>
          publishVerificationFindings(
            badSpec,
            [],
            context,
            untouchedRepository,
          ),
        /Verification publication/u,
      );
    }
  });
});

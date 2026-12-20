import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { GitHubIssueRepository } from "./github-issues.ts";

function repository(fetchImplementation: typeof fetch) {
  return new GitHubIssueRepository({
    apiUrl: "https://api.github.test",
    fetch: fetchImplementation,
    owner: "Soulike",
    repo: "knowledge-base",
    token: "test-token",
  });
}

function jsonResponse(value: unknown, status = 200): Response {
  return new Response(JSON.stringify(value), {
    headers: { "Content-Type": "application/json" },
    status,
  });
}

describe("GitHubIssueRepository", () => {
  it("rejects malformed external issue data before constructing a domain issue", async () => {
    const github = repository(async () =>
      jsonResponse([
        {
          body: "body",
          labels: null,
          number: 42,
          state: "open",
          title: "title",
          user: { login: "github-actions[bot]" },
        },
      ]),
    );

    await assert.rejects(
      () => github.listOpenIssues(["automated-verification"]),
      /GitHub issue adapter: issue labels must be an array/u,
    );
  });

  it("paginates open issue listings and fails closed on non-OK HTTP responses", async () => {
    const pagesRequested: string[] = [];
    const pagedGithub = repository(async (input) => {
      const url = new URL(String(input));
      pagesRequested.push(url.toString());
      if (url.searchParams.get("page") === "1") {
        return jsonResponse(
          Array.from({ length: 100 }, (_, index) => ({
            body: "body",
            labels: [{ name: "automated-verification" }],
            number: index + 1,
            state: "open",
            title: `title-${String(index + 1)}`,
            user: { login: "github-actions[bot]" },
          })),
        );
      }
      return jsonResponse([
        {
          body: null,
          labels: ["automated-verification"],
          number: 101,
          state: "open",
          title: "title-101",
          user: null,
        },
      ]);
    });

    const issues = await pagedGithub.listOpenIssues(["automated-verification"]);
    assert.equal(issues.length, 101);
    assert.equal(pagesRequested.length, 2);
    assert.equal(issues[100]?.body, "");
    assert.equal(issues[100]?.authorLogin, "");

    const failingGithub = repository(
      async () => new Response("rate limited", { status: 403 }),
    );
    await assert.rejects(
      () => failingGithub.listOpenIssues(["automated-verification"]),
      /failed with 403: rate limited/u,
    );
  });

  it("creates a finding issue through the repository boundary", async () => {
    let request: RequestInit | undefined;
    const github = repository(async (_input, init) => {
      request = init;
      return jsonResponse({
        body: "body",
        labels: ["automated-verification", "modification-required"],
        number: 42,
        state: "open",
        title: "title",
        user: { login: "github-actions[bot]" },
      });
    });

    assert.deepEqual(
      await github.createIssue({
        assignees: ["Soulike"],
        body: "body",
        labels: ["automated-verification", "modification-required"],
        title: "title",
      }),
      {
        authorLogin: "github-actions[bot]",
        body: "body",
        labels: ["automated-verification", "modification-required"],
        number: "42",
        pullRequest: false,
        state: "open",
        title: "title",
      },
    );
    assert.equal(request?.method, "POST");
    assert.deepEqual(JSON.parse(String(request?.body)), {
      assignees: ["Soulike"],
      body: "body",
      labels: ["automated-verification", "modification-required"],
      title: "title",
    });
  });
});

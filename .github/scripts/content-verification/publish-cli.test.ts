import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { copyFile, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { promisify } from "node:util";

const executeFile = promisify(execFile);
const revision = "a".repeat(40);
const manifest = {
  batch: { mode: "all" },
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
  ],
};

async function createIsolatedPublisherDirectory(): Promise<{
  directory: string;
  script: string;
}> {
  const directory = await mkdtemp(
    join(tmpdir(), "content-verification-publish-runtime-"),
  );
  try {
    const entryDirectory = join(directory, "content-verification");
    const targetCatalogDirectory = join(
      directory,
      "verification-target-catalog",
    );
    const reducerDirectory = join(directory, "verification-finding-reducer");
    const publisherDirectory = join(directory, "verification-issue-publisher");
    await Promise.all([
      mkdir(entryDirectory),
      mkdir(targetCatalogDirectory),
      mkdir(reducerDirectory),
      mkdir(publisherDirectory),
    ]);
    for (const file of [
      "manifest-validation.ts",
      "publish-cli.ts",
      "result.ts",
      "scope.ts",
    ]) {
      await copyFile(
        new URL(`./${file}`, import.meta.url),
        join(entryDirectory, file),
      );
    }
    await copyFile(
      new URL(
        "../verification-target-catalog/target-validation.ts",
        import.meta.url,
      ),
      join(targetCatalogDirectory, "target-validation.ts"),
    );
    for (const file of ["artifacts.ts", "finding-events.ts"]) {
      await copyFile(
        new URL(`../verification-finding-reducer/${file}`, import.meta.url),
        join(reducerDirectory, file),
      );
    }
    for (const file of [
      "finding-publication.ts",
      "github-issues.ts",
      "index.ts",
    ]) {
      await copyFile(
        new URL(`../verification-issue-publisher/${file}`, import.meta.url),
        join(publisherDirectory, file),
      );
    }
    return {
      directory,
      script: join(entryDirectory, "publish-cli.ts"),
    };
  } catch (error) {
    await rm(directory, { force: true, recursive: true });
    throw error;
  }
}

async function runPublisher(
  script: string,
  options: {
    agentResult?: string;
    apiUrl?: string;
    items?: unknown[];
    manifestData?: Record<string, unknown>;
    repository?: string;
    runUrl?: string;
  } = {},
): Promise<string> {
  const manifestData = options.manifestData ?? manifest;
  const items = options.items ?? [{ type: "noop", message: "No findings." }];
  const apiUrl = options.apiUrl ?? "https://api.github.invalid";
  const artifactDirectory = await mkdtemp(
    join(tmpdir(), "content-verification-publish-artifacts-"),
  );
  const outputDirectory = join(artifactDirectory, "agent");
  await mkdir(outputDirectory);
  try {
    await Promise.all([
      writeFile(
        join(artifactDirectory, "content-verification-targets.json"),
        JSON.stringify(manifestData),
      ),
      writeFile(
        join(outputDirectory, "agent_output.json"),
        JSON.stringify({ errors: [], items }),
      ),
    ]);
    const { stdout } = await executeFile(process.execPath, [script], {
      env: {
        ...process.env,
        CONTENT_VERIFICATION_AGENT_RESULT: options.agentResult ?? "success",
        CONTENT_VERIFICATION_ARTIFACT_DIRECTORY: artifactDirectory,
        CONTENT_VERIFICATION_EXPECTED_REVISION: revision,
        CONTENT_VERIFICATION_RUN_URL:
          options.runUrl ??
          "https://github.com/Soulike/knowledge-base/actions/runs/123",
        CONTENT_VERIFICATION_SCOPE: String(manifestData.scope),
        GITHUB_API_URL: apiUrl,
        GITHUB_REPOSITORY: options.repository ?? "Soulike/knowledge-base",
        GITHUB_TOKEN: "test-token",
      },
    });
    return stdout;
  } finally {
    await rm(artifactDirectory, { force: true, recursive: true });
  }
}

describe("content-verification publish-cli", () => {
  it("handles noop with zero API calls, publishes both finding classifications, suppresses exact duplicates, and enforces CLI guards without workspace dependencies", async () => {
    const requests: Array<{
      body: Record<string, unknown> | undefined;
      method: string | undefined;
      url: string | undefined;
    }> = [];
    const openIssues: Array<Record<string, unknown>> = [];
    const server = createServer((req, res) => {
      const chunks: Buffer[] = [];
      req.on("data", (chunk: Buffer) => chunks.push(chunk));
      req.on("end", () => {
        const rawBody = Buffer.concat(chunks).toString("utf8");
        const parsedBody =
          rawBody.length > 0
            ? (JSON.parse(rawBody) as Record<string, unknown>)
            : undefined;
        requests.push({
          body: parsedBody,
          method: req.method,
          url: req.url,
        });
        res.setHeader("Content-Type", "application/json");
        if (req.method === "GET") {
          res.end(JSON.stringify(openIssues));
          return;
        }
        res.statusCode = 201;
        const createdIssue = {
          body: parsedBody?.body ?? "",
          labels: parsedBody?.labels ?? [],
          number: 500 + requests.length,
          state: "open",
          title: parsedBody?.title ?? "",
          user: { login: "github-actions[bot]" },
        };
        openIssues.push(createdIssue);
        res.end(JSON.stringify(createdIssue));
      });
    });

    const { directory, script } = await createIsolatedPublisherDirectory();
    try {
      await new Promise<void>((resolve) => {
        server.listen(0, "127.0.0.1", () => resolve());
      });
      const address = server.address() as AddressInfo;
      const apiUrl = `http://127.0.0.1:${String(address.port)}`;

      assert.equal(
        await runPublisher(script, { apiUrl }),
        "Content verification findings published: 0 created, 0 exact duplicate(s) suppressed.\n",
      );
      assert.equal(requests.length, 0);

      await assert.rejects(
        () => runPublisher(script, { agentResult: "failure", apiUrl }),
        /Agent job did not succeed/u,
      );
      for (const badRepository of ["invalid", "owner/", "/repo", "a/b/c"]) {
        await assert.rejects(
          () => runPublisher(script, { apiUrl, repository: badRepository }),
          /GITHUB_REPOSITORY must be owner\/repo/u,
        );
      }
      assert.equal(requests.length, 0);

      const outdatedClaim = {
        type: "add_finding",
        finding_id: "outdated-claim",
        target_id: "knowledge/a.md",
        classification: "modification-required",
        finding: "The API version changed.",
      };
      assert.equal(
        await runPublisher(script, {
          apiUrl,
          items: [
            outdatedClaim,
            {
              type: "add_finding",
              finding_id: "uncertain-claim",
              target_id: "knowledge/a.md",
              classification: "verification-inconclusive",
              finding: "Upstream docs temporarily unavailable.",
            },
          ],
        }),
        "Content verification findings published: 2 created, 0 exact duplicate(s) suppressed.\n",
      );
      assert.equal(requests.length, 4);
      assert.equal(
        requests[1]?.body?.title,
        "[time-sensitive Knowledge modification required] knowledge/a.md",
      );
      assert.deepEqual(requests[1]?.body?.labels, [
        "automated-verification",
        "modification-required",
      ]);
      const firstBody = String(requests[1]?.body?.body ?? "");
      assert.match(firstBody, /"workflow":"verify-time-sensitive-knowledge"/u);
      assert.match(firstBody, /^# Content verification finding$/mu);
      assert.equal(
        requests[3]?.body?.title,
        "[time-sensitive Knowledge verification inconclusive] knowledge/a.md",
      );
      assert.deepEqual(requests[3]?.body?.labels, [
        "automated-verification",
        "ready-for-human",
      ]);

      assert.equal(
        await runPublisher(script, {
          apiUrl,
          items: [{ ...outdatedClaim, finding_id: "outdated-claim-rerun" }],
          runUrl: "https://github.com/Soulike/knowledge-base/actions/runs/456",
        }),
        "Content verification findings published: 0 created, 1 exact duplicate(s) suppressed.\n",
      );
      assert.equal(requests.length, 5);
      assert.equal(requests[4]?.method, "GET");
    } finally {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
      await rm(directory, { force: true, recursive: true });
    }
  });
});

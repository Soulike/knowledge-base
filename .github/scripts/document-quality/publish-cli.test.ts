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

const quietManifest = {
  revision,
  reviewTargetIds: [],
  scope: "document-quality",
  selection: {
    admittedFileCount: 0,
    basis: "since-days",
    maxFiles: 10,
    mode: "changed",
    selectedFileCount: 0,
    sinceDays: 8,
    windowEnd: "2026-12-19T12:00:00Z",
    windowStart: "2026-12-11T12:00:00Z",
  },
  targetCatalog: [
    { files: ["README.md"], id: "README.md", kind: "documentation" },
  ],
  targetChanges: [],
};

const activeManifest = {
  ...quietManifest,
  reviewTargetIds: ["README.md"],
  selection: {
    ...quietManifest.selection,
    admittedFileCount: 1,
    selectedFileCount: 1,
  },
  targetChanges: [
    {
      changedFiles: ["README.md"],
      changedLines: 50,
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

async function createIsolatedPublisherDirectory(): Promise<{
  directory: string;
  script: string;
}> {
  const directory = await mkdtemp(
    join(tmpdir(), "document-quality-publish-runtime-"),
  );
  try {
    const entryDirectory = join(directory, "document-quality");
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
    apiUrl: string;
    items: unknown[];
    manifestData: Record<string, unknown>;
    repository?: string;
    runUrl?: string;
  },
): Promise<string> {
  const artifactDirectory = await mkdtemp(
    join(tmpdir(), "document-quality-publish-artifacts-"),
  );
  const outputDirectory = join(artifactDirectory, "agent");
  await mkdir(outputDirectory);
  try {
    await Promise.all([
      writeFile(
        join(artifactDirectory, "document-quality-targets.json"),
        JSON.stringify(options.manifestData),
      ),
      writeFile(
        join(outputDirectory, "agent_output.json"),
        JSON.stringify({ errors: [], items: options.items }),
      ),
    ]);
    const { stdout } = await executeFile(process.execPath, [script], {
      env: {
        ...process.env,
        DOCUMENT_QUALITY_AGENT_RESULT: options.agentResult ?? "success",
        DOCUMENT_QUALITY_ARTIFACT_DIRECTORY: artifactDirectory,
        DOCUMENT_QUALITY_EXPECTED_REVISION: revision,
        DOCUMENT_QUALITY_RUN_URL:
          options.runUrl ??
          "https://github.com/Soulike/knowledge-base/actions/runs/123",
        GITHUB_API_URL: options.apiUrl,
        GITHUB_REPOSITORY: options.repository ?? "Soulike/knowledge-base",
        GITHUB_TOKEN: "test-token",
      },
    });
    return stdout;
  } finally {
    await rm(artifactDirectory, { force: true, recursive: true });
  }
}

describe("document-quality publish-cli", () => {
  it("handles quiet-window noop with zero API calls, publishes modification-required findings, suppresses exact duplicates, and rejects disallowed inputs without workspace dependencies", async () => {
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
          number: 501 + openIssues.length,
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
        await runPublisher(script, {
          apiUrl,
          items: [{ type: "noop", message: "No targets changed." }],
          manifestData: quietManifest,
        }),
        "Document quality findings published: 0 created, 0 exact duplicate(s) suppressed.\n",
      );
      assert.equal(requests.length, 0);

      await assert.rejects(
        () =>
          runPublisher(script, {
            agentResult: "failure",
            apiUrl,
            items: [{ type: "noop", message: "No targets changed." }],
            manifestData: quietManifest,
          }),
        /Agent job did not succeed/u,
      );
      for (const badRepository of ["invalid", "owner/", "/repo", "a/b/c"]) {
        await assert.rejects(
          () =>
            runPublisher(script, {
              apiUrl,
              items: [{ type: "noop", message: "No targets changed." }],
              manifestData: quietManifest,
              repository: badRepository,
            }),
          /GITHUB_REPOSITORY must be owner\/repo/u,
        );
      }
      assert.equal(requests.length, 0);

      await assert.rejects(
        () =>
          runPublisher(script, {
            apiUrl,
            items: [
              {
                type: "add_finding",
                finding_id: "forbidden-inconclusive",
                target_id: "README.md",
                classification: "verification-inconclusive",
                finding: "Inconclusive is disallowed for document-quality.",
              },
            ],
            manifestData: activeManifest,
          }),
        /classification 'verification-inconclusive' is not allowed/u,
      );
      assert.equal(requests.length, 0);

      const findingItem = {
        type: "add_finding",
        finding_id: "readme-contradiction",
        target_id: "README.md",
        classification: "modification-required",
        finding: "Contradictory setup steps in README.",
      };
      assert.equal(
        await runPublisher(script, {
          apiUrl,
          items: [findingItem],
          manifestData: activeManifest,
        }),
        "Document quality findings published: 1 created, 0 exact duplicate(s) suppressed.\n",
      );
      assert.equal(requests.length, 2);
      assert.equal(requests[0]?.method, "GET");
      assert.equal(requests[1]?.method, "POST");
      assert.equal(
        requests[1]?.body?.title,
        "[document quality modification required] README.md",
      );
      assert.deepEqual(requests[1]?.body?.labels, [
        "automated-verification",
        "modification-required",
      ]);
      const publishedBody = String(requests[1]?.body?.body ?? "");
      assert.match(
        publishedBody,
        /"scope":"document-quality".*"workflow":"verify-document-quality"/u,
      );
      assert.match(publishedBody, /^# Document quality finding$/mu);
      assert.doesNotMatch(publishedBody, /^# Content verification finding$/mu);

      assert.equal(
        await runPublisher(script, {
          apiUrl,
          items: [{ ...findingItem, finding_id: "readme-contradiction-rerun" }],
          manifestData: activeManifest,
          runUrl: "https://github.com/Soulike/knowledge-base/actions/runs/456",
        }),
        "Document quality findings published: 0 created, 1 exact duplicate(s) suppressed.\n",
      );
      assert.equal(requests.length, 3);
      assert.equal(requests[2]?.method, "GET");
    } finally {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
      await rm(directory, { force: true, recursive: true });
    }
  });
});

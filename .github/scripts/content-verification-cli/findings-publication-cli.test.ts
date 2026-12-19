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
    join(tmpdir(), "content-verification-publication-runtime-"),
  );
  try {
    const cliDirectory = join(directory, "content-verification-cli");
    const contractDirectory = join(directory, "content-verification-contract");
    const publicationDirectory = join(
      directory,
      "content-verification-publication",
    );
    await Promise.all([
      mkdir(cliDirectory),
      mkdir(contractDirectory),
      mkdir(publicationDirectory),
    ]);
    for (const file of ["artifacts.ts", "findings-publication-cli.ts"]) {
      await copyFile(
        new URL(`./${file}`, import.meta.url),
        join(cliDirectory, file),
      );
    }
    for (const file of [
      "finding-events.ts",
      "manifest-validation.ts",
      "result.ts",
      "scope.ts",
    ]) {
      await copyFile(
        new URL(`../content-verification-contract/${file}`, import.meta.url),
        join(contractDirectory, file),
      );
    }
    for (const file of [
      "finding-publication.ts",
      "github-issues.ts",
      "index.ts",
    ]) {
      await copyFile(
        new URL(`../content-verification-publication/${file}`, import.meta.url),
        join(publicationDirectory, file),
      );
    }
    return {
      directory,
      script: join(cliDirectory, "findings-publication-cli.ts"),
    };
  } catch (error) {
    await rm(directory, { force: true, recursive: true });
    throw error;
  }
}

async function runPublisher(
  script: string,
  options: {
    apiUrl?: string;
    items?: unknown[];
    manifestData?: Record<string, unknown>;
  } = {},
): Promise<string> {
  const manifestData = options.manifestData ?? manifest;
  const items = options.items ?? [{ type: "noop", message: "No findings." }];
  const apiUrl = options.apiUrl ?? "https://api.github.invalid";
  const artifactDirectory = await mkdtemp(
    join(tmpdir(), "content-verification-publication-artifacts-"),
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
        CONTENT_VERIFICATION_AGENT_RESULT: "success",
        CONTENT_VERIFICATION_ARTIFACT_DIRECTORY: artifactDirectory,
        CONTENT_VERIFICATION_EXPECTED_REVISION: revision,
        CONTENT_VERIFICATION_RUN_URL:
          "https://github.com/Soulike/knowledge-base/actions/runs/123",
        CONTENT_VERIFICATION_SCOPE: String(manifestData.scope),
        GITHUB_API_URL: apiUrl,
        GITHUB_REPOSITORY: "Soulike/knowledge-base",
        GITHUB_TOKEN: "unused-for-noop",
      },
    });
    return stdout;
  } finally {
    await rm(artifactDirectory, { force: true, recursive: true });
  }
}

describe("content verification findings publication CLI", () => {
  it("publishes a no-finding result without installed workspace dependencies", async () => {
    const { directory, script } = await createIsolatedPublisherDirectory();
    try {
      assert.equal(
        await runPublisher(script),
        "Content verification findings published: 0 created, 0 exact duplicate(s) suppressed.\n",
      );
    } finally {
      await rm(directory, { force: true, recursive: true });
    }
  });

  it("handles document-quality noop with zero API calls and publishes modification-required findings without workspace dependencies", async () => {
    const quietManifest = {
      revision,
      reviewTargetIds: [],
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
      targetChanges: [],
    };
    const activeManifest = {
      ...quietManifest,
      reviewTargetIds: ["README.md"],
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

    const requests: Array<{
      body: Record<string, unknown> | undefined;
      method: string | undefined;
      url: string | undefined;
    }> = [];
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
          res.end(JSON.stringify([]));
          return;
        }
        res.statusCode = 201;
        res.end(
          JSON.stringify({
            body: parsedBody?.body ?? "",
            labels: parsedBody?.labels ?? [],
            number: 501,
            state: "open",
            title: parsedBody?.title ?? "",
            user: { login: "github-actions[bot]" },
          }),
        );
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
        "Content verification findings published: 0 created, 0 exact duplicate(s) suppressed.\n",
      );
      assert.equal(requests.length, 0);

      assert.equal(
        await runPublisher(script, {
          apiUrl,
          items: [
            {
              type: "add_finding",
              finding_id: "readme-contradiction",
              target_id: "README.md",
              classification: "modification-required",
              finding: "Contradictory setup steps in README.",
            },
          ],
          manifestData: activeManifest,
        }),
        "Content verification findings published: 1 created, 0 exact duplicate(s) suppressed.\n",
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
      assert.match(
        String(requests[1]?.body?.body ?? ""),
        /"workflow":"verify-document-quality"/u,
      );
    } finally {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
      await rm(directory, { force: true, recursive: true });
    }
  });
});

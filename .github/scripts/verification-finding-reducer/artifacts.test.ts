import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";

import { readVerificationArtifacts } from "./artifacts.ts";

async function fixture(manifestFileName: string): Promise<string> {
  const directory = await mkdtemp(
    join(tmpdir(), "verification-finding-reducer-artifacts-"),
  );
  await mkdir(join(directory, "target-manifest"));
  await writeFile(
    join(directory, "target-manifest", manifestFileName),
    JSON.stringify({ revision: "a".repeat(40) }),
  );
  return directory;
}

describe("readVerificationArtifacts", () => {
  it("accepts byte-identical Agent and fallback output copies for any caller-supplied manifest filename", async () => {
    for (const manifestFileName of [
      "content-verification-targets.json",
      "document-quality-targets.json",
    ]) {
      const directory = await fixture(manifestFileName);
      try {
        const content = JSON.stringify({ errors: [], items: [] });
        for (const artifact of ["agent", "agent-output-fallback"]) {
          await mkdir(join(directory, artifact));
          await writeFile(
            join(directory, artifact, "agent_output.json"),
            content,
          );
        }

        assert.deepEqual(
          await readVerificationArtifacts(directory, manifestFileName),
          {
            manifestValue: { revision: "a".repeat(40) },
            outputValue: { errors: [], items: [] },
          },
        );
      } finally {
        await rm(directory, { force: true, recursive: true });
      }
    }
  });

  it("rejects missing, duplicate, or mismatched manifest filenames", async () => {
    const directory = await fixture("document-quality-targets.json");
    try {
      await mkdir(join(directory, "agent"));
      await writeFile(
        join(directory, "agent", "agent_output.json"),
        JSON.stringify({ errors: [], items: [] }),
      );

      await assert.rejects(
        () =>
          readVerificationArtifacts(
            directory,
            "content-verification-targets.json",
          ),
        /expected exactly one content-verification-targets\.json, found 0/u,
      );

      await mkdir(join(directory, "duplicate-manifest"));
      await writeFile(
        join(directory, "duplicate-manifest", "document-quality-targets.json"),
        JSON.stringify({ revision: "a".repeat(40) }),
      );

      await assert.rejects(
        () =>
          readVerificationArtifacts(directory, "document-quality-targets.json"),
        /expected exactly one document-quality-targets\.json, found 2/u,
      );

      for (const badName of [
        "",
        "   ",
        "dir/manifest.json",
        "a\\b.json",
        "..",
      ]) {
        await assert.rejects(
          () => readVerificationArtifacts(directory, badName),
          /manifest filename/u,
        );
      }
    } finally {
      await rm(directory, { force: true, recursive: true });
    }
  });

  it("rejects missing or disagreeing Agent output copies", async () => {
    const missingDirectory = await fixture("content-verification-targets.json");
    try {
      await assert.rejects(
        () =>
          readVerificationArtifacts(
            missingDirectory,
            "content-verification-targets.json",
          ),
        /expected at least one agent_output\.json/u,
      );
    } finally {
      await rm(missingDirectory, { force: true, recursive: true });
    }

    const ambiguousDirectory = await fixture(
      "content-verification-targets.json",
    );
    try {
      await Promise.all(
        [
          ["agent", { errors: [], items: [] }],
          [
            "agent-output-fallback",
            { errors: [], items: [{ type: "noop", message: "Different." }] },
          ],
        ].map(async ([artifact, value]) => {
          const artifactDirectory = join(ambiguousDirectory, String(artifact));
          await mkdir(artifactDirectory);
          await writeFile(
            join(artifactDirectory, "agent_output.json"),
            JSON.stringify(value),
          );
        }),
      );

      await assert.rejects(
        () =>
          readVerificationArtifacts(
            ambiguousDirectory,
            "content-verification-targets.json",
          ),
        /agent_output\.json copies disagree/u,
      );
    } finally {
      await rm(ambiguousDirectory, { force: true, recursive: true });
    }
  });
});

import { readVerificationArtifacts } from "../verification-finding-reducer/artifacts.ts";
import {
  GitHubIssueRepository,
  publishVerificationFindings,
} from "../verification-issue-publisher/index.ts";
import { authenticateContentVerificationResult } from "./result.ts";
import {
  CONTENT_VERIFICATION_MANIFEST_FILENAME,
  getContentVerificationPublicationMetadata,
  parseContentVerificationScope,
} from "./scope.ts";

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(
      `Content verification findings publisher: ${name} is required.`,
    );
  }
  return value;
}

if (required("CONTENT_VERIFICATION_AGENT_RESULT") !== "success") {
  throw new Error(
    "Content verification findings publisher: Agent job did not succeed.",
  );
}

const expectedRevision = required("CONTENT_VERIFICATION_EXPECTED_REVISION");
const expectedScope = parseContentVerificationScope(
  required("CONTENT_VERIFICATION_SCOPE"),
);
const { manifestValue, outputValue } = await readVerificationArtifacts(
  required("CONTENT_VERIFICATION_ARTIFACT_DIRECTORY"),
  CONTENT_VERIFICATION_MANIFEST_FILENAME,
);
const { findings, manifest } = authenticateContentVerificationResult({
  expectedRevision,
  expectedScope,
  manifestValue,
  outputValue,
});
const repositoryParts = required("GITHUB_REPOSITORY").split("/");
if (
  repositoryParts.length !== 2 ||
  !repositoryParts[0] ||
  !repositoryParts[1]
) {
  throw new Error(
    "Content verification findings publisher: GITHUB_REPOSITORY must be owner/repo.",
  );
}
const [owner, repo] = repositoryParts;
const repository = new GitHubIssueRepository({
  apiUrl: required("GITHUB_API_URL"),
  owner,
  repo,
  token: required("GITHUB_TOKEN"),
});
const metadata = getContentVerificationPublicationMetadata(manifest.scope);
const result = await publishVerificationFindings(
  {
    allowedClassifications: metadata.allowedClassifications,
    heading: metadata.heading,
    revision: manifest.revision,
    scope: manifest.scope,
    scopeName: metadata.scopeName,
    workflow: metadata.workflow,
  },
  findings,
  { runUrl: required("CONTENT_VERIFICATION_RUN_URL") },
  repository,
);
process.stdout.write(
  `Content verification findings published: ${String(result.created.length)} created, ${String(result.suppressed.length)} exact duplicate(s) suppressed.\n`,
);

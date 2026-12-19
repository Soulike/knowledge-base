import { readVerificationArtifacts } from "../verification-finding-reducer/artifacts.ts";
import {
  GitHubIssueRepository,
  publishVerificationFindings,
} from "../verification-issue-publisher/index.ts";
import {
  DOCUMENT_QUALITY_ALLOWED_CLASSIFICATIONS,
  DOCUMENT_QUALITY_FINDING_HEADING,
  DOCUMENT_QUALITY_MANIFEST_FILENAME,
  DOCUMENT_QUALITY_SCOPE,
  DOCUMENT_QUALITY_SCOPE_NAME,
  DOCUMENT_QUALITY_WORKFLOW,
} from "./manifest-validation.ts";
import { authenticateDocumentQualityResult } from "./result.ts";

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(
      `Document quality findings publisher: ${name} is required.`,
    );
  }
  return value;
}

if (required("DOCUMENT_QUALITY_AGENT_RESULT") !== "success") {
  throw new Error(
    "Document quality findings publisher: Agent job did not succeed.",
  );
}

const expectedRevision = required("DOCUMENT_QUALITY_EXPECTED_REVISION");
const { manifestValue, outputValue } = await readVerificationArtifacts(
  required("DOCUMENT_QUALITY_ARTIFACT_DIRECTORY"),
  DOCUMENT_QUALITY_MANIFEST_FILENAME,
);
const { findings, manifest } = authenticateDocumentQualityResult({
  expectedRevision,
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
    "Document quality findings publisher: GITHUB_REPOSITORY must be owner/repo.",
  );
}
const [owner, repo] = repositoryParts;
const repository = new GitHubIssueRepository({
  apiUrl: required("GITHUB_API_URL"),
  owner,
  repo,
  token: required("GITHUB_TOKEN"),
});
const result = await publishVerificationFindings(
  {
    allowedClassifications: DOCUMENT_QUALITY_ALLOWED_CLASSIFICATIONS,
    heading: DOCUMENT_QUALITY_FINDING_HEADING,
    revision: manifest.revision,
    scope: DOCUMENT_QUALITY_SCOPE,
    scopeName: DOCUMENT_QUALITY_SCOPE_NAME,
    workflow: DOCUMENT_QUALITY_WORKFLOW,
  },
  findings,
  { runUrl: required("DOCUMENT_QUALITY_RUN_URL") },
  repository,
);
process.stdout.write(
  `Document quality findings published: ${String(result.created.length)} created, ${String(result.suppressed.length)} exact duplicate(s) suppressed.\n`,
);

import { readVerificationArtifacts } from "../verification-finding-reducer/artifacts.ts";
import { DOCUMENT_QUALITY_MANIFEST_FILENAME } from "./manifest-validation.ts";
import { authenticateDocumentQualityResult } from "./result.ts";

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Document quality findings gate: ${name} is required.`);
  }
  return value;
}

if (required("DOCUMENT_QUALITY_AGENT_RESULT") !== "success") {
  throw new Error("Document quality findings gate: Agent job did not succeed.");
}

const expectedRevision = required("DOCUMENT_QUALITY_EXPECTED_REVISION");
const { manifestValue, outputValue } = await readVerificationArtifacts(
  required("DOCUMENT_QUALITY_ARTIFACT_DIRECTORY"),
  DOCUMENT_QUALITY_MANIFEST_FILENAME,
);
const { findings } = authenticateDocumentQualityResult({
  expectedRevision,
  manifestValue,
  outputValue,
});
process.stdout.write(
  `Document quality findings passed the gate: ${String(findings.length)} finding(s).\n`,
);

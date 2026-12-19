import { readVerificationArtifacts } from "../verification-finding-reducer/artifacts.ts";
import { authenticateContentVerificationResult } from "./result.ts";
import {
  CONTENT_VERIFICATION_MANIFEST_FILENAME,
  parseContentVerificationScope,
} from "./scope.ts";

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Content verification findings gate: ${name} is required.`);
  }
  return value;
}

if (required("CONTENT_VERIFICATION_AGENT_RESULT") !== "success") {
  throw new Error(
    "Content verification findings gate: Agent job did not succeed.",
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
const { findings } = authenticateContentVerificationResult({
  expectedRevision,
  expectedScope,
  manifestValue,
  outputValue,
});
process.stdout.write(
  `Content verification findings passed the gate: ${String(findings.length)} finding(s).\n`,
);

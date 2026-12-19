import {
  reduceFindingEvents,
  type VerificationFinding,
} from "../verification-finding-reducer/finding-events.ts";
import {
  parseContentVerificationManifest,
  type ContentVerificationManifest,
} from "./manifest-validation.ts";
import {
  CONTENT_VERIFICATION_ALLOWED_CLASSIFICATIONS,
  type ContentVerificationScope,
} from "./scope.ts";

export type AuthenticatedContentVerificationResult = {
  findings: VerificationFinding[];
  manifest: ContentVerificationManifest;
};

export function authenticateContentVerificationResult(input: {
  expectedRevision: string;
  expectedScope: ContentVerificationScope;
  manifestValue: unknown;
  outputValue: unknown;
}): AuthenticatedContentVerificationResult {
  const manifest = parseContentVerificationManifest(
    input.manifestValue,
    input.expectedRevision,
    input.expectedScope,
  );
  const findings = reduceFindingEvents(
    {
      allowedClassifications: CONTENT_VERIFICATION_ALLOWED_CLASSIFICATIONS,
      catalogTargetIds: manifest.targetCatalog.map((target) => target.id),
      reviewTargetIds: manifest.reviewTargetIds,
    },
    input.outputValue,
  );
  return {
    findings,
    manifest,
  };
}

import {
  reduceFindingEvents,
  type VerificationFinding,
} from "../verification-finding-reducer/finding-events.ts";
import {
  DOCUMENT_QUALITY_ALLOWED_CLASSIFICATIONS,
  parseDocumentQualityManifest,
  type DocumentQualityManifest,
} from "./manifest-validation.ts";

export type AuthenticatedDocumentQualityResult = {
  findings: VerificationFinding[];
  manifest: DocumentQualityManifest;
};

export function authenticateDocumentQualityResult(input: {
  expectedRevision: string;
  manifestValue: unknown;
  outputValue: unknown;
}): AuthenticatedDocumentQualityResult {
  const manifest = parseDocumentQualityManifest(
    input.manifestValue,
    input.expectedRevision,
  );
  const findings = reduceFindingEvents(
    {
      allowedClassifications: DOCUMENT_QUALITY_ALLOWED_CLASSIFICATIONS,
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

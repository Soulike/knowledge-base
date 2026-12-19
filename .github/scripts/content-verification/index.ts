export {
  createContentVerificationManifest,
  discoverContentVerificationTargets,
  selectContentVerificationTargets,
  type CreateContentVerificationManifestInput,
} from "./manifest.ts";
export {
  filterContentVerificationTargets,
  parseContentVerificationManifest,
  type ContentVerificationManifest,
} from "./manifest-validation.ts";
export {
  authenticateContentVerificationResult,
  type AuthenticatedContentVerificationResult,
} from "./result.ts";
export {
  CONTENT_VERIFICATION_ALLOWED_CLASSIFICATIONS,
  CONTENT_VERIFICATION_MANIFEST_FILENAME,
  contentVerificationScopes,
  getContentVerificationPublicationMetadata,
  parseContentVerificationScope,
  type ContentVerificationPublicationMetadata,
  type ContentVerificationScope,
} from "./scope.ts";

export {
  discoverVerificationTargetCatalog,
  isKnowledgeCatalogPath,
  readKnowledgeBaseCatalogs,
  type KnowledgeCatalogInputs,
} from "./catalog.ts";
export {
  parseIsoInstant,
  parseIsoInstantEpochMs,
  parseJsonObject,
  parseNonEmptyExactReviewTargetIds,
  parseNonEmptyString,
  parsePositiveSafeInteger,
  parseRevision,
  parseSha,
  parseTarget,
  parseTargetCatalog,
  requireExactKeys,
  type JsonObject,
} from "./target-validation.ts";
export type {
  DocumentationVerificationTarget,
  KnowledgeVerificationTarget,
  MaintainedAgentContentTarget,
  VerificationTarget,
} from "./types.ts";

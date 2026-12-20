export {
  discoverVerificationTargetCatalog,
  isKnowledgeCatalogPath,
  readKnowledgeBaseCatalogs,
  type KnowledgeCatalogInputs,
} from "./catalog.ts";
export {
  parseJsonObject,
  parseNonEmptyExactReviewTargetIds,
  parseNonEmptyString,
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

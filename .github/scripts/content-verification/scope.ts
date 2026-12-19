import type { FindingClassification } from "../verification-finding-reducer/finding-events.ts";

export const contentVerificationScopes = [
  "time-sensitive-knowledge",
  "evergreen-knowledge",
  "maintained-agent-content",
] as const;

export type ContentVerificationScope =
  (typeof contentVerificationScopes)[number];

export const CONTENT_VERIFICATION_MANIFEST_FILENAME =
  "content-verification-targets.json";
export const CONTENT_VERIFICATION_FINDING_HEADING =
  "Content verification finding";

export const CONTENT_VERIFICATION_ALLOWED_CLASSIFICATIONS = [
  "modification-required",
  "verification-inconclusive",
] as const satisfies readonly FindingClassification[];

export type ContentVerificationPublicationMetadata = {
  readonly allowedClassifications: readonly FindingClassification[];
  readonly heading: string;
  readonly scopeName: string;
  readonly workflow: string;
};

const SCOPE_PUBLICATION_METADATA = {
  "evergreen-knowledge": {
    allowedClassifications: CONTENT_VERIFICATION_ALLOWED_CLASSIFICATIONS,
    heading: CONTENT_VERIFICATION_FINDING_HEADING,
    scopeName: "evergreen Knowledge",
    workflow: "verify-evergreen-knowledge",
  },
  "maintained-agent-content": {
    allowedClassifications: CONTENT_VERIFICATION_ALLOWED_CLASSIFICATIONS,
    heading: CONTENT_VERIFICATION_FINDING_HEADING,
    scopeName: "maintained Agent content",
    workflow: "verify-maintained-agent-content",
  },
  "time-sensitive-knowledge": {
    allowedClassifications: CONTENT_VERIFICATION_ALLOWED_CLASSIFICATIONS,
    heading: CONTENT_VERIFICATION_FINDING_HEADING,
    scopeName: "time-sensitive Knowledge",
    workflow: "verify-time-sensitive-knowledge",
  },
} as const satisfies Record<
  ContentVerificationScope,
  ContentVerificationPublicationMetadata
>;

export function parseContentVerificationScope(
  value: string,
): ContentVerificationScope {
  const matched = contentVerificationScopes.find((scope) => scope === value);
  if (matched === undefined) {
    throw new Error(
      `Content verification scope must be one of: ${contentVerificationScopes.join(", ")}.`,
    );
  }
  return matched;
}

export function getContentVerificationPublicationMetadata(
  scope: ContentVerificationScope,
): ContentVerificationPublicationMetadata {
  return SCOPE_PUBLICATION_METADATA[scope];
}

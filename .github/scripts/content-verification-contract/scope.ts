export const verificationScopes = [
  "time-sensitive-knowledge",
  "evergreen-knowledge",
  "maintained-agent-content",
  "document-quality",
] as const;

export type VerificationScope = (typeof verificationScopes)[number];

export type FullCatalogVerificationScope = Exclude<
  VerificationScope,
  "document-quality"
>;

export function parseVerificationScope(value: string): VerificationScope {
  const matched = verificationScopes.find((scope) => scope === value);
  if (matched === undefined) {
    throw new Error(
      `Verification scope must be one of: ${verificationScopes.join(", ")}.`,
    );
  }
  return matched;
}

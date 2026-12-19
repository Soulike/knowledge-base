import type { KnowledgeType } from "@knowledge-base/knowledge-catalog-validation";

export type DocumentationVerificationTarget = {
  files: string[];
  id: string;
  kind: "documentation";
};

export type MaintainedAgentContentTarget = {
  files: string[];
  id: string;
  kind: "agent-content" | "shared-reference" | "skill";
};

export type KnowledgeVerificationTarget = {
  files: string[];
  id: string;
  kind: "knowledge";
  knowledgeType: KnowledgeType;
};

export type VerificationTarget =
  | DocumentationVerificationTarget
  | KnowledgeVerificationTarget
  | MaintainedAgentContentTarget;

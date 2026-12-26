import { createHash } from "node:crypto";

import type { FindingClassification } from "../verification-finding-reducer/finding-events.ts";

export const contentVerificationScopes = [
  "time-sensitive-knowledge",
  "evergreen-knowledge",
  "maintained-agent-content",
] as const;

export type ContentVerificationScope =
  (typeof contentVerificationScopes)[number];

type ContentVerificationBatchPolicy =
  | {
      readonly cadence: "monthly";
      readonly bucketCount: number;
      readonly daysOfMonth: readonly [number];
    }
  | {
      readonly cadence: "twice-monthly";
      readonly bucketCount: 2;
      readonly daysOfMonth: readonly [number, number];
    };

// The compiled workflow boundary test binds each cron to these UTC calendar
// windows: one run per month for the rotation, or one per half-month.
const SCOPE_BATCH_POLICY: Readonly<
  Record<ContentVerificationScope, ContentVerificationBatchPolicy>
> = {
  "evergreen-knowledge": {
    cadence: "monthly",
    bucketCount: 3,
    daysOfMonth: [8],
  },
  "maintained-agent-content": {
    cadence: "monthly",
    bucketCount: 3,
    daysOfMonth: [15],
  },
  "time-sensitive-knowledge": {
    cadence: "twice-monthly",
    bucketCount: 2,
    daysOfMonth: [1, 15],
  },
};

type ContentVerificationBucket = {
  mode: "bucket";
  bucketCount: number;
  bucketIndex: number;
};

type ContentVerificationAutoBatch = ContentVerificationBucket & {
  selectedBy: "auto";
  resolvedAt: string;
};

export type ContentVerificationBatch =
  | { mode: "all" }
  | ContentVerificationAutoBatch
  | (ContentVerificationBucket & { selectedBy: "manual" });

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

export function getContentVerificationBatchPolicy(
  scope: ContentVerificationScope,
): ContentVerificationBatchPolicy {
  return SCOPE_BATCH_POLICY[scope];
}

export function isContentVerificationBucketIndex(
  value: unknown,
  bucketCount: number,
): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 1 &&
    value <= bucketCount
  );
}

export function contentVerificationTargetBucket(
  targetId: string,
  bucketCount: number,
): number {
  const digest = createHash("sha256").update(targetId, "utf8").digest();
  return (digest.readUInt32BE(0) % bucketCount) + 1;
}

export function parseContentVerificationUtcInstant(
  value: unknown,
  description: string,
): Date {
  if (typeof value === "string") {
    const match =
      /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,3}))?Z$/u.exec(value);
    if (match !== null) {
      const [, seconds, fraction = ""] = match;
      const instant = new Date(value);
      // Date can normalize impossible calendar dates instead of rejecting them.
      if (
        Number.isFinite(instant.getTime()) &&
        instant.toISOString() === `${seconds}.${fraction.padEnd(3, "0")}Z`
      ) {
        return instant;
      }
    }
  }
  throw new Error(
    `${description} must be a valid ISO-8601 UTC timestamp ending in Z.`,
  );
}

export function resolveContentVerificationAutoBatch(
  scope: ContentVerificationScope,
  instant: Date,
): ContentVerificationAutoBatch {
  const policy = getContentVerificationBatchPolicy(scope);
  return {
    mode: "bucket",
    bucketCount: policy.bucketCount,
    bucketIndex: autoBucketIndex(policy, instant),
    selectedBy: "auto",
    resolvedAt: instant.toISOString(),
  };
}

function autoBucketIndex(
  policy: ContentVerificationBatchPolicy,
  instant: Date,
): number {
  switch (policy.cadence) {
    case "monthly": {
      const calendarMonth =
        instant.getUTCFullYear() * 12 + instant.getUTCMonth();
      return (calendarMonth % policy.bucketCount) + 1;
    }
    case "twice-monthly":
      return instant.getUTCDate() < policy.daysOfMonth[1] ? 1 : 2;
  }
}

const SHA_PATTERN = /^[0-9a-f]{40}$/u;
const DEFAULT_FINDING_HEADING = "Automated verification finding";

export type FindingClassification =
  "modification-required" | "verification-inconclusive";

export type VerificationFinding = {
  classification: FindingClassification;
  finding: string;
  findingId: string;
  relatedTargetIds: string[];
  targetId: string;
};

const CLASSIFICATION_NAMES = {
  "modification-required": "modification required",
  "verification-inconclusive": "verification inconclusive",
} as const satisfies Record<FindingClassification, string>;

export type VerificationPublicationSpec = {
  allowedClassifications: readonly FindingClassification[];
  heading?: string;
  revision: string;
  scope: string;
  scopeName: string;
  workflow: string;
};

type FindingRecord = {
  classification: FindingClassification;
  relatedTargets: string[];
  revision: string;
  scope: string;
  target: string;
  version: 1;
  workflow: string;
};

export type FindingIssue = {
  authorLogin: string;
  body: string;
  labels: string[];
  number: string;
  pullRequest: boolean;
  state: "closed" | "open";
  title: string;
};

export type FindingIssueRepository = {
  createIssue(input: {
    assignees: string[];
    body: string;
    labels: string[];
    title: string;
  }): Promise<FindingIssue>;
  listOpenIssues(labels: string[]): Promise<FindingIssue[]>;
};

export type FindingPublicationContext = {
  runUrl: string;
};

export type FindingPublicationResult = {
  created: FindingIssue[];
  suppressed: Array<{
    findingId: string;
    issueNumber: string;
    reason: "publication_race";
  }>;
};

function fail(message: string): never {
  throw new Error(`Verification publication: ${message}`);
}

function validateSpec(
  spec: VerificationPublicationSpec,
): ReadonlySet<FindingClassification> {
  if (!SHA_PATTERN.test(spec.revision)) {
    fail("spec revision must be a lowercase 40-character Git SHA.");
  }
  if (spec.scope.trim().length === 0) {
    fail("spec scope must be a non-empty string.");
  }
  if (spec.scopeName.trim().length === 0) {
    fail("spec scopeName must be a non-empty string.");
  }
  if (spec.workflow.trim().length === 0) {
    fail("spec workflow must be a non-empty string.");
  }
  if (
    spec.heading !== undefined &&
    (spec.heading.trim().length === 0 || /[\r\n]/u.test(spec.heading))
  ) {
    fail("spec heading must be a non-empty single-line string.");
  }
  if (spec.allowedClassifications.length === 0) {
    fail("spec allowedClassifications must be non-empty.");
  }
  const allowed = new Set<FindingClassification>();
  for (const classification of spec.allowedClassifications) {
    if (
      classification !== "modification-required" &&
      classification !== "verification-inconclusive"
    ) {
      fail(
        "spec allowedClassifications must contain only modification-required or verification-inconclusive.",
      );
    }
    allowed.add(classification);
  }
  return allowed;
}

function removeControlCharacters(value: string): string {
  return [...value]
    .filter((character) => {
      const codePoint = character.codePointAt(0) ?? 0;
      return character === "\n" || character === "\t" || codePoint >= 32;
    })
    .filter((character) => character.codePointAt(0) !== 127)
    .join("");
}

function safeIssueText(value: string): string {
  return removeControlCharacters(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replace(/@(?=[\p{L}\p{N}_-])/gu, "@\u200b");
}

function quotedIssueText(value: string): string {
  return safeIssueText(value)
    .split("\n")
    .map((line) => `> ${line}`)
    .join("\n");
}

function record(
  spec: VerificationPublicationSpec,
  finding: VerificationFinding,
): FindingRecord {
  return {
    classification: finding.classification,
    relatedTargets: [...finding.relatedTargetIds].sort(),
    revision: spec.revision,
    scope: spec.scope,
    target: finding.targetId,
    version: 1,
    workflow: spec.workflow,
  };
}

function marker(value: FindingRecord): string {
  return `<!-- content-verification-finding: ${JSON.stringify(value)} -->`;
}

function parseMarker(
  body: string,
  allowedClassifications: ReadonlySet<FindingClassification>,
): FindingRecord | undefined {
  const match = /^<!-- content-verification-finding: (\{[^\n]+\}) -->/u.exec(
    body,
  );
  if (!match?.[1]) {
    return undefined;
  }
  let value: unknown;
  try {
    value = JSON.parse(match[1]) as unknown;
  } catch {
    return undefined;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return undefined;
  }
  const candidate = value as Record<string, unknown>;
  const keys = Object.keys(candidate);
  const expectedKeys = new Set([
    "classification",
    "relatedTargets",
    "revision",
    "scope",
    "target",
    "version",
    "workflow",
  ]);
  if (
    keys.length !== expectedKeys.size ||
    keys.some((key) => !expectedKeys.has(key))
  ) {
    return undefined;
  }
  if (
    candidate.version !== 1 ||
    typeof candidate.workflow !== "string" ||
    typeof candidate.scope !== "string" ||
    typeof candidate.target !== "string" ||
    typeof candidate.revision !== "string" ||
    !Array.isArray(candidate.relatedTargets) ||
    (candidate.classification !== "modification-required" &&
      candidate.classification !== "verification-inconclusive")
  ) {
    return undefined;
  }
  if (!allowedClassifications.has(candidate.classification)) {
    return undefined;
  }
  const relatedTargets: string[] = [];
  for (const target of candidate.relatedTargets) {
    if (typeof target !== "string") {
      return undefined;
    }
    relatedTargets.push(target);
  }
  return {
    classification: candidate.classification,
    relatedTargets,
    revision: candidate.revision,
    scope: candidate.scope,
    target: candidate.target,
    version: 1,
    workflow: candidate.workflow,
  };
}

function labels(finding: VerificationFinding): string[] {
  return finding.classification === "modification-required"
    ? ["automated-verification", "modification-required"]
    : ["automated-verification", "ready-for-human"];
}

function issueTitle(
  spec: VerificationPublicationSpec,
  finding: VerificationFinding,
): string {
  return `[${spec.scopeName} ${CLASSIFICATION_NAMES[finding.classification]}] ${safeIssueText(finding.targetId)}`.slice(
    0,
    256,
  );
}

function issueBody(
  spec: VerificationPublicationSpec,
  finding: VerificationFinding,
  context: FindingPublicationContext,
): string {
  const relatedTargets = finding.relatedTargetIds.length
    ? [...finding.relatedTargetIds]
        .sort()
        .map((targetId) => `- \`${safeIssueText(targetId)}\``)
        .join("\n")
    : "None.";
  const maintainerResponse =
    finding.classification === "modification-required"
      ? "Apply the smallest coherent correction described by the finding across the primary and related targets, preserve the behavior that remains necessary, validate the affected responsibility as a whole, and close this issue when the repository contains one current account."
      : "Determine whether the finding requires a content change. If no change is needed, record the evidence and the condition that would require revalidation before closing the issue; otherwise make the coherent content change and then close it.";
  const heading = spec.heading?.trim() ?? DEFAULT_FINDING_HEADING;
  return `${marker(record(spec, finding))}

# ${heading}

- Classification: ${finding.classification}
- Scope: ${spec.scopeName}
- Primary target: \`${safeIssueText(finding.targetId)}\`
- Revision: \`${spec.revision}\`
- Run: [${context.runUrl}](${context.runUrl})

## Related targets

${relatedTargets}

## Finding

${quotedIssueText(finding.finding)}

## Maintainer response

${maintainerResponse}`;
}

function sameRecord(left: FindingRecord, right: FindingRecord): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

function comparableBody(body: string): string {
  return body.replace(
    /^- Run: \[[^\]]+\]\(https:\/\/github\.com\/[^\s)]+\/actions\/runs\/\d+\)$/mu,
    "- Run: <workflow run>",
  );
}

async function findExactOpenIssue(
  repository: FindingIssueRepository,
  findingLabels: string[],
  expectedRecord: FindingRecord,
  title: string,
  body: string,
  allowedClassifications: ReadonlySet<FindingClassification>,
): Promise<FindingIssue | undefined> {
  const issues = await repository.listOpenIssues(findingLabels);
  return issues.find((issue) => {
    const existingRecord = parseMarker(issue.body, allowedClassifications);
    const existingLabels = new Set(issue.labels);
    return (
      issue.state === "open" &&
      !issue.pullRequest &&
      issue.authorLogin === "github-actions[bot]" &&
      findingLabels.every((label) => existingLabels.has(label)) &&
      issue.title === title &&
      existingRecord !== undefined &&
      sameRecord(existingRecord, expectedRecord) &&
      comparableBody(issue.body) === comparableBody(body)
    );
  });
}

export async function publishVerificationFindings(
  spec: VerificationPublicationSpec,
  findings: readonly VerificationFinding[],
  context: FindingPublicationContext,
  repository: FindingIssueRepository,
): Promise<FindingPublicationResult> {
  const allowedClassifications = validateSpec(spec);
  for (const finding of findings) {
    if (!allowedClassifications.has(finding.classification)) {
      fail(
        `finding classification '${finding.classification}' is not allowed; permitted classifications: ${[...allowedClassifications].join(", ")}.`,
      );
    }
  }
  const result: FindingPublicationResult = { created: [], suppressed: [] };
  for (const finding of findings) {
    const findingLabels = labels(finding);
    const expectedRecord = record(spec, finding);
    const title = issueTitle(spec, finding);
    const body = issueBody(spec, finding, context);
    const duplicate = await findExactOpenIssue(
      repository,
      findingLabels,
      expectedRecord,
      title,
      body,
      allowedClassifications,
    );
    if (duplicate) {
      result.suppressed.push({
        findingId: finding.findingId,
        issueNumber: duplicate.number,
        reason: "publication_race",
      });
      continue;
    }
    result.created.push(
      await repository.createIssue({
        assignees: ["Soulike"],
        body,
        labels: findingLabels,
        title,
      }),
    );
  }
  return result;
}

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { reduceFindingEvents } from "./finding-events.ts";
import type { VerificationManifest } from "./manifest.ts";

const manifest: VerificationManifest = {
  revision: "a".repeat(40),
  reviewTargetIds: ["knowledge/a.md"],
  scope: "time-sensitive-knowledge",
  targetCatalog: [
    {
      files: ["knowledge/a.md"],
      id: "knowledge/a.md",
      kind: "knowledge",
      knowledgeType: "time-sensitive",
    },
    {
      files: ["knowledge/b.md"],
      id: "knowledge/b.md",
      kind: "knowledge",
      knowledgeType: "evergreen",
    },
    {
      files: ["skills/check/SKILL.md"],
      id: "skills/check/SKILL.md",
      kind: "skill",
    },
  ],
};

function output(items: unknown[]): unknown {
  return { errors: [], items };
}

function add(overrides: Record<string, unknown> = {}) {
  return {
    type: "add_finding",
    finding_id: "duplicate-owner",
    target_id: "knowledge/a.md",
    classification: "modification-required",
    finding: "The same rule is maintained by two canonical owners.",
    related_target_ids: "skills/check/SKILL.md, knowledge/b.md",
    ...overrides,
  };
}

describe("reduceFindingEvents", () => {
  it("replays add, full replacement update, and delete events in order", () => {
    assert.deepEqual(
      reduceFindingEvents(
        manifest,
        output([
          add(),
          {
            type: "add_finding",
            finding_id: "obsolete-qualification",
            target_id: "knowledge/a.md",
            classification: "verification-inconclusive",
            finding: "The qualification may no longer be necessary.",
          },
          {
            type: "update_finding",
            finding_id: "duplicate-owner",
            target_id: "knowledge/a.md",
            classification: "modification-required",
            finding:
              "Keep one canonical owner and replace the other account with an inline dependency at the point of use.",
            related_target_ids: "knowledge/b.md",
          },
          {
            type: "delete_finding",
            finding_id: "obsolete-qualification",
          },
        ]),
      ),
      [
        {
          classification: "modification-required",
          finding:
            "Keep one canonical owner and replace the other account with an inline dependency at the point of use.",
          findingId: "duplicate-owner",
          relatedTargetIds: ["knowledge/b.md"],
          targetId: "knowledge/a.md",
        },
      ],
    );
  });

  it("accepts a terminal noop when review has no active findings", () => {
    const noop = {
      type: "noop",
      message: "Review completed with no findings.",
    };
    assert.deepEqual(reduceFindingEvents(manifest, output([noop])), []);
    assert.deepEqual(
      reduceFindingEvents(
        manifest,
        output([
          add(),
          add({ finding_id: "covered-by-history" }),
          { type: "delete_finding", finding_id: "duplicate-owner" },
          { type: "delete_finding", finding_id: "covered-by-history" },
          noop,
        ]),
      ),
      [],
    );
  });

  it("rejects missing, conflicting, malformed, or nonterminal noop declarations", () => {
    const noop = { type: "noop", message: "No action is needed." };
    for (const items of [
      [],
      [add(), { type: "delete_finding", finding_id: "duplicate-owner" }],
      [add(), noop],
      [noop, add()],
      [noop, noop],
      [{ type: "noop", message: " " }],
      [{ ...noop, target_id: "knowledge/a.md" }],
    ]) {
      assert.throws(
        () => reduceFindingEvents(manifest, output(items)),
        /Content verification findings/u,
      );
    }
  });

  it("rejects earlier findings when missing tools or data make the review incomplete", () => {
    for (const type of ["report_missing_tool", "report_missing_data"]) {
      assert.throws(
        () =>
          reduceFindingEvents(
            manifest,
            output([
              add(),
              {
                type,
                reason:
                  "Required review capability or target data unavailable.",
              },
            ]),
          ),
        /Agent reported incomplete work/u,
      );
    }
  });

  it("rejects targets outside the trusted manifest boundaries", () => {
    for (const event of [
      add({ target_id: "knowledge/b.md" }),
      add({ related_target_ids: "knowledge/unknown.md" }),
      add({ related_target_ids: "knowledge/a.md" }),
    ]) {
      assert.throws(
        () => reduceFindingEvents(manifest, output([event])),
        /Content verification findings/u,
      );
    }
  });

  it("rejects duplicate adds and mutations without an active finding", () => {
    for (const events of [
      [add(), add()],
      [
        {
          ...add(),
          type: "update_finding",
        },
      ],
      [{ type: "delete_finding", finding_id: "not-added" }],
      [add(), { type: "delete_finding", finding_id: "duplicate-owner" }, add()],
      [
        add(),
        { type: "delete_finding", finding_id: "duplicate-owner" },
        { type: "delete_finding", finding_id: "duplicate-owner" },
      ],
      [
        add(),
        { type: "delete_finding", finding_id: "duplicate-owner" },
        { ...add(), type: "update_finding" },
      ],
    ]) {
      assert.throws(
        () => reduceFindingEvents(manifest, output(events)),
        /Content verification findings/u,
      );
    }
  });

  it("preserves several independent findings with mixed classifications", () => {
    assert.deepEqual(
      reduceFindingEvents(
        manifest,
        output([
          add(),
          add({
            finding_id: "unconfirmed-constraint",
            classification: "verification-inconclusive",
            finding: "The current source does not confirm this constraint.",
            related_target_ids: undefined,
          }),
        ]),
      ).map(({ classification, findingId }) => ({ classification, findingId })),
      [
        {
          classification: "modification-required",
          findingId: "duplicate-owner",
        },
        {
          classification: "verification-inconclusive",
          findingId: "unconfirmed-constraint",
        },
      ],
    );
  });

  it("ignores runtime envelope metadata without forwarding it into reduced findings", () => {
    assert.deepEqual(
      reduceFindingEvents(
        manifest,
        output([
          add({
            output_id: "so_2rNcXN0vTCO_",
            runtime_envelope: { transport: "external" },
          }),
          add({
            finding_id: "kept-add",
            finding: "Unmodified finding prose.",
            related_target_ids: undefined,
            output_id: "so_keptAdd00001",
            runtime_envelope: { kept: true },
          }),
          add({
            finding_id: "to-delete",
            output_id: "so_deleteTarget",
          }),
          {
            ...add(),
            type: "update_finding",
            finding: "Updated finding prose.",
            related_target_ids: undefined,
            output_id: "custom-envelope-id",
          },
          {
            type: "delete_finding",
            finding_id: "to-delete",
            output_id: "so_deletedEvent",
          },
        ]),
      ),
      [
        {
          classification: "modification-required",
          finding: "Updated finding prose.",
          findingId: "duplicate-owner",
          relatedTargetIds: [],
          targetId: "knowledge/a.md",
        },
        {
          classification: "modification-required",
          finding: "Unmodified finding prose.",
          findingId: "kept-add",
          relatedTargetIds: [],
          targetId: "knowledge/a.md",
        },
      ],
    );
    assert.deepEqual(
      reduceFindingEvents(
        manifest,
        output([
          {
            type: "noop",
            message: "No findings.",
            output_id: "so_noopEvent001",
            runtime_envelope: "ignored",
          },
        ]),
      ),
      [],
    );
  });

  it("fails closed at the Agent-output artifact boundary", () => {
    for (const candidate of [
      { errors: ["invalid item"], items: [] },
      output([
        { type: "report_incomplete", reason: "Selected target unreadable." },
      ]),
      output([{ type: "noop" }]),
      { errors: [], items: "not-an-array" },
    ]) {
      assert.throws(
        () => reduceFindingEvents(manifest, candidate),
        /Content verification findings/u,
      );
    }

    for (const candidate of [
      output([{ ...add(), message: "No action is needed." }]),
      output([add(), { ...add(), type: "update_finding", reason: "Blocked." }]),
      output([
        add(),
        {
          type: "delete_finding",
          finding_id: "duplicate-owner",
          finding: "Unexpected prose.",
        },
        { type: "noop", message: "No findings." },
      ]),
    ]) {
      assert.throws(
        () => reduceFindingEvents(manifest, candidate),
        /Content verification findings: .* contains conflicting fields:/u,
      );
    }
  });

  it("restricts document-quality findings to modification-required while preserving inconclusive findings for other scopes", () => {
    const documentQualityManifest: VerificationManifest = {
      revision: "a".repeat(40),
      reviewTargetIds: ["README.md"],
      scope: "document-quality",
      selection: {
        basis: "since-days",
        mode: "changed",
        sinceDays: 8,
        windowEnd: "2026-12-19T12:00:00Z",
        windowStart: "2026-12-11T12:00:00Z",
      },
      targetCatalog: [
        { files: ["README.md"], id: "README.md", kind: "documentation" },
        ...manifest.targetCatalog,
      ],
      targetChanges: [
        {
          changedFiles: ["README.md"],
          commitCount: 1,
          commits: [
            {
              committedAt: "2026-12-18T10:00:00Z",
              sha: "1".repeat(40),
              subject: "docs: update README",
            },
          ],
          targetId: "README.md",
        },
      ],
    };

    assert.deepEqual(
      reduceFindingEvents(
        documentQualityManifest,
        output([
          add({
            classification: "modification-required",
            finding_id: "readme-contradiction",
            related_target_ids: "skills/check/SKILL.md",
            target_id: "README.md",
          }),
        ]),
      ),
      [
        {
          classification: "modification-required",
          finding: "The same rule is maintained by two canonical owners.",
          findingId: "readme-contradiction",
          relatedTargetIds: ["skills/check/SKILL.md"],
          targetId: "README.md",
        },
      ],
    );

    assert.throws(
      () =>
        reduceFindingEvents(
          documentQualityManifest,
          output([
            add({
              classification: "verification-inconclusive",
              finding_id: "inconclusive-add",
              related_target_ids: undefined,
              target_id: "README.md",
            }),
          ]),
        ),
      /document-quality findings must use classification modification-required/u,
    );

    assert.throws(
      () =>
        reduceFindingEvents(
          documentQualityManifest,
          output([
            add({
              classification: "modification-required",
              finding_id: "downgraded-update",
              related_target_ids: undefined,
              target_id: "README.md",
            }),
            {
              type: "update_finding",
              finding_id: "downgraded-update",
              target_id: "README.md",
              classification: "verification-inconclusive",
              finding: "Cannot downgrade to inconclusive in document-quality.",
            },
          ]),
        ),
      /document-quality findings must use classification modification-required/u,
    );

    for (const scope of [
      "evergreen-knowledge",
      "maintained-agent-content",
    ] as const) {
      const targetId =
        scope === "evergreen-knowledge"
          ? "knowledge/b.md"
          : "skills/check/SKILL.md";
      const scopeManifest: VerificationManifest = {
        revision: manifest.revision,
        reviewTargetIds: [targetId],
        scope,
        targetCatalog: manifest.targetCatalog,
      };
      assert.equal(
        reduceFindingEvents(
          scopeManifest,
          output([
            add({
              classification: "verification-inconclusive",
              finding_id: `${scope}-inconclusive`,
              related_target_ids: undefined,
              target_id: targetId,
            }),
          ]),
        )[0]?.classification,
        "verification-inconclusive",
      );
    }
  });

  it("accepts terminal noop and rejects findings on an empty document-quality review window", () => {
    const quietManifest: VerificationManifest = {
      revision: "a".repeat(40),
      reviewTargetIds: [],
      scope: "document-quality",
      selection: {
        basis: "since-days",
        mode: "changed",
        sinceDays: 8,
        windowEnd: "2026-12-19T12:00:00Z",
        windowStart: "2026-12-11T12:00:00Z",
      },
      targetCatalog: manifest.targetCatalog,
      targetChanges: [],
    };

    assert.deepEqual(
      reduceFindingEvents(
        quietManifest,
        output([{ type: "noop", message: "No targets changed in window." }]),
      ),
      [],
    );
    assert.throws(
      () =>
        reduceFindingEvents(
          quietManifest,
          output([add({ related_target_ids: undefined })]),
        ),
      /outside the review subset/u,
    );
    assert.throws(
      () => reduceFindingEvents(quietManifest, output([])),
      /empty finding result requires a terminal noop/u,
    );
  });
});

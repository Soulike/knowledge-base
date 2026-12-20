import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  reduceFindingEvents,
  type ReduceFindingEventsInput,
} from "./finding-events.ts";

const defaultInput: ReduceFindingEventsInput = {
  allowedClassifications: [
    "modification-required",
    "verification-inconclusive",
  ],
  catalogTargetIds: [
    "knowledge/a.md",
    "knowledge/b.md",
    "skills/check/SKILL.md",
  ],
  reviewTargetIds: ["knowledge/a.md"],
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
        defaultInput,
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
    assert.deepEqual(reduceFindingEvents(defaultInput, output([noop])), []);
    assert.deepEqual(
      reduceFindingEvents(
        defaultInput,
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
        () => reduceFindingEvents(defaultInput, output(items)),
        /Verification findings/u,
      );
    }
  });

  it("rejects earlier findings when missing tools or data make the review incomplete", () => {
    for (const type of [
      "report_incomplete",
      "report_missing_tool",
      "report_missing_data",
    ]) {
      assert.throws(
        () =>
          reduceFindingEvents(
            defaultInput,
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

  it("rejects targets outside the trusted review and catalog boundaries", () => {
    for (const event of [
      add({ target_id: "knowledge/b.md" }),
      add({ related_target_ids: "knowledge/unknown.md" }),
      add({ related_target_ids: "knowledge/a.md" }),
      add({ related_target_ids: "knowledge/b.md, knowledge/b.md" }),
      add({ related_target_ids: "knowledge/b.md, " }),
    ]) {
      assert.throws(
        () => reduceFindingEvents(defaultInput, output([event])),
        /Verification findings/u,
      );
    }
  });

  it("rejects duplicate adds and mutations without an active finding", () => {
    for (const events of [
      [add(), add()],
      [{ ...add(), type: "update_finding" }],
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
        () => reduceFindingEvents(defaultInput, output(events)),
        /Verification findings/u,
      );
    }
  });

  it("enforces UTF-16 length ceilings and finding_id syntax", () => {
    for (const event of [
      add({ finding_id: "-leading-hyphen" }),
      add({ finding_id: "space in id" }),
      add({ finding_id: "a".repeat(121) }),
      add({ target_id: "a".repeat(1001) }),
      add({ finding: "a".repeat(12001) }),
      add({ related_target_ids: "a".repeat(12001) }),
      { type: "noop", message: "a".repeat(65001) },
    ]) {
      assert.throws(
        () => reduceFindingEvents(defaultInput, output([event])),
        /Verification findings/u,
      );
    }
  });

  it("preserves several independent findings with mixed classifications", () => {
    assert.deepEqual(
      reduceFindingEvents(
        defaultInput,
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
        defaultInput,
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
        defaultInput,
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

  it("fails closed at the Agent-output artifact boundary and rejects conflicting fields", () => {
    for (const candidate of [
      { errors: ["invalid item"], items: [] },
      output([
        { type: "report_incomplete", reason: "Selected target unreadable." },
      ]),
      output([{ type: "noop" }]),
      { errors: [], items: "not-an-array" },
    ]) {
      assert.throws(
        () => reduceFindingEvents(defaultInput, candidate),
        /Verification findings/u,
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
        () => reduceFindingEvents(defaultInput, candidate),
        /Verification findings: .* contains conflicting fields:/u,
      );
    }
  });

  it("enforces caller-supplied allowedClassifications on both add and update", () => {
    const modificationOnlyInput: ReduceFindingEventsInput = {
      allowedClassifications: ["modification-required"],
      catalogTargetIds: ["README.md", "skills/check/SKILL.md"],
      reviewTargetIds: ["README.md"],
    };

    assert.deepEqual(
      reduceFindingEvents(
        modificationOnlyInput,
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
          modificationOnlyInput,
          output([
            add({
              classification: "verification-inconclusive",
              finding_id: "inconclusive-add",
              related_target_ids: undefined,
              target_id: "README.md",
            }),
          ]),
        ),
      /classification 'verification-inconclusive' is not allowed/u,
    );

    assert.throws(
      () =>
        reduceFindingEvents(
          modificationOnlyInput,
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
              finding: "Cannot downgrade to disallowed classification.",
            },
          ]),
        ),
      /classification 'verification-inconclusive' is not allowed/u,
    );

    assert.throws(
      () =>
        reduceFindingEvents(
          {
            ...modificationOnlyInput,
            allowedClassifications: [],
          },
          output([{ type: "noop", message: "No findings." }]),
        ),
      /allowedClassifications must be non-empty/u,
    );
  });

  it("accepts terminal noop and rejects findings on an empty review subset", () => {
    const emptyReviewInput: ReduceFindingEventsInput = {
      allowedClassifications: ["modification-required"],
      catalogTargetIds: ["knowledge/a.md"],
      reviewTargetIds: [],
    };

    assert.deepEqual(
      reduceFindingEvents(
        emptyReviewInput,
        output([{ type: "noop", message: "No targets changed." }]),
      ),
      [],
    );
    assert.throws(
      () =>
        reduceFindingEvents(
          emptyReviewInput,
          output([add({ related_target_ids: undefined })]),
        ),
      /outside the review subset/u,
    );
    assert.throws(
      () => reduceFindingEvents(emptyReviewInput, output([])),
      /empty finding result requires a terminal noop/u,
    );
  });
});

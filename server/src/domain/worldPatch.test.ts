import { describe, expect, it } from "vitest";

import { defaultPatchValidationContext } from "../content/patchValidationContext";
import { createInitialWorldState } from "./worldState";
import { applyWorldPatch, normalizeWorldPatch, WorldPatchValidationError } from "./worldPatch";

describe("world patch validation", () => {
  it("rejects unknown top-level fields", () => {
    expect(() =>
      normalizeWorldPatch(
        {
          actionId: "act_1",
          expectedWorldVersion: 1,
          publicFeedback: "ok",
          sql: "drop table"
        },
        defaultPatchValidationContext
      )
    ).toThrow(WorldPatchValidationError);
  });

  it("clamps numeric deltas", () => {
    const patch = normalizeWorldPatch(
      {
        actionId: "act_1",
        expectedWorldVersion: 1,
        statDelta: {
          mental: 30,
          pressure: -30
        },
        relationshipDelta: {
          npc_roommate_zhouqi: 20
        },
        publicFeedback: "ok"
      },
      defaultPatchValidationContext
    );

    expect(patch.statDelta?.mental).toBe(10);
    expect(patch.statDelta?.pressure).toBe(-10);
    expect(patch.relationshipDelta?.npc_roommate_zhouqi).toBe(10);
  });

  it("applies valid patches to the world state", () => {
    const world = createInitialWorldState();
    const patch = normalizeWorldPatch(
      {
        actionId: "act_1",
        expectedWorldVersion: 1,
        statDelta: {
          mental: -2,
          pressure: 4
        },
        relationshipDelta: {
          npc_senior_chenyue: 6
        },
        setFlags: {
          attended_lab_meeting: true
        },
        unlockNodeIds: ["node_lab_followup_chat"],
        publicFeedback: "ok"
      },
      defaultPatchValidationContext
    );

    const next = applyWorldPatch(world, patch);
    expect(next.player.mental).toBe(74);
    expect(next.player.pressure).toBe(38);
    expect(next.relationships.npc_senior_chenyue).toBe(6);
    expect(next.story.flags.attended_lab_meeting).toBe(true);
    expect(next.story.unlockedNodeIds).toContain("node_lab_followup_chat");
  });
});

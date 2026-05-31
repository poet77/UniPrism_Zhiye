import { describe, expect, it } from "vitest";

import { defaultStoryGraph } from "../content/storyContent";
import { createInitialWorldState } from "./worldState";
import { getAvailableStoryEdges, resolveAutoStoryTransition } from "./storyGraph";

describe("story graph evaluator", () => {
  it("does not advance before branch conditions are satisfied", () => {
    const world = createInitialWorldState();

    expect(getAvailableStoryEdges(world, defaultStoryGraph)).toHaveLength(0);
    expect(resolveAutoStoryTransition(world, defaultStoryGraph).story.currentNodeId).toBe("node_day_1_morning_start");
  });

  it("advances to the lab follow-up node when the white-listed node is unlocked and conditions match", () => {
    const world = createInitialWorldState();
    world.story.flags.attended_lab_meeting = true;
    world.story.unlockedNodeIds.push("node_lab_followup_chat");
    world.relationships.npc_senior_chenyue = 6;

    const next = resolveAutoStoryTransition(world, defaultStoryGraph);

    expect(next.story.currentNodeId).toBe("node_lab_followup_chat");
    expect(next.story.unlockedNodeIds).toContain("node_lab_followup_chat");
  });
});

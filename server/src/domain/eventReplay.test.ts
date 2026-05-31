import { describe, expect, it } from "vitest";

import { defaultStoryGraph } from "../content/storyContent";
import { replayWorldEvents } from "./eventReplay";

describe("event replay", () => {
  it("rebuilds world state from player actions and turn advances", () => {
    const replayed = replayWorldEvents(
      [
        {
          version: 1,
          eventType: "playthrough.created",
          eventPayload: { worldVersion: 1 },
          causationId: null
        },
        {
          version: 2,
          eventType: "player.action.submitted",
          eventPayload: {
            clientActionId: "act_lab_1",
            expectedWorldVersion: 1,
            eventId: "lab_meeting",
            allocatedEnergy: 2,
            inputMode: "text",
            userText: "我想问复现实验应该先看哪几篇论文。"
          },
          causationId: "act_lab_1"
        },
        {
          version: 2,
          eventType: "llm.patch.validated",
          eventPayload: {
            actionId: "act_lab_1",
            expectedWorldVersion: 1,
            relationshipDelta: {
              npc_senior_chenyue: 6
            },
            setFlags: {
              attended_lab_meeting: true
            },
            unlockNodeIds: ["node_lab_followup_chat"],
            publicFeedback: "ok"
          },
          causationId: "act_lab_1"
        },
        {
          version: 3,
          eventType: "turn.advance.requested",
          eventPayload: {
            clientTurnId: "turn_1",
            expectedWorldVersion: 2,
            mode: "next"
          },
          causationId: "turn_1"
        }
      ],
      { storyGraph: defaultStoryGraph }
    );

    expect(replayed.worldVersion).toBe(3);
    expect(replayed.world.story.currentNodeId).toBe("node_lab_followup_chat");
    expect(replayed.world.events.resolvedEventIds).toContain("lab_meeting");
    expect(replayed.world.time.dayPart).toBe("afternoon");
  });
});

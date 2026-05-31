import { describe, expect, it } from "vitest";

import { createNpcReplyMemoryDraft } from "./characterMemory";

describe("character memory drafts", () => {
  it("turns NPC replies into bounded interaction memories", () => {
    const memory = createNpcReplyMemoryDraft(
      {
        characterId: "npc_senior_chenyue",
        tone: "warm",
        text: "你这个问题问得很具体，像是认真准备过。",
        visibility: "player"
      },
      "evt_1"
    );

    expect(memory.characterId).toBe("npc_senior_chenyue");
    expect(memory.memoryType).toBe("interaction_summary");
    expect(memory.sourceEventIds).toEqual(["evt_1"]);
    expect(memory.salience).toBe(2);
  });
});

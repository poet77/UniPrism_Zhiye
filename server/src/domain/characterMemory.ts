import type { NpcReply } from "./worldPatch.js";

export type CharacterProfileDefinition = {
  id: string;
  displayName: string;
  role: "senior" | "roommate" | "teacher" | "system";
  persona: Record<string, unknown>;
  voiceStyle: string;
  publicProfile: string;
  privateFlags?: Record<string, boolean>;
};

export type CharacterMemoryType = "interaction_summary" | "player_preference" | "relationship_milestone";

export type CharacterMemoryDraft = {
  characterId: string;
  memoryType: CharacterMemoryType;
  summary: string;
  sourceEventIds: string[];
  salience: number;
};

export function createNpcReplyMemoryDraft(reply: NpcReply, sourceEventId: string): CharacterMemoryDraft {
  return {
    characterId: reply.characterId,
    memoryType: "interaction_summary",
    summary: reply.text.slice(0, 500),
    sourceEventIds: [sourceEventId],
    salience: reply.tone === "urgent" || reply.tone === "cold" ? 3 : 2
  };
}

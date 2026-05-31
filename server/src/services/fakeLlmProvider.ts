import type { WorldState } from "../domain/worldState.js";
import type { WorldPatch } from "../domain/worldPatch.js";

export type TextActionInput = {
  clientActionId: string;
  expectedWorldVersion: number;
  eventId: string;
  allocatedEnergy: number;
  inputMode: "energy_only" | "choice" | "text" | "voice_transcript";
  userText?: string;
  selectedChoice?: string;
  sourceAudioInputId?: string;
};

export type LlmProvider = {
  adjudicateTextAction(input: { world: WorldState; action: TextActionInput }): Promise<WorldPatch>;
};

export class FakeLlmProvider implements LlmProvider {
  async adjudicateTextAction(input: { world: WorldState; action: TextActionInput }): Promise<WorldPatch> {
    const { action } = input;

    if (action.eventId === "recover") {
      return {
        actionId: action.clientActionId,
        expectedWorldVersion: action.expectedWorldVersion,
        statDelta: {
          mental: 8,
          pressure: -6
        },
        publicFeedback: "你短暂离开屏幕，让状态回到更可工作的区间。",
        confidence: 1
      };
    }

    if (action.eventId === "lab_meeting") {
      return {
        actionId: action.clientActionId,
        expectedWorldVersion: action.expectedWorldVersion,
        statDelta: {
          mental: -1,
          pressure: 3
        },
        relationshipDelta: {
          npc_senior_chenyue: action.userText?.trim() ? 6 : 2
        },
        setFlags: {
          attended_lab_meeting: true
        },
        unlockNodeIds: ["node_lab_followup_chat"],
        npcReplies: [
          {
            characterId: "npc_senior_chenyue",
            tone: "warm",
            text: action.userText?.trim()
              ? "你这个问题问得很具体，像是认真准备过。"
              : "第一次旁听先记住大家怎么拆问题就行。",
            visibility: "player"
          }
        ],
        publicFeedback: "你完成了一次组会旁听，实验室方向理解上升；师兄注意到了你的准备程度。",
        confidence: 0.9
      };
    }

    if (action.eventId === "roommate_game") {
      return {
        actionId: action.clientActionId,
        expectedWorldVersion: action.expectedWorldVersion,
        statDelta: {
          pressure: -3
        },
        relationshipDelta: {
          npc_roommate_zhouqi: 4
        },
        setFlags: {
          roommate_boundary_set: true
        },
        npcReplies: [
          {
            characterId: "npc_roommate_zhouqi",
            tone: "warm",
            text: "行，那就按你说的，到点下线。",
            visibility: "player"
          }
        ],
        publicFeedback: "你接受了邀约但明确了边界，室友关系略有提升，也没有完全打乱计划。",
        confidence: 0.9
      };
    }

    return {
      actionId: action.clientActionId,
      expectedWorldVersion: action.expectedWorldVersion,
      statDelta: {
        mental: -Math.max(1, Math.min(3, action.allocatedEnergy - 1)),
        pressure: Math.min(10, action.allocatedEnergy * 2)
      },
      publicFeedback: "你完成了本次行动，目标推进了一小步，但压力也随投入上升。",
      confidence: 0.8
    };
  }
}

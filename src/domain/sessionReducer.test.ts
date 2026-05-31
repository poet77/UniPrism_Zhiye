import { describe, expect, it } from "vitest";

import { activeEvents } from "../content/gameContent";
import { gameSessionReducer, initialGameSessionState } from "./sessionReducer";

describe("game session reducer", () => {
  it("opens and confirms an active event", () => {
    const event = activeEvents.find((item) => item.id === "gpa_grind");
    expect(event).toBeDefined();

    const opened = gameSessionReducer(initialGameSessionState, { type: "open_event", event: event! });
    expect(opened.activeEventId).toBe("gpa_grind");
    expect(opened.allocatedEnergy).toBe(3);

    const confirmed = gameSessionReducer(opened, { type: "confirm_active_event" });
    expect(confirmed.activeEventId).toBeNull();
    expect(confirmed.result?.title).toBe("卷 GPA 已结算");
    expect(confirmed.remainingEnergy).toBe(9);
    expect(confirmed.resolvedEventIds).toContain("gpa_grind");
  });

  it("moves from morning to afternoon and blocks on passive event", () => {
    const advanced = gameSessionReducer(initialGameSessionState, { type: "end_turn" });

    expect(advanced.dayPart).toBe("afternoon");
    expect(advanced.currentPassiveId).toBe("course_platform_notice");
    expect(advanced.passiveQueue).toEqual(["course_platform_notice"]);
  });

  it("starts the remote queue after a remote turn advance result is acknowledged", () => {
    const advanced = gameSessionReducer(
      {
        ...initialGameSessionState,
        playthroughId: "play_1",
        worldVersion: 1,
        remoteStatus: "connected"
      },
      {
        type: "apply_remote_turn_result",
        response: {
          playthroughId: "play_1",
          newWorldVersion: 2,
          world: {
            time: { day: 1, dayPart: "afternoon" },
            player: {
              energy: { dailyMax: 12, remainingToday: 12 },
              mental: 76,
              pressure: 34,
              debuffs: []
            },
            goals: { currentGoalId: "join_lab" },
            story: {
              currentNodeId: "node_day_1_morning_start",
              unlockedNodeIds: ["node_day_1_morning_start"],
              flags: {}
            },
            relationships: {},
            events: {
              promptedSuddenIds: [],
              resolvedEventIds: [],
              deferredSuddenIds: []
            },
            queues: {
              passiveEventIds: ["course_platform_notice"],
              suddenEventIds: []
            }
          },
          result: {
            title: "时段已推进",
            feedback: "时段从 morning 推进到 afternoon。新增 1 个待处理事件。",
            npcReplies: []
          }
        }
      }
    );

    expect(advanced.currentPassiveId).toBe("course_platform_notice");
    expect(advanced.result?.title).toBe("时段已推进");

    const closed = gameSessionReducer(advanced, { type: "close_result" });
    expect(closed.currentPassiveId).toBe("course_platform_notice");
  });

  it("postpones evening sudden events into the visible event bar", () => {
    const evening = {
      ...initialGameSessionState,
      dayPart: "evening" as const,
      passiveQueue: [],
      suddenQueue: ["teacher_assignment", "roommate_game"],
      currentSuddenId: "teacher_assignment"
    };

    const postponed = gameSessionReducer(evening, { type: "postpone_sudden_event" });

    expect(postponed.currentSuddenId).toBe("roommate_game");
    expect(postponed.deferredSuddenIds).toContain("teacher_assignment");
    expect(postponed.suddenQueue).toEqual(["roommate_game"]);
  });
});

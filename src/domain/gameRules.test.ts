import { describe, expect, it } from "vitest";

import { activeEvents } from "../content/gameContent";
import { getQueuedEventsForPart, getVisibleEvents, resolveActiveEvent } from "./gameRules";

describe("game rules", () => {
  it("queues afternoon passive events on day one", () => {
    expect(
      getQueuedEventsForPart({
        nextPart: "afternoon",
        nextDay: 1,
        hasSleepDebt: false,
        promptedSuddenIds: [],
        resolvedEventIds: []
      })
    ).toEqual({
      passives: ["course_platform_notice"],
      suddens: []
    });
  });

  it("queues evening passive and unprompted sudden events", () => {
    expect(
      getQueuedEventsForPart({
        nextPart: "evening",
        nextDay: 1,
        hasSleepDebt: false,
        promptedSuddenIds: ["teacher_assignment"],
        resolvedEventIds: []
      })
    ).toEqual({
      passives: ["evening_pressure_notice"],
      suddens: ["roommate_game"]
    });
  });

  it("places deferred sudden events before routine events", () => {
    const visible = getVisibleEvents(activeEvents, "evening", ["roommate_game"], []);
    expect(visible.map((event) => event.id)).toEqual(["roommate_game", "self_study", "recover"]);
  });

  it("resolves a recovery event by improving mental state and lowering pressure", () => {
    const recover = activeEvents.find((event) => event.id === "recover");
    expect(recover).toBeDefined();

    const resolution = resolveActiveEvent({
      event: recover!,
      allocatedEnergy: 2,
      remainingEnergy: 7,
      mental: 70,
      pressure: 40,
      eventText: "",
      selectedChoice: 0
    });

    expect(resolution.remainingEnergy).toBe(5);
    expect(resolution.mental).toBe(80);
    expect(resolution.pressure).toBe(32);
    expect(resolution.result.title).toBe("恢复 已结算");
  });

  it("uses player choice text in action summaries", () => {
    const roommateGame = activeEvents.find((event) => event.id === "roommate_game");
    expect(roommateGame).toBeDefined();

    const resolution = resolveActiveEvent({
      event: roommateGame!,
      allocatedEnergy: 1,
      remainingEnergy: 4,
      mental: 76,
      pressure: 34,
      eventText: "",
      selectedChoice: 1
    });

    expect(resolution.result.summary).toBe("你的选择：玩一小时，到点下线");
  });
});

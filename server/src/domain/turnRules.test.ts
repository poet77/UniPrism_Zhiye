import { describe, expect, it } from "vitest";

import { createInitialWorldState } from "./worldState";
import { advanceWorldTurn, TurnAdvanceValidationError } from "./turnRules";

describe("turn rules", () => {
  it("advances from morning to afternoon and queues the course platform notice", () => {
    const result = advanceWorldTurn(createInitialWorldState(), "next");

    expect(result.world.time.dayPart).toBe("afternoon");
    expect(result.world.time.day).toBe(1);
    expect(result.world.queues.passiveEventIds).toEqual(["course_platform_notice"]);
  });

  it("requires an explicit rest choice when leaving evening", () => {
    const world = createInitialWorldState();
    world.time.dayPart = "evening";

    expect(() => advanceWorldTurn(world, "next")).toThrow(TurnAdvanceValidationError);
  });

  it("applies sleep debt when late night advances to the next morning", () => {
    const world = createInitialWorldState();
    world.time.dayPart = "late_night";

    const result = advanceWorldTurn(world, "next");

    expect(result.world.time.day).toBe(2);
    expect(result.world.time.dayPart).toBe("morning");
    expect(result.world.player.energy.dailyMax).toBe(9);
    expect(result.world.player.debuffs).toEqual(["熬夜疲劳"]);
    expect(result.world.queues.passiveEventIds).toEqual(["sleep_debt_morning"]);
  });
});

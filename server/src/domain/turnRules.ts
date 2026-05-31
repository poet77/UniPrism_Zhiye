import type { WorldState } from "./worldState.js";

export type TurnAdvanceMode = "next" | "rest_until_morning" | "enter_late_night";

export type TurnAdvanceRequest = {
  clientTurnId: string;
  expectedWorldVersion: number;
  mode: TurnAdvanceMode;
};

export type TurnAdvanceResult = {
  world: WorldState;
  summary: string;
  enqueuedPassiveEventIds: string[];
  enqueuedSuddenEventIds: string[];
};

export class TurnAdvanceValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TurnAdvanceValidationError";
  }
}

const dayPartOrder: WorldState["time"]["dayPart"][] = ["morning", "afternoon", "evening", "late_night"];

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function addUnique(items: string[], item: string) {
  return items.includes(item) ? items : [...items, item];
}

function getNextDayPart(dayPart: WorldState["time"]["dayPart"]) {
  const currentIndex = dayPartOrder.indexOf(dayPart);
  return dayPartOrder[currentIndex + 1] ?? null;
}

function getQueuedEventsForPart(input: {
  nextPart: WorldState["time"]["dayPart"];
  nextDay: number;
  hasSleepDebt: boolean;
  promptedSuddenIds: string[];
  resolvedEventIds: string[];
}) {
  const passiveEventIds: string[] = [];
  const suddenEventIds: string[] = [];

  if (input.nextPart === "afternoon" && input.nextDay === 1) {
    passiveEventIds.push("course_platform_notice");
  }
  if (input.nextPart === "evening") {
    passiveEventIds.push("evening_pressure_notice");
  }
  if (input.nextPart === "late_night") {
    passiveEventIds.push("late_night_warning");
  }
  if (input.nextPart === "morning" && input.nextDay > 1 && input.hasSleepDebt) {
    passiveEventIds.push("sleep_debt_morning");
  }
  if (input.nextPart === "evening") {
    for (const eventId of ["teacher_assignment", "roommate_game"]) {
      if (!input.promptedSuddenIds.includes(eventId) && !input.resolvedEventIds.includes(eventId)) {
        suddenEventIds.push(eventId);
      }
    }
  }

  return { passiveEventIds, suddenEventIds };
}

export function advanceWorldTurn(world: WorldState, mode: TurnAdvanceMode): TurnAdvanceResult {
  const next: WorldState = structuredClone(world);
  const target = resolveTargetTurn(next, mode);

  next.time.day = target.nextDay;
  next.time.dayPart = target.nextPart;

  if (target.nextPart === "morning") {
    const newDailyMax = target.fromLateNight ? 9 : 12;
    next.player.energy.dailyMax = newDailyMax;
    next.player.energy.remainingToday = newDailyMax;
    next.events.resolvedEventIds = [];
    next.events.deferredSuddenIds = [];
    next.player.debuffs = target.fromLateNight ? ["熬夜疲劳"] : [];
    next.player.mental = target.fromLateNight ? clamp(next.player.mental - 12, 0, 100) : clamp(next.player.mental + 5, 0, 100);
    next.player.pressure = target.fromLateNight
      ? clamp(next.player.pressure + 8, 0, 100)
      : clamp(next.player.pressure - 4, 0, 100);
  }

  if (target.enterLateNight) {
    next.player.debuffs = addUnique(next.player.debuffs, "熬夜疲劳");
    next.player.pressure = clamp(next.player.pressure + 8, 0, 100);
  }

  const queued = getQueuedEventsForPart({
    nextPart: target.nextPart,
    nextDay: target.nextDay,
    hasSleepDebt: target.fromLateNight,
    promptedSuddenIds: next.events.promptedSuddenIds,
    resolvedEventIds: next.events.resolvedEventIds
  });

  next.queues.passiveEventIds = queued.passiveEventIds;
  next.queues.suddenEventIds = queued.suddenEventIds;
  for (const eventId of queued.suddenEventIds) {
    next.events.promptedSuddenIds = addUnique(next.events.promptedSuddenIds, eventId);
  }

  return {
    world: next,
    summary: buildTurnSummary(world, next, queued.passiveEventIds, queued.suddenEventIds),
    enqueuedPassiveEventIds: queued.passiveEventIds,
    enqueuedSuddenEventIds: queued.suddenEventIds
  };
}

function resolveTargetTurn(world: WorldState, mode: TurnAdvanceMode) {
  if (mode === "rest_until_morning") {
    return {
      nextDay: world.time.day + 1,
      nextPart: "morning" as const,
      fromLateNight: false,
      enterLateNight: false
    };
  }

  if (mode === "enter_late_night") {
    if (world.time.dayPart !== "evening") {
      throw new TurnAdvanceValidationError("ENTER_LATE_NIGHT_REQUIRES_EVENING");
    }
    return {
      nextDay: world.time.day,
      nextPart: "late_night" as const,
      fromLateNight: false,
      enterLateNight: true
    };
  }

  if (world.time.dayPart === "evening") {
    throw new TurnAdvanceValidationError("REST_CHOICE_REQUIRED");
  }
  if (world.time.dayPart === "late_night") {
    return {
      nextDay: world.time.day + 1,
      nextPart: "morning" as const,
      fromLateNight: true,
      enterLateNight: false
    };
  }

  const nextPart = getNextDayPart(world.time.dayPart);
  if (!nextPart) {
    throw new TurnAdvanceValidationError("NEXT_DAY_PART_NOT_FOUND");
  }

  return {
    nextDay: world.time.day,
    nextPart,
    fromLateNight: false,
    enterLateNight: false
  };
}

function buildTurnSummary(
  previousWorld: WorldState,
  nextWorld: WorldState,
  passiveEventIds: string[],
  suddenEventIds: string[]
) {
  const queueCount = passiveEventIds.length + suddenEventIds.length;
  const queueSummary = queueCount > 0 ? `新增 ${queueCount} 个待处理事件。` : "没有新增待处理事件。";
  return `时段从 ${previousWorld.time.dayPart} 推进到 ${nextWorld.time.dayPart}。${queueSummary}`;
}

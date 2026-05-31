import type { ActiveEvent, DayPart } from "./types";

export type EventQueueResult = {
  passives: string[];
  suddens: string[];
};

export type ActionResolution = {
  remainingEnergy: number;
  mental: number;
  pressure: number;
  result: {
    title: string;
    summary: string;
    effects: string[];
  };
};

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function addUnique(items: string[], item: string) {
  return items.includes(item) ? items : [...items, item];
}

export function removeId(items: string[], item: string) {
  return items.filter((current) => current !== item);
}

export function getVisibleEvents(
  events: ActiveEvent[],
  dayPart: DayPart,
  deferredSuddenIds: string[],
  resolvedEventIds: string[]
) {
  const routine = events.filter(
    (event) =>
      event.kind === "routine_active" &&
      event.availableIn.includes(dayPart) &&
      !resolvedEventIds.includes(event.id)
  );

  const deferred = events.filter(
    (event) =>
      event.kind === "sudden_active" &&
      deferredSuddenIds.includes(event.id) &&
      event.availableIn.includes(dayPart) &&
      !resolvedEventIds.includes(event.id)
  );

  return [...deferred, ...routine].slice(0, 4);
}

export function getQueuedEventsForPart(input: {
  nextPart: DayPart;
  nextDay: number;
  hasSleepDebt: boolean;
  promptedSuddenIds: string[];
  resolvedEventIds: string[];
}): EventQueueResult {
  const passives: string[] = [];
  const suddens: string[] = [];

  if (input.nextPart === "afternoon" && input.nextDay === 1) {
    passives.push("course_platform_notice");
  }
  if (input.nextPart === "evening") {
    passives.push("evening_pressure_notice");
  }
  if (input.nextPart === "late_night") {
    passives.push("late_night_warning");
  }
  if (input.nextPart === "morning" && input.nextDay > 1 && input.hasSleepDebt) {
    passives.push("sleep_debt_morning");
  }
  if (input.nextPart === "evening") {
    for (const id of ["teacher_assignment", "roommate_game"]) {
      if (!input.promptedSuddenIds.includes(id) && !input.resolvedEventIds.includes(id)) {
        suddens.push(id);
      }
    }
  }

  return { passives, suddens };
}

export function getInitialEnergyForEvent(event: ActiveEvent, remainingEnergy: number) {
  return Math.min(Math.max(event.defaultEnergy, event.minEnergy), Math.max(remainingEnergy, event.minEnergy));
}

export function getNextDayPart(dayPart: DayPart) {
  const order: DayPart[] = ["morning", "afternoon", "evening", "late_night"];
  const currentIndex = order.indexOf(dayPart);
  return order[currentIndex + 1] ?? null;
}

export function getPlayerStatusText(input: { pressure: number; debuffs: string[]; remainingEnergy: number }) {
  if (input.pressure >= 70) return "压力偏高，适合安排恢复";
  if (input.debuffs.length > 0) return "熬夜后效率下降";
  if (input.remainingEnergy <= 3) return "精力不足，谨慎投入";
  return "状态稳定，可推进目标";
}

export function resolveActiveEvent(input: {
  event: ActiveEvent;
  allocatedEnergy: number;
  remainingEnergy: number;
  mental: number;
  pressure: number;
  eventText: string;
  selectedChoice: number;
}): ActionResolution {
  const remainingEnergy = clamp(input.remainingEnergy - input.allocatedEnergy, 0, input.remainingEnergy);

  const mental =
    input.event.id === "recover"
      ? clamp(input.mental + 8 + input.allocatedEnergy, 0, 100)
      : clamp(input.mental - Math.max(1, input.allocatedEnergy - 1), 0, 100);

  const pressure =
    input.event.id === "recover"
      ? clamp(input.pressure - 6 - input.allocatedEnergy, 0, 100)
      : clamp(input.pressure + input.allocatedEnergy * (input.event.kind === "sudden_active" ? 3 : 2), 0, 100);

  const interactionSummary =
    input.event.interaction.type === "choice"
      ? `你的选择：${input.event.interaction.choices[input.selectedChoice]}`
      : input.event.interaction.type === "text" && input.eventText.trim()
        ? `你的策略：${input.eventText.trim()}`
        : `本次投入 ${input.allocatedEnergy} 点精力。`;

  return {
    remainingEnergy,
    mental,
    pressure,
    result: {
      title: `${input.event.shortTitle} 已结算`,
      summary: interactionSummary,
      effects: input.event.expectedEffects.map((effect) => effect.label)
    }
  };
}

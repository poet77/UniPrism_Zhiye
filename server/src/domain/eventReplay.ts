import type { TextActionInput } from "../providers/types.js";
import { advanceWorldTurn, type TurnAdvanceRequest } from "./turnRules.js";
import { createInitialWorldState, type WorldState } from "./worldState.js";
import { applyWorldPatch, type WorldPatch } from "./worldPatch.js";
import type { StoryGraph } from "./storyGraph.js";

export type ReplayableWorldEvent = {
  version: number;
  eventType: string;
  eventPayload: unknown;
  causationId: string | null;
};

export type ReplayedWorld = {
  worldVersion: number;
  world: WorldState;
};

export function replayWorldEvents(events: ReplayableWorldEvent[], options: { storyGraph?: StoryGraph } = {}): ReplayedWorld {
  let world = createInitialWorldState();
  let worldVersion = 1;
  const submittedActions = new Map<string, TextActionInput>();

  for (const event of [...events].sort((left, right) => left.version - right.version)) {
    if (event.eventType === "playthrough.created") {
      worldVersion = Math.max(worldVersion, event.version);
      continue;
    }

    if (event.eventType === "player.action.submitted" && event.causationId) {
      submittedActions.set(event.causationId, event.eventPayload as TextActionInput);
      continue;
    }

    if (event.eventType === "llm.patch.validated") {
      const submittedAction = event.causationId ? submittedActions.get(event.causationId) : undefined;
      world = applyWorldPatch(world, event.eventPayload as WorldPatch, {
        storyGraph: options.storyGraph,
        resolvedEventId: submittedAction?.eventId
      });
      worldVersion = Math.max(worldVersion, event.version);
      continue;
    }

    if (event.eventType === "turn.advance.requested") {
      const request = event.eventPayload as TurnAdvanceRequest;
      world = advanceWorldTurn(world, request.mode).world;
      worldVersion = Math.max(worldVersion, event.version);
    }
  }

  return { worldVersion, world };
}

export function stableStringify(value: unknown): string {
  return JSON.stringify(sortJson(value));
}

function sortJson(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortJson);
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, item]) => [key, sortJson(item)])
    );
  }
  return value;
}

import type { WorldState } from "./worldState.js";
import { resolveAutoStoryTransition, type StoryGraph } from "./storyGraph.js";

export type NpcReply = {
  characterId: string;
  tone: "warm" | "neutral" | "cold" | "urgent";
  text: string;
  visibility: "player" | "system";
};

export type WorldPatch = {
  actionId: string;
  expectedWorldVersion: number;
  statDelta?: {
    mental?: number;
    pressure?: number;
  };
  relationshipDelta?: Record<string, number>;
  setFlags?: Record<string, boolean>;
  unlockNodeIds?: string[];
  enqueuePassiveEventIds?: string[];
  enqueueSuddenEventIds?: string[];
  npcReplies?: NpcReply[];
  publicFeedback: string;
  confidence?: number;
};

export type WorldPatchValidationContext = {
  allowedNodeIds: string[];
  allowedPassiveEventIds: string[];
  allowedSuddenEventIds: string[];
};

const allowedTopLevelKeys = new Set([
  "actionId",
  "expectedWorldVersion",
  "statDelta",
  "relationshipDelta",
  "setFlags",
  "unlockNodeIds",
  "enqueuePassiveEventIds",
  "enqueueSuddenEventIds",
  "npcReplies",
  "publicFeedback",
  "confidence"
]);

const allowedStatKeys = ["mental", "pressure"] as const;
const allowedStatKeySet = new Set<string>(allowedStatKeys);

export class WorldPatchValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WorldPatchValidationError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function requireString(value: unknown, field: string) {
  if (typeof value !== "string" || value.length === 0) {
    throw new WorldPatchValidationError(`${field} must be a non-empty string`);
  }
  return value;
}

function requireNumber(value: unknown, field: string) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new WorldPatchValidationError(`${field} must be a finite number`);
  }
  return value;
}

function optionalStringArray(value: unknown, field: string, allowedValues: string[]) {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || !value.every((item) => typeof item === "string")) {
    throw new WorldPatchValidationError(`${field} must be a string array`);
  }

  for (const item of value) {
    if (!allowedValues.includes(item)) {
      throw new WorldPatchValidationError(`${field} contains disallowed id: ${item}`);
    }
  }

  return Array.from(new Set(value));
}

export function normalizeWorldPatch(input: unknown, context: WorldPatchValidationContext): WorldPatch {
  if (!isRecord(input)) {
    throw new WorldPatchValidationError("WorldPatch must be an object");
  }

  for (const key of Object.keys(input)) {
    if (!allowedTopLevelKeys.has(key)) {
      throw new WorldPatchValidationError(`WorldPatch contains unknown field: ${key}`);
    }
  }

  const actionId = requireString(input.actionId, "actionId");
  const expectedWorldVersion = requireNumber(input.expectedWorldVersion, "expectedWorldVersion");
  if (!Number.isInteger(expectedWorldVersion) || expectedWorldVersion < 1) {
    throw new WorldPatchValidationError("expectedWorldVersion must be a positive integer");
  }

  const publicFeedback = requireString(input.publicFeedback, "publicFeedback");
  const patch: WorldPatch = {
    actionId,
    expectedWorldVersion,
    publicFeedback
  };

  if (input.statDelta !== undefined) {
    if (!isRecord(input.statDelta)) {
      throw new WorldPatchValidationError("statDelta must be an object");
    }
    for (const key of Object.keys(input.statDelta)) {
      if (!allowedStatKeySet.has(key)) {
        throw new WorldPatchValidationError(`statDelta contains unknown field: ${key}`);
      }
    }
    patch.statDelta = {};
    for (const key of allowedStatKeys) {
      if (input.statDelta[key] !== undefined) {
        patch.statDelta[key] = clamp(requireNumber(input.statDelta[key], `statDelta.${key}`), -10, 10);
      }
    }
  }

  if (input.relationshipDelta !== undefined) {
    if (!isRecord(input.relationshipDelta)) {
      throw new WorldPatchValidationError("relationshipDelta must be an object");
    }
    patch.relationshipDelta = {};
    for (const [characterId, delta] of Object.entries(input.relationshipDelta)) {
      patch.relationshipDelta[characterId] = clamp(requireNumber(delta, `relationshipDelta.${characterId}`), -10, 10);
    }
  }

  if (input.setFlags !== undefined) {
    if (!isRecord(input.setFlags)) {
      throw new WorldPatchValidationError("setFlags must be an object");
    }
    patch.setFlags = {};
    for (const [flag, enabled] of Object.entries(input.setFlags)) {
      if (typeof enabled !== "boolean") {
        throw new WorldPatchValidationError(`setFlags.${flag} must be a boolean`);
      }
      patch.setFlags[flag] = enabled;
    }
  }

  patch.unlockNodeIds = optionalStringArray(input.unlockNodeIds, "unlockNodeIds", context.allowedNodeIds);
  patch.enqueuePassiveEventIds = optionalStringArray(
    input.enqueuePassiveEventIds,
    "enqueuePassiveEventIds",
    context.allowedPassiveEventIds
  );
  patch.enqueueSuddenEventIds = optionalStringArray(
    input.enqueueSuddenEventIds,
    "enqueueSuddenEventIds",
    context.allowedSuddenEventIds
  );

  if (input.npcReplies !== undefined) {
    if (!Array.isArray(input.npcReplies)) {
      throw new WorldPatchValidationError("npcReplies must be an array");
    }
    patch.npcReplies = input.npcReplies.map((reply, index) => {
      if (!isRecord(reply)) {
        throw new WorldPatchValidationError(`npcReplies.${index} must be an object`);
      }
      const tone = requireString(reply.tone, `npcReplies.${index}.tone`);
      const visibility = requireString(reply.visibility, `npcReplies.${index}.visibility`);
      if (!["warm", "neutral", "cold", "urgent"].includes(tone)) {
        throw new WorldPatchValidationError(`npcReplies.${index}.tone is invalid`);
      }
      if (!["player", "system"].includes(visibility)) {
        throw new WorldPatchValidationError(`npcReplies.${index}.visibility is invalid`);
      }
      return {
        characterId: requireString(reply.characterId, `npcReplies.${index}.characterId`),
        tone: tone as NpcReply["tone"],
        text: requireString(reply.text, `npcReplies.${index}.text`),
        visibility: visibility as NpcReply["visibility"]
      };
    });
  }

  if (input.confidence !== undefined) {
    patch.confidence = clamp(requireNumber(input.confidence, "confidence"), 0, 1);
  }

  return patch;
}

export function applyWorldPatch(
  world: WorldState,
  patch: WorldPatch,
  options: {
    storyGraph?: StoryGraph;
    resolvedEventId?: string;
  } = {}
): WorldState {
  const next: WorldState = structuredClone(world);

  if (patch.statDelta?.mental !== undefined) {
    next.player.mental = clamp(next.player.mental + patch.statDelta.mental, 0, 100);
  }
  if (patch.statDelta?.pressure !== undefined) {
    next.player.pressure = clamp(next.player.pressure + patch.statDelta.pressure, 0, 100);
  }

  for (const [characterId, delta] of Object.entries(patch.relationshipDelta ?? {})) {
    next.relationships[characterId] = clamp((next.relationships[characterId] ?? 0) + delta, -100, 100);
  }

  for (const [flag, enabled] of Object.entries(patch.setFlags ?? {})) {
    next.story.flags[flag] = enabled;
  }

  for (const nodeId of patch.unlockNodeIds ?? []) {
    if (!next.story.unlockedNodeIds.includes(nodeId)) {
      next.story.unlockedNodeIds.push(nodeId);
    }
  }

  for (const eventId of patch.enqueuePassiveEventIds ?? []) {
    if (!next.queues.passiveEventIds.includes(eventId)) {
      next.queues.passiveEventIds.push(eventId);
    }
  }

  for (const eventId of patch.enqueueSuddenEventIds ?? []) {
    if (!next.queues.suddenEventIds.includes(eventId)) {
      next.queues.suddenEventIds.push(eventId);
    }
  }

  if (options.resolvedEventId && !next.events.resolvedEventIds.includes(options.resolvedEventId)) {
    next.events.resolvedEventIds.push(options.resolvedEventId);
    next.events.deferredSuddenIds = next.events.deferredSuddenIds.filter((eventId) => eventId !== options.resolvedEventId);
  }

  return options.storyGraph ? resolveAutoStoryTransition(next, options.storyGraph) : next;
}

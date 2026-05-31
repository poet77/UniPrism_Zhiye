import { randomUUID } from "node:crypto";

import type { Prisma, PrismaClient } from "@prisma/client";

import { defaultStoryGraph } from "../content/storyContent.js";
import { replayWorldEvents, stableStringify } from "../domain/eventReplay.js";
import { advanceWorldTurn, type TurnAdvanceRequest } from "../domain/turnRules.js";
import { createInitialWorldState, type WorldState } from "../domain/worldState.js";
import { applyWorldPatch, type NpcReply, type WorldPatch } from "../domain/worldPatch.js";
import type { TextActionInput } from "../providers/types.js";

export type WorldEventRecord = {
  id: string;
  version: number;
  eventType: string;
  eventPayload: unknown;
  causationId: string | null;
  correlationId: string | null;
  createdAt: string;
};

export type PlaythroughWorldRecord = {
  playthroughId: string;
  worldVersion: number;
  world: WorldState;
  recentEvents: WorldEventRecord[];
};

export type AppliedWorldPatchRecord = {
  playthroughId: string;
  newWorldVersion: number;
  world: WorldState;
  result: {
    title: string;
    feedback: string;
    npcReplies: NpcReply[];
  };
};

export type TaskRecord = {
  id: string;
  playthroughId: string;
  taskType: string;
  status: string;
  input: unknown;
  result: unknown;
  error: unknown;
  retryCount: number;
  createdAt: string;
  updatedAt: string;
};

export type AudioTranscriptionInput = {
  mimeType: string;
  sizeBytes: number;
  transcript: string;
  language: string;
  asrProvider: string;
  confidence?: number;
};

export type AudioTranscriptionRecord = {
  audioInputId: string;
  taskId: string;
  status: "succeeded";
  transcript: string;
  language: string;
  confidence?: number;
};

export type ReplayWorldRecord = {
  playthroughId: string;
  replayedWorldVersion: number;
  currentWorldVersion: number;
  matchesCurrentSnapshot: boolean;
  replayedWorld: WorldState;
};

export type PlaythroughRepository = {
  createPlaythrough(): Promise<PlaythroughWorldRecord>;
  getWorld(playthroughId: string): Promise<PlaythroughWorldRecord | null>;
  listEvents(playthroughId: string, afterVersion: number): Promise<WorldEventRecord[] | null>;
  getTask(playthroughId: string, taskId: string): Promise<TaskRecord | null>;
  createAudioTranscription(
    playthroughId: string,
    input: AudioTranscriptionInput
  ): Promise<AudioTranscriptionRecord | null>;
  replayWorld(playthroughId: string): Promise<ReplayWorldRecord | null>;
  advanceTurn(input: {
    playthroughId: string;
    request: TurnAdvanceRequest;
  }): Promise<AppliedWorldPatchRecord | null>;
  applyTextActionPatch(input: {
    playthroughId: string;
    action: TextActionInput;
    patch: WorldPatch;
  }): Promise<AppliedWorldPatchRecord | null>;
};

export class WorldVersionConflictError extends Error {
  constructor() {
    super("WORLD_VERSION_CONFLICT");
    this.name = "WorldVersionConflictError";
  }
}

function toTaskRecord(task: {
  id: string;
  playthroughId: string;
  taskType: string;
  status: string;
  inputJson: unknown;
  resultJson: unknown;
  errorJson: unknown;
  retryCount: number;
  createdAt: Date;
  updatedAt: Date;
}): TaskRecord {
  return {
    id: task.id,
    playthroughId: task.playthroughId,
    taskType: task.taskType,
    status: task.status,
    input: task.inputJson,
    result: task.resultJson,
    error: task.errorJson,
    retryCount: task.retryCount,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString()
  };
}

function toEventRecord(event: {
  id: string;
  version: number;
  eventType: string;
  eventPayloadJson: unknown;
  causationId: string | null;
  correlationId: string | null;
  createdAt: Date;
}): WorldEventRecord {
  return {
    id: event.id,
    version: event.version,
    eventType: event.eventType,
    eventPayload: event.eventPayloadJson,
    causationId: event.causationId,
    correlationId: event.correlationId,
    createdAt: event.createdAt.toISOString()
  };
}

function readFeedback(payload: unknown) {
  if (typeof payload === "object" && payload !== null && "publicFeedback" in payload) {
    const value = (payload as { publicFeedback?: unknown }).publicFeedback;
    if (typeof value === "string") return value;
  }
  return "世界状态已更新。";
}

export class PrismaPlaythroughRepository implements PlaythroughRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async createPlaythrough(): Promise<PlaythroughWorldRecord> {
    const world = createInitialWorldState();
    const playthrough = await this.prisma.playthrough.create({
      data: {
        worldVersion: 1,
        currentDay: world.time.day,
        currentDayPart: world.time.dayPart,
        currentNodeId: world.story.currentNodeId,
        snapshots: {
          create: {
            version: 1,
            stateJson: world
          }
        },
        events: {
          create: {
            version: 1,
            eventType: "playthrough.created",
            eventPayloadJson: {
              worldVersion: 1
            }
          }
        }
      },
      include: {
        events: {
          orderBy: { version: "asc" }
        }
      }
    });

    return {
      playthroughId: playthrough.id,
      worldVersion: playthrough.worldVersion,
      world,
      recentEvents: playthrough.events.map(toEventRecord)
    };
  }

  async getWorld(playthroughId: string): Promise<PlaythroughWorldRecord | null> {
    const playthrough = await this.prisma.playthrough.findUnique({
      where: { id: playthroughId },
      include: {
        snapshots: {
          orderBy: { version: "desc" },
          take: 1
        },
        events: {
          orderBy: { version: "desc" },
          take: 20
        }
      }
    });

    const snapshot = playthrough?.snapshots[0];
    if (!playthrough || !snapshot) return null;

    return {
      playthroughId: playthrough.id,
      worldVersion: playthrough.worldVersion,
      world: snapshot.stateJson as unknown as WorldState,
      recentEvents: playthrough.events.map(toEventRecord).reverse()
    };
  }

  async listEvents(playthroughId: string, afterVersion: number): Promise<WorldEventRecord[] | null> {
    const exists = await this.prisma.playthrough.findUnique({
      where: { id: playthroughId },
      select: { id: true }
    });

    if (!exists) return null;

    const events = await this.prisma.worldEvent.findMany({
      where: {
        playthroughId,
        version: {
          gt: afterVersion
        }
      },
      orderBy: [{ version: "asc" }, { createdAt: "asc" }]
    });

    return events.map(toEventRecord);
  }

  async getTask(playthroughId: string, taskId: string): Promise<TaskRecord | null> {
    const task = await this.prisma.task.findFirst({
      where: {
        id: taskId,
        playthroughId
      }
    });

    return task ? toTaskRecord(task) : null;
  }

  async replayWorld(playthroughId: string): Promise<ReplayWorldRecord | null> {
    const playthrough = await this.prisma.playthrough.findUnique({
      where: { id: playthroughId },
      include: {
        snapshots: {
          orderBy: { version: "desc" },
          take: 1
        },
        events: {
          orderBy: [{ version: "asc" }, { createdAt: "asc" }]
        }
      }
    });

    const snapshot = playthrough?.snapshots[0];
    if (!playthrough || !snapshot) return null;

    const replayed = replayWorldEvents(
      playthrough.events.map((event) => ({
        version: event.version,
        eventType: event.eventType,
        eventPayload: event.eventPayloadJson,
        causationId: event.causationId
      })),
      { storyGraph: defaultStoryGraph }
    );

    return {
      playthroughId,
      replayedWorldVersion: replayed.worldVersion,
      currentWorldVersion: playthrough.worldVersion,
      matchesCurrentSnapshot: stableStringify(replayed.world) === stableStringify(snapshot.stateJson),
      replayedWorld: replayed.world
    };
  }

  async createAudioTranscription(
    playthroughId: string,
    input: AudioTranscriptionInput
  ): Promise<AudioTranscriptionRecord | null> {
    const exists = await this.prisma.playthrough.findUnique({
      where: { id: playthroughId },
      select: { id: true }
    });

    if (!exists) return null;

    const created = await this.prisma.$transaction(async (tx) => {
      const audioInput = await tx.audioInput.create({
        data: {
          playthroughId,
          mimeType: input.mimeType,
          sizeBytes: input.sizeBytes,
          transcript: input.transcript,
          language: input.language,
          asrProvider: input.asrProvider,
          confidence: input.confidence
        }
      });

      const task = await tx.task.create({
        data: {
          playthroughId,
          taskType: "asr_transcription",
          status: "succeeded",
          inputJson: {
            audioInputId: audioInput.id,
            mimeType: input.mimeType,
            sizeBytes: input.sizeBytes
          },
          resultJson: {
            transcript: input.transcript,
            language: input.language,
            confidence: input.confidence
          }
        }
      });

      return { audioInput, task };
    });

    return {
      audioInputId: created.audioInput.id,
      taskId: created.task.id,
      status: "succeeded",
      transcript: input.transcript,
      language: input.language,
      confidence: input.confidence
    };
  }

  async advanceTurn(input: {
    playthroughId: string;
    request: TurnAdvanceRequest;
  }): Promise<AppliedWorldPatchRecord | null> {
    return this.prisma.$transaction(
      async (tx) => {
        const existing = await tx.worldEvent.findFirst({
          where: {
            playthroughId: input.playthroughId,
            eventType: "world.updated",
            causationId: input.request.clientTurnId
          },
          orderBy: { createdAt: "desc" }
        });

        if (existing) {
          const snapshot = await tx.worldSnapshot.findUnique({
            where: {
              playthroughId_version: {
                playthroughId: input.playthroughId,
                version: existing.version
              }
            }
          });

          if (!snapshot) return null;
          return {
            playthroughId: input.playthroughId,
            newWorldVersion: existing.version,
            world: snapshot.stateJson as unknown as WorldState,
            result: {
              title: "时段已推进",
              feedback: readFeedback(existing.eventPayloadJson),
              npcReplies: []
            }
          };
        }

        const playthrough = await tx.playthrough.findUnique({
          where: { id: input.playthroughId },
          include: {
            snapshots: {
              orderBy: { version: "desc" },
              take: 1
            }
          }
        });

        const snapshot = playthrough?.snapshots[0];
        if (!playthrough || !snapshot) return null;
        if (playthrough.worldVersion !== input.request.expectedWorldVersion) {
          throw new WorldVersionConflictError();
        }

        const previousWorld = snapshot.stateJson as unknown as WorldState;
        const turnResult = advanceWorldTurn(previousWorld, input.request.mode);
        const nextWorld = turnResult.world;
        const nextVersion = playthrough.worldVersion + 1;
        const causationId = input.request.clientTurnId;

        await tx.worldEvent.createMany({
          data: [
            {
              playthroughId: input.playthroughId,
              version: nextVersion,
              eventType: "turn.advance.requested",
              eventPayloadJson: input.request as unknown as Prisma.InputJsonValue,
              causationId,
              correlationId: causationId
            },
            {
              playthroughId: input.playthroughId,
              version: nextVersion,
              eventType: "rules.turn.resolved",
              eventPayloadJson: {
                from: previousWorld.time,
                to: nextWorld.time,
                enqueuedPassiveEventIds: turnResult.enqueuedPassiveEventIds,
                enqueuedSuddenEventIds: turnResult.enqueuedSuddenEventIds
              },
              causationId,
              correlationId: causationId
            },
            {
              playthroughId: input.playthroughId,
              version: nextVersion,
              eventType: "world.updated",
              eventPayloadJson: {
                actionId: causationId,
                publicFeedback: turnResult.summary
              },
              causationId,
              correlationId: causationId
            }
          ]
        });

        await tx.worldSnapshot.create({
          data: {
            playthroughId: input.playthroughId,
            version: nextVersion,
            stateJson: nextWorld as unknown as Prisma.InputJsonValue
          }
        });

        await tx.playthrough.update({
          where: { id: input.playthroughId },
          data: {
            worldVersion: nextVersion,
            currentDay: nextWorld.time.day,
            currentDayPart: nextWorld.time.dayPart,
            currentNodeId: nextWorld.story.currentNodeId
          }
        });

        return {
          playthroughId: input.playthroughId,
          newWorldVersion: nextVersion,
          world: nextWorld,
          result: {
            title: "时段已推进",
            feedback: turnResult.summary,
            npcReplies: []
          }
        };
      },
      {
        isolationLevel: "Serializable"
      }
    );
  }

  async applyTextActionPatch(input: {
    playthroughId: string;
    action: TextActionInput;
    patch: WorldPatch;
  }): Promise<AppliedWorldPatchRecord | null> {
    return this.prisma.$transaction(
      async (tx) => {
        const existing = await tx.worldEvent.findFirst({
          where: {
            playthroughId: input.playthroughId,
            eventType: "world.updated",
            causationId: input.action.clientActionId
          },
          orderBy: { createdAt: "desc" }
        });

        if (existing) {
          const snapshot = await tx.worldSnapshot.findUnique({
            where: {
              playthroughId_version: {
                playthroughId: input.playthroughId,
                version: existing.version
              }
            }
          });

          if (!snapshot) return null;
          return {
            playthroughId: input.playthroughId,
            newWorldVersion: existing.version,
            world: snapshot.stateJson as unknown as WorldState,
            result: {
              title: "行动已结算",
              feedback: input.patch.publicFeedback,
              npcReplies: input.patch.npcReplies ?? []
            }
          };
        }

        const playthrough = await tx.playthrough.findUnique({
          where: { id: input.playthroughId },
          include: {
            snapshots: {
              orderBy: { version: "desc" },
              take: 1
            }
          }
        });

        const snapshot = playthrough?.snapshots[0];
        if (!playthrough || !snapshot) return null;
        if (playthrough.worldVersion !== input.action.expectedWorldVersion) {
          throw new WorldVersionConflictError();
        }

        const nextWorld = applyWorldPatch(snapshot.stateJson as unknown as WorldState, input.patch, {
          storyGraph: defaultStoryGraph,
          resolvedEventId: input.action.eventId
        });
        const nextVersion = playthrough.worldVersion + 1;
        const causationId = input.action.clientActionId;

        await tx.worldEvent.createMany({
          data: [
            {
              playthroughId: input.playthroughId,
              version: nextVersion,
              eventType: "player.action.submitted",
              eventPayloadJson: input.action as unknown as Prisma.InputJsonValue,
              causationId,
              correlationId: causationId
            },
            {
              playthroughId: input.playthroughId,
              version: nextVersion,
              eventType: "llm.patch.validated",
              eventPayloadJson: input.patch as unknown as Prisma.InputJsonValue,
              causationId,
              correlationId: causationId
            },
            {
              playthroughId: input.playthroughId,
              version: nextVersion,
              eventType: "world.updated",
              eventPayloadJson: {
                actionId: input.patch.actionId,
                publicFeedback: input.patch.publicFeedback
              },
              causationId,
              correlationId: causationId
            }
          ]
        });

        await tx.worldSnapshot.create({
          data: {
            playthroughId: input.playthroughId,
            version: nextVersion,
            stateJson: nextWorld as unknown as Prisma.InputJsonValue
          }
        });

        await tx.playthrough.update({
          where: { id: input.playthroughId },
          data: {
            worldVersion: nextVersion,
            currentDay: nextWorld.time.day,
            currentDayPart: nextWorld.time.dayPart,
            currentNodeId: nextWorld.story.currentNodeId
          }
        });

        return {
          playthroughId: input.playthroughId,
          newWorldVersion: nextVersion,
          world: nextWorld,
          result: {
            title: "行动已结算",
            feedback: input.patch.publicFeedback,
            npcReplies: input.patch.npcReplies ?? []
          }
        };
      },
      {
        isolationLevel: "Serializable"
      }
    );
  }
}

export class InMemoryPlaythroughRepository implements PlaythroughRepository {
  private readonly worlds = new Map<string, PlaythroughWorldRecord>();
  private readonly appliedActions = new Map<string, AppliedWorldPatchRecord>();
  private readonly tasks = new Map<string, TaskRecord>();

  async createPlaythrough(): Promise<PlaythroughWorldRecord> {
    const playthroughId = `play_${randomUUID()}`;
    const now = new Date().toISOString();
    const world = createInitialWorldState();
    const record: PlaythroughWorldRecord = {
      playthroughId,
      worldVersion: 1,
      world,
      recentEvents: [
        {
          id: `evt_${randomUUID()}`,
          version: 1,
          eventType: "playthrough.created",
          eventPayload: { worldVersion: 1 },
          causationId: null,
          correlationId: null,
          createdAt: now
        }
      ]
    };

    this.worlds.set(playthroughId, record);
    return record;
  }

  async getWorld(playthroughId: string): Promise<PlaythroughWorldRecord | null> {
    return this.worlds.get(playthroughId) ?? null;
  }

  async listEvents(playthroughId: string, afterVersion: number): Promise<WorldEventRecord[] | null> {
    const record = this.worlds.get(playthroughId);
    if (!record) return null;

    return record.recentEvents.filter((event) => event.version > afterVersion);
  }

  async getTask(playthroughId: string, taskId: string): Promise<TaskRecord | null> {
    const task = this.tasks.get(`${playthroughId}:${taskId}`);
    return task ?? null;
  }

  async replayWorld(playthroughId: string): Promise<ReplayWorldRecord | null> {
    const record = this.worlds.get(playthroughId);
    if (!record) return null;

    const replayed = replayWorldEvents(
      record.recentEvents.map((event) => ({
        version: event.version,
        eventType: event.eventType,
        eventPayload: event.eventPayload,
        causationId: event.causationId
      })),
      { storyGraph: defaultStoryGraph }
    );

    return {
      playthroughId,
      replayedWorldVersion: replayed.worldVersion,
      currentWorldVersion: record.worldVersion,
      matchesCurrentSnapshot: stableStringify(replayed.world) === stableStringify(record.world),
      replayedWorld: replayed.world
    };
  }

  async createAudioTranscription(
    playthroughId: string,
    input: AudioTranscriptionInput
  ): Promise<AudioTranscriptionRecord | null> {
    if (!this.worlds.has(playthroughId)) return null;

    const now = new Date().toISOString();
    const audioInputId = `aud_${randomUUID()}`;
    const taskId = `task_${randomUUID()}`;
    const task: TaskRecord = {
      id: taskId,
      playthroughId,
      taskType: "asr_transcription",
      status: "succeeded",
      input: {
        audioInputId,
        mimeType: input.mimeType,
        sizeBytes: input.sizeBytes
      },
      result: {
        transcript: input.transcript,
        language: input.language,
        confidence: input.confidence
      },
      error: null,
      retryCount: 0,
      createdAt: now,
      updatedAt: now
    };

    this.tasks.set(`${playthroughId}:${taskId}`, task);

    return {
      audioInputId,
      taskId,
      status: "succeeded",
      transcript: input.transcript,
      language: input.language,
      confidence: input.confidence
    };
  }

  async advanceTurn(input: {
    playthroughId: string;
    request: TurnAdvanceRequest;
  }): Promise<AppliedWorldPatchRecord | null> {
    const actionKey = `${input.playthroughId}:${input.request.clientTurnId}`;
    const existing = this.appliedActions.get(actionKey);
    if (existing) return existing;

    const record = this.worlds.get(input.playthroughId);
    if (!record) return null;
    if (record.worldVersion !== input.request.expectedWorldVersion) {
      throw new WorldVersionConflictError();
    }

    const turnResult = advanceWorldTurn(record.world, input.request.mode);
    const nextVersion = record.worldVersion + 1;
    const now = new Date().toISOString();
    const events: WorldEventRecord[] = [
      {
        id: `evt_${randomUUID()}`,
        version: nextVersion,
        eventType: "turn.advance.requested",
        eventPayload: input.request,
        causationId: input.request.clientTurnId,
        correlationId: input.request.clientTurnId,
        createdAt: now
      },
      {
        id: `evt_${randomUUID()}`,
        version: nextVersion,
        eventType: "rules.turn.resolved",
        eventPayload: {
          from: record.world.time,
          to: turnResult.world.time,
          enqueuedPassiveEventIds: turnResult.enqueuedPassiveEventIds,
          enqueuedSuddenEventIds: turnResult.enqueuedSuddenEventIds
        },
        causationId: input.request.clientTurnId,
        correlationId: input.request.clientTurnId,
        createdAt: now
      },
      {
        id: `evt_${randomUUID()}`,
        version: nextVersion,
        eventType: "world.updated",
        eventPayload: {
          actionId: input.request.clientTurnId,
          publicFeedback: turnResult.summary
        },
        causationId: input.request.clientTurnId,
        correlationId: input.request.clientTurnId,
        createdAt: now
      }
    ];

    const updatedRecord: PlaythroughWorldRecord = {
      ...record,
      worldVersion: nextVersion,
      world: turnResult.world,
      recentEvents: [...record.recentEvents, ...events]
    };
    this.worlds.set(input.playthroughId, updatedRecord);

    const result: AppliedWorldPatchRecord = {
      playthroughId: input.playthroughId,
      newWorldVersion: nextVersion,
      world: turnResult.world,
      result: {
        title: "时段已推进",
        feedback: turnResult.summary,
        npcReplies: []
      }
    };
    this.appliedActions.set(actionKey, result);
    return result;
  }

  async applyTextActionPatch(input: {
    playthroughId: string;
    action: TextActionInput;
    patch: WorldPatch;
  }): Promise<AppliedWorldPatchRecord | null> {
    const actionKey = `${input.playthroughId}:${input.action.clientActionId}`;
    const existing = this.appliedActions.get(actionKey);
    if (existing) return existing;

    const record = this.worlds.get(input.playthroughId);
    if (!record) return null;
    if (record.worldVersion !== input.action.expectedWorldVersion) {
      throw new WorldVersionConflictError();
    }

    const nextVersion = record.worldVersion + 1;
    const now = new Date().toISOString();
    const nextWorld = applyWorldPatch(record.world, input.patch, {
      storyGraph: defaultStoryGraph,
      resolvedEventId: input.action.eventId
    });
    const events: WorldEventRecord[] = [
      {
        id: `evt_${randomUUID()}`,
        version: nextVersion,
        eventType: "player.action.submitted",
        eventPayload: input.action,
        causationId: input.action.clientActionId,
        correlationId: input.action.clientActionId,
        createdAt: now
      },
      {
        id: `evt_${randomUUID()}`,
        version: nextVersion,
        eventType: "llm.patch.validated",
        eventPayload: input.patch,
        causationId: input.action.clientActionId,
        correlationId: input.action.clientActionId,
        createdAt: now
      },
      {
        id: `evt_${randomUUID()}`,
        version: nextVersion,
        eventType: "world.updated",
        eventPayload: {
          actionId: input.patch.actionId,
          publicFeedback: input.patch.publicFeedback
        },
        causationId: input.action.clientActionId,
        correlationId: input.action.clientActionId,
        createdAt: now
      }
    ];

    const updatedRecord: PlaythroughWorldRecord = {
      ...record,
      worldVersion: nextVersion,
      world: nextWorld,
      recentEvents: [...record.recentEvents, ...events]
    };
    this.worlds.set(input.playthroughId, updatedRecord);

    const result: AppliedWorldPatchRecord = {
      playthroughId: input.playthroughId,
      newWorldVersion: nextVersion,
      world: nextWorld,
      result: {
        title: "行动已结算",
        feedback: input.patch.publicFeedback,
        npcReplies: input.patch.npcReplies ?? []
      }
    };
    this.appliedActions.set(actionKey, result);
    return result;
  }
}

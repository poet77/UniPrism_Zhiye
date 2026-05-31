import { randomUUID } from "node:crypto";

import type { PrismaClient } from "@prisma/client";

import { createInitialWorldState, type WorldState } from "../domain/worldState.js";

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

export type PlaythroughRepository = {
  createPlaythrough(): Promise<PlaythroughWorldRecord>;
  getWorld(playthroughId: string): Promise<PlaythroughWorldRecord | null>;
  listEvents(playthroughId: string, afterVersion: number): Promise<WorldEventRecord[] | null>;
};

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
}

export class InMemoryPlaythroughRepository implements PlaythroughRepository {
  private readonly worlds = new Map<string, PlaythroughWorldRecord>();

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
}

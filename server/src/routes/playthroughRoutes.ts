import type { FastifyInstance } from "fastify";

import type { PlaythroughRepository } from "../repositories/playthroughRepository.js";

type PlaythroughParams = {
  id: string;
};

type EventsQuery = {
  afterVersion?: string;
};

export async function registerPlaythroughRoutes(app: FastifyInstance, repository: PlaythroughRepository) {
  app.post("/v1/playthroughs", async (request, reply) => {
    const created = await repository.createPlaythrough();
    return reply.code(201).send(created);
  });

  app.get<{ Params: PlaythroughParams }>("/v1/playthroughs/:id/world", async (request, reply) => {
    const record = await repository.getWorld(request.params.id);
    if (!record) {
      return reply.code(404).send({
        error: "PLAYTHROUGH_NOT_FOUND"
      });
    }

    return record;
  });

  app.get<{ Params: PlaythroughParams; Querystring: EventsQuery }>(
    "/v1/playthroughs/:id/events",
    async (request, reply) => {
      const afterVersion = Number(request.query.afterVersion ?? 0);
      if (!Number.isInteger(afterVersion) || afterVersion < 0) {
        return reply.code(400).send({
          error: "INVALID_AFTER_VERSION"
        });
      }

      const events = await repository.listEvents(request.params.id, afterVersion);
      if (!events) {
        return reply.code(404).send({
          error: "PLAYTHROUGH_NOT_FOUND"
        });
      }

      return {
        playthroughId: request.params.id,
        events
      };
    }
  );
}

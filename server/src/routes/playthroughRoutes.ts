import type { FastifyInstance } from "fastify";

import { defaultPatchValidationContext } from "../content/patchValidationContext.js";
import { TurnAdvanceValidationError, type TurnAdvanceRequest } from "../domain/turnRules.js";
import { normalizeWorldPatch, WorldPatchValidationError } from "../domain/worldPatch.js";
import type { PlaythroughEventBus } from "../events/playthroughEventBus.js";
import type { AsrProvider, LlmProvider, TextActionInput } from "../providers/types.js";
import type { PlaythroughRepository } from "../repositories/playthroughRepository.js";
import { WorldVersionConflictError } from "../repositories/playthroughRepository.js";

type PlaythroughParams = {
  id: string;
};

type EventsQuery = {
  afterVersion?: string;
};

type TaskParams = {
  id: string;
  taskId: string;
};

export async function registerPlaythroughRoutes(
  app: FastifyInstance,
  repository: PlaythroughRepository,
  eventBus: PlaythroughEventBus | undefined,
  providers: {
    llmProvider: LlmProvider;
    asrProvider: AsrProvider;
  }
) {
  const { llmProvider, asrProvider } = providers;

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

  app.get<{ Params: TaskParams }>("/v1/playthroughs/:id/tasks/:taskId", async (request, reply) => {
    const task = await repository.getTask(request.params.id, request.params.taskId);
    if (!task) {
      return reply.code(404).send({
        error: "TASK_NOT_FOUND"
      });
    }

    return task;
  });

  app.post<{ Params: PlaythroughParams }>("/v1/playthroughs/:id/replay", async (request, reply) => {
    const result = await repository.replayWorld(request.params.id);
    if (!result) {
      return reply.code(404).send({
        error: "PLAYTHROUGH_NOT_FOUND"
      });
    }

    return result;
  });

  app.get<{ Params: PlaythroughParams }>("/v1/playthroughs/:id/stream", async (request, reply) => {
    reply.raw.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive"
    });
    reply.raw.write(`event: connected\ndata: ${JSON.stringify({ playthroughId: request.params.id })}\n\n`);

    const unsubscribe = eventBus?.subscribe(request.params.id, (event) => {
      reply.raw.write(`event: ${event.event}\ndata: ${JSON.stringify(event.data)}\n\n`);
    });

    request.raw.on("close", () => {
      unsubscribe?.();
    });

    reply.hijack();
  });

  app.post<{ Params: PlaythroughParams }>("/v1/playthroughs/:id/actions/audio", async (request, reply) => {
    const world = await repository.getWorld(request.params.id);
    if (!world) {
      return reply.code(404).send({
        error: "PLAYTHROUGH_NOT_FOUND"
      });
    }

    const file = await request.file();
    if (!file) {
      return reply.code(400).send({
        error: "AUDIO_FILE_REQUIRED"
      });
    }

    const audio = await file.toBuffer();
    const transcript = await asrProvider.transcribe({
      audio,
      mimeType: file.mimetype
    });
    const result = await repository.createAudioTranscription(request.params.id, {
      mimeType: file.mimetype,
      sizeBytes: audio.byteLength,
      transcript: transcript.transcript,
      language: transcript.language,
      asrProvider: transcript.provider,
      confidence: transcript.confidence
    });

    if (!result) {
      return reply.code(404).send({
        error: "PLAYTHROUGH_NOT_FOUND"
      });
    }

    eventBus?.publish(request.params.id, {
      event: "task.updated",
      data: result
    });

    return reply.code(202).send(result);
  });

  app.post<{ Params: PlaythroughParams; Body: TextActionInput }>(
    "/v1/playthroughs/:id/actions/text",
    async (request, reply) => {
      const action = request.body;
      const validationError = validateTextAction(action);
      if (validationError) {
        return reply.code(400).send({ error: validationError });
      }

      const world = await repository.getWorld(request.params.id);
      if (!world) {
        return reply.code(404).send({
          error: "PLAYTHROUGH_NOT_FOUND"
        });
      }

      try {
        const proposedPatch = await llmProvider.adjudicateTextAction({
          world: world.world,
          action
        });
        const patch = normalizeWorldPatch(proposedPatch, defaultPatchValidationContext);
        const applied = await repository.applyTextActionPatch({
          playthroughId: request.params.id,
          action,
          patch
        });

        if (!applied) {
          return reply.code(404).send({
            error: "PLAYTHROUGH_NOT_FOUND"
          });
        }

        eventBus?.publish(request.params.id, {
          event: "world.updated",
          data: applied
        });

        return reply.code(200).send(applied);
      } catch (error) {
        if (error instanceof WorldPatchValidationError) {
          return reply.code(502).send({
            error: "INVALID_WORLD_PATCH",
            message: error.message
          });
        }
        if (error instanceof WorldVersionConflictError) {
          const latest = await repository.getWorld(request.params.id);
          return reply.code(409).send({
            error: "WORLD_VERSION_CONFLICT",
            currentWorldVersion: latest?.worldVersion
          });
        }
        throw error;
      }
    }
  );

  app.post<{ Params: PlaythroughParams; Body: TurnAdvanceRequest }>(
    "/v1/playthroughs/:id/turns/advance",
    async (request, reply) => {
      const turnRequest = request.body;
      const validationError = validateTurnAdvance(turnRequest);
      if (validationError) {
        return reply.code(400).send({ error: validationError });
      }

      try {
        const advanced = await repository.advanceTurn({
          playthroughId: request.params.id,
          request: turnRequest
        });

        if (!advanced) {
          return reply.code(404).send({
            error: "PLAYTHROUGH_NOT_FOUND"
          });
        }

        eventBus?.publish(request.params.id, {
          event: "world.updated",
          data: advanced
        });

        return reply.code(200).send(advanced);
      } catch (error) {
        if (error instanceof WorldVersionConflictError) {
          const latest = await repository.getWorld(request.params.id);
          return reply.code(409).send({
            error: "WORLD_VERSION_CONFLICT",
            currentWorldVersion: latest?.worldVersion
          });
        }
        if (error instanceof TurnAdvanceValidationError) {
          return reply.code(400).send({
            error: error.message
          });
        }
        throw error;
      }
    }
  );
}

function validateTextAction(action: TextActionInput) {
  if (!action || typeof action !== "object") return "INVALID_ACTION";
  if (!action.clientActionId || typeof action.clientActionId !== "string") return "INVALID_CLIENT_ACTION_ID";
  if (!Number.isInteger(action.expectedWorldVersion) || action.expectedWorldVersion < 1) {
    return "INVALID_EXPECTED_WORLD_VERSION";
  }
  if (!action.eventId || typeof action.eventId !== "string") return "INVALID_EVENT_ID";
  if (!Number.isInteger(action.allocatedEnergy) || action.allocatedEnergy < 0) return "INVALID_ALLOCATED_ENERGY";
  if (!["energy_only", "choice", "text", "voice_transcript"].includes(action.inputMode)) return "INVALID_INPUT_MODE";
  if (action.userText !== undefined && typeof action.userText !== "string") return "INVALID_USER_TEXT";
  if (action.selectedChoice !== undefined && typeof action.selectedChoice !== "string") return "INVALID_SELECTED_CHOICE";
  if (action.sourceAudioInputId !== undefined && typeof action.sourceAudioInputId !== "string") {
    return "INVALID_SOURCE_AUDIO_INPUT_ID";
  }
  return null;
}

function validateTurnAdvance(request: TurnAdvanceRequest) {
  if (!request || typeof request !== "object") return "INVALID_TURN_ADVANCE_REQUEST";
  if (!request.clientTurnId || typeof request.clientTurnId !== "string") return "INVALID_CLIENT_TURN_ID";
  if (!Number.isInteger(request.expectedWorldVersion) || request.expectedWorldVersion < 1) {
    return "INVALID_EXPECTED_WORLD_VERSION";
  }
  if (!["next", "rest_until_morning", "enter_late_night"].includes(request.mode)) return "INVALID_TURN_ADVANCE_MODE";
  return null;
}

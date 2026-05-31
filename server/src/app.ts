import cors from "@fastify/cors";
import multipart from "@fastify/multipart";
import Fastify, { type FastifyInstance } from "fastify";

import { prisma } from "./db/prisma.js";
import { PlaythroughEventBus } from "./events/playthroughEventBus.js";
import { createProvidersFromEnv } from "./providers/providerFactory.js";
import type { AsrProvider, LlmProvider } from "./providers/types.js";
import { PrismaPlaythroughRepository, type PlaythroughRepository } from "./repositories/playthroughRepository.js";
import { registerPlaythroughRoutes } from "./routes/playthroughRoutes.js";

export type BuildServerOptions = {
  logger?: boolean;
  playthroughRepository?: PlaythroughRepository;
  eventBus?: PlaythroughEventBus;
  llmProvider?: LlmProvider;
  asrProvider?: AsrProvider;
};

export function buildServer(options: BuildServerOptions = {}): FastifyInstance {
  const app = Fastify({
    logger: options.logger ?? false
  });

  void app.register(cors, {
    origin: true
  });
  void app.register(multipart, {
    limits: {
      fileSize: 25 * 1024 * 1024,
      files: 1
    }
  });

  app.get("/health", async () => ({
    ok: true,
    service: "uniprism-zhiye-server"
  }));

  const playthroughRepository = options.playthroughRepository ?? new PrismaPlaythroughRepository(prisma);
  const eventBus = options.eventBus ?? new PlaythroughEventBus();
  const providers = createProvidersFromEnv();
  void app.register(async (registeredApp) => {
    await registerPlaythroughRoutes(registeredApp, playthroughRepository, eventBus, {
      llmProvider: options.llmProvider ?? providers.llmProvider,
      asrProvider: options.asrProvider ?? providers.asrProvider
    });
  });

  return app;
}

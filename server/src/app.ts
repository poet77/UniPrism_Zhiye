import cors from "@fastify/cors";
import Fastify, { type FastifyInstance } from "fastify";

import { prisma } from "./db/prisma.js";
import { PlaythroughEventBus } from "./events/playthroughEventBus.js";
import { PrismaPlaythroughRepository, type PlaythroughRepository } from "./repositories/playthroughRepository.js";
import { registerPlaythroughRoutes } from "./routes/playthroughRoutes.js";

export type BuildServerOptions = {
  logger?: boolean;
  playthroughRepository?: PlaythroughRepository;
  eventBus?: PlaythroughEventBus;
};

export function buildServer(options: BuildServerOptions = {}): FastifyInstance {
  const app = Fastify({
    logger: options.logger ?? false
  });

  void app.register(cors, {
    origin: true
  });

  app.get("/health", async () => ({
    ok: true,
    service: "uniprism-zhiye-server"
  }));

  const playthroughRepository = options.playthroughRepository ?? new PrismaPlaythroughRepository(prisma);
  const eventBus = options.eventBus ?? new PlaythroughEventBus();
  void app.register(async (registeredApp) => {
    await registerPlaythroughRoutes(registeredApp, playthroughRepository, eventBus);
  });

  return app;
}

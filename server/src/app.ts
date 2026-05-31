import cors from "@fastify/cors";
import Fastify, { type FastifyInstance } from "fastify";

import { prisma } from "./db/prisma.js";
import { PrismaPlaythroughRepository, type PlaythroughRepository } from "./repositories/playthroughRepository.js";
import { registerPlaythroughRoutes } from "./routes/playthroughRoutes.js";

export type BuildServerOptions = {
  logger?: boolean;
  playthroughRepository?: PlaythroughRepository;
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
  void app.register(async (registeredApp) => {
    await registerPlaythroughRoutes(registeredApp, playthroughRepository);
  });

  return app;
}

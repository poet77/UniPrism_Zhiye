import cors from "@fastify/cors";
import Fastify, { type FastifyInstance } from "fastify";

export type BuildServerOptions = {
  logger?: boolean;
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

  return app;
}

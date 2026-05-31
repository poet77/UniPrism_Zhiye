import { describe, expect, it } from "vitest";

import { buildServer } from "./app";
import { InMemoryPlaythroughRepository } from "./repositories/playthroughRepository";

describe("server app", () => {
  it("responds to health checks", async () => {
    const app = buildServer();
    const response = await app.inject({
      method: "GET",
      url: "/health"
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      ok: true,
      service: "uniprism-zhiye-server"
    });

    await app.close();
  });

  it("creates and reads a playthrough world", async () => {
    const app = buildServer({
      playthroughRepository: new InMemoryPlaythroughRepository()
    });

    const createResponse = await app.inject({
      method: "POST",
      url: "/v1/playthroughs"
    });

    expect(createResponse.statusCode).toBe(201);
    const created = createResponse.json();
    expect(created.worldVersion).toBe(1);
    expect(created.world.time.dayPart).toBe("morning");

    const worldResponse = await app.inject({
      method: "GET",
      url: `/v1/playthroughs/${created.playthroughId}/world`
    });

    expect(worldResponse.statusCode).toBe(200);
    expect(worldResponse.json().playthroughId).toBe(created.playthroughId);

    await app.close();
  });

  it("lists events after a world version", async () => {
    const app = buildServer({
      playthroughRepository: new InMemoryPlaythroughRepository()
    });

    const created = (
      await app.inject({
        method: "POST",
        url: "/v1/playthroughs"
      })
    ).json();

    const eventsResponse = await app.inject({
      method: "GET",
      url: `/v1/playthroughs/${created.playthroughId}/events?afterVersion=0`
    });

    expect(eventsResponse.statusCode).toBe(200);
    expect(eventsResponse.json().events).toHaveLength(1);
    expect(eventsResponse.json().events[0].eventType).toBe("playthrough.created");

    await app.close();
  });
});

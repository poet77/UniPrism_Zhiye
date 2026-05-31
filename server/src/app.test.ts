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

  it("submits text actions and updates the world once per client action id", async () => {
    const app = buildServer({
      playthroughRepository: new InMemoryPlaythroughRepository()
    });

    const created = (
      await app.inject({
        method: "POST",
        url: "/v1/playthroughs"
      })
    ).json();

    const payload = {
      clientActionId: "act_lab_1",
      expectedWorldVersion: 1,
      eventId: "lab_meeting",
      allocatedEnergy: 2,
      inputMode: "text",
      userText: "我想问复现实验应该先看哪几篇论文。"
    };

    const firstResponse = await app.inject({
      method: "POST",
      url: `/v1/playthroughs/${created.playthroughId}/actions/text`,
      payload
    });

    expect(firstResponse.statusCode).toBe(200);
    expect(firstResponse.json().newWorldVersion).toBe(2);
    expect(firstResponse.json().world.story.flags.attended_lab_meeting).toBe(true);
    expect(firstResponse.json().world.story.currentNodeId).toBe("node_lab_followup_chat");
    expect(firstResponse.json().world.relationships.npc_senior_chenyue).toBe(6);

    const duplicateResponse = await app.inject({
      method: "POST",
      url: `/v1/playthroughs/${created.playthroughId}/actions/text`,
      payload
    });

    expect(duplicateResponse.statusCode).toBe(200);
    expect(duplicateResponse.json().newWorldVersion).toBe(2);

    const eventsResponse = await app.inject({
      method: "GET",
      url: `/v1/playthroughs/${created.playthroughId}/events?afterVersion=0`
    });

    const worldUpdatedEvents = eventsResponse.json().events.filter((event: { eventType: string }) => event.eventType === "world.updated");
    expect(worldUpdatedEvents).toHaveLength(1);

    await app.close();
  });

  it("rejects stale expected world versions", async () => {
    const app = buildServer({
      playthroughRepository: new InMemoryPlaythroughRepository()
    });

    const created = (
      await app.inject({
        method: "POST",
        url: "/v1/playthroughs"
      })
    ).json();

    const response = await app.inject({
      method: "POST",
      url: `/v1/playthroughs/${created.playthroughId}/actions/text`,
      payload: {
        clientActionId: "act_stale",
        expectedWorldVersion: 2,
        eventId: "lab_meeting",
        allocatedEnergy: 2,
        inputMode: "text",
        userText: "问题"
      }
    });

    expect(response.statusCode).toBe(409);
    expect(response.json().error).toBe("WORLD_VERSION_CONFLICT");

    await app.close();
  });

  it("advances turns once per client turn id", async () => {
    const app = buildServer({
      playthroughRepository: new InMemoryPlaythroughRepository()
    });

    const created = (
      await app.inject({
        method: "POST",
        url: "/v1/playthroughs"
      })
    ).json();

    const payload = {
      clientTurnId: "turn_1",
      expectedWorldVersion: 1,
      mode: "next"
    };

    const firstResponse = await app.inject({
      method: "POST",
      url: `/v1/playthroughs/${created.playthroughId}/turns/advance`,
      payload
    });

    expect(firstResponse.statusCode).toBe(200);
    expect(firstResponse.json().newWorldVersion).toBe(2);
    expect(firstResponse.json().world.time.dayPart).toBe("afternoon");
    expect(firstResponse.json().world.queues.passiveEventIds).toEqual(["course_platform_notice"]);

    const duplicateResponse = await app.inject({
      method: "POST",
      url: `/v1/playthroughs/${created.playthroughId}/turns/advance`,
      payload
    });

    expect(duplicateResponse.statusCode).toBe(200);
    expect(duplicateResponse.json().newWorldVersion).toBe(2);

    const eventsResponse = await app.inject({
      method: "GET",
      url: `/v1/playthroughs/${created.playthroughId}/events?afterVersion=0`
    });

    const turnEvents = eventsResponse
      .json()
      .events.filter((event: { causationId: string | null }) => event.causationId === "turn_1");
    expect(turnEvents.map((event: { eventType: string }) => event.eventType)).toEqual([
      "turn.advance.requested",
      "rules.turn.resolved",
      "world.updated"
    ]);

    await app.close();
  });

  it("rejects stale turn advance versions", async () => {
    const app = buildServer({
      playthroughRepository: new InMemoryPlaythroughRepository()
    });

    const created = (
      await app.inject({
        method: "POST",
        url: "/v1/playthroughs"
      })
    ).json();

    const response = await app.inject({
      method: "POST",
      url: `/v1/playthroughs/${created.playthroughId}/turns/advance`,
      payload: {
        clientTurnId: "turn_stale",
        expectedWorldVersion: 2,
        mode: "next"
      }
    });

    expect(response.statusCode).toBe(409);
    expect(response.json().error).toBe("WORLD_VERSION_CONFLICT");

    await app.close();
  });

  it("replays event logs back to the current snapshot", async () => {
    const app = buildServer({
      playthroughRepository: new InMemoryPlaythroughRepository()
    });

    const created = (
      await app.inject({
        method: "POST",
        url: "/v1/playthroughs"
      })
    ).json();

    await app.inject({
      method: "POST",
      url: `/v1/playthroughs/${created.playthroughId}/actions/text`,
      payload: {
        clientActionId: "act_lab_replay",
        expectedWorldVersion: 1,
        eventId: "lab_meeting",
        allocatedEnergy: 2,
        inputMode: "text",
        userText: "我想问复现实验应该先看哪几篇论文。"
      }
    });

    await app.inject({
      method: "POST",
      url: `/v1/playthroughs/${created.playthroughId}/turns/advance`,
      payload: {
        clientTurnId: "turn_replay",
        expectedWorldVersion: 2,
        mode: "next"
      }
    });

    const replayResponse = await app.inject({
      method: "POST",
      url: `/v1/playthroughs/${created.playthroughId}/replay`
    });

    expect(replayResponse.statusCode).toBe(200);
    expect(replayResponse.json().currentWorldVersion).toBe(3);
    expect(replayResponse.json().replayedWorldVersion).toBe(3);
    expect(replayResponse.json().matchesCurrentSnapshot).toBe(true);
    expect(replayResponse.json().replayedWorld.story.currentNodeId).toBe("node_lab_followup_chat");

    await app.close();
  });

  it("returns task 404s for unknown tasks", async () => {
    const app = buildServer({
      playthroughRepository: new InMemoryPlaythroughRepository()
    });

    const created = (
      await app.inject({
        method: "POST",
        url: "/v1/playthroughs"
      })
    ).json();

    const response = await app.inject({
      method: "GET",
      url: `/v1/playthroughs/${created.playthroughId}/tasks/task_missing`
    });

    expect(response.statusCode).toBe(404);
    expect(response.json().error).toBe("TASK_NOT_FOUND");

    await app.close();
  });

  it("uploads audio and returns a fake ASR transcript", async () => {
    const app = buildServer({
      playthroughRepository: new InMemoryPlaythroughRepository()
    });

    const created = (
      await app.inject({
        method: "POST",
        url: "/v1/playthroughs"
      })
    ).json();

    const boundary = "----uniprism-test-boundary";
    const payload = Buffer.from(
      [
        `--${boundary}`,
        'Content-Disposition: form-data; name="audio"; filename="voice.webm"',
        "Content-Type: audio/webm",
        "",
        "fake audio bytes",
        `--${boundary}--`,
        ""
      ].join("\r\n")
    );

    const response = await app.inject({
      method: "POST",
      url: `/v1/playthroughs/${created.playthroughId}/actions/audio`,
      headers: {
        "content-type": `multipart/form-data; boundary=${boundary}`
      },
      payload
    });

    expect(response.statusCode).toBe(202);
    expect(response.json().status).toBe("succeeded");
    expect(response.json().transcript).toContain("半小时");

    const taskResponse = await app.inject({
      method: "GET",
      url: `/v1/playthroughs/${created.playthroughId}/tasks/${response.json().taskId}`
    });

    expect(taskResponse.statusCode).toBe(200);
    expect(taskResponse.json().status).toBe("succeeded");

    await app.close();
  });
});

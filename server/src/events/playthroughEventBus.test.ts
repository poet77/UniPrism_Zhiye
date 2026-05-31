import { describe, expect, it } from "vitest";

import { PlaythroughEventBus } from "./playthroughEventBus";

describe("playthrough event bus", () => {
  it("publishes events to active subscribers only", () => {
    const bus = new PlaythroughEventBus();
    const received: unknown[] = [];
    const unsubscribe = bus.subscribe("play_1", (event) => {
      received.push(event);
    });

    bus.publish("play_1", {
      event: "world.updated",
      data: { version: 2 }
    });
    bus.publish("play_2", {
      event: "world.updated",
      data: { version: 3 }
    });
    unsubscribe();
    bus.publish("play_1", {
      event: "world.updated",
      data: { version: 4 }
    });

    expect(received).toEqual([
      {
        event: "world.updated",
        data: { version: 2 }
      }
    ]);
  });
});

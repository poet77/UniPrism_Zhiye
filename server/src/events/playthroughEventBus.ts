export type PlaythroughServerEvent = {
  event: "world.updated" | "task.updated" | "task.failed";
  data: unknown;
};

type Listener = (event: PlaythroughServerEvent) => void;

export class PlaythroughEventBus {
  private readonly listeners = new Map<string, Set<Listener>>();

  subscribe(playthroughId: string, listener: Listener) {
    const listeners = this.listeners.get(playthroughId) ?? new Set<Listener>();
    listeners.add(listener);
    this.listeners.set(playthroughId, listeners);

    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) {
        this.listeners.delete(playthroughId);
      }
    };
  }

  publish(playthroughId: string, event: PlaythroughServerEvent) {
    const listeners = this.listeners.get(playthroughId);
    if (!listeners) return;

    for (const listener of listeners) {
      listener(event);
    }
  }
}

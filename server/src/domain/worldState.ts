export type WorldState = {
  time: {
    day: number;
    dayPart: "morning" | "afternoon" | "evening" | "late_night";
  };
  player: {
    energy: {
      dailyMax: number;
      remainingToday: number;
    };
    mental: number;
    pressure: number;
    debuffs: string[];
  };
  goals: {
    currentGoalId: string;
  };
  story: {
    currentNodeId: string;
    unlockedNodeIds: string[];
    flags: Record<string, boolean>;
  };
  relationships: Record<string, number>;
  events: {
    promptedSuddenIds: string[];
    resolvedEventIds: string[];
    deferredSuddenIds: string[];
  };
  queues: {
    passiveEventIds: string[];
    suddenEventIds: string[];
  };
};

export function createInitialWorldState(): WorldState {
  return {
    time: {
      day: 1,
      dayPart: "morning"
    },
    player: {
      energy: {
        dailyMax: 12,
        remainingToday: 12
      },
      mental: 76,
      pressure: 34,
      debuffs: []
    },
    goals: {
      currentGoalId: "join_lab"
    },
    story: {
      currentNodeId: "node_day_1_morning_start",
      unlockedNodeIds: ["node_day_1_morning_start"],
      flags: {}
    },
    relationships: {},
    events: {
      promptedSuddenIds: [],
      resolvedEventIds: [],
      deferredSuddenIds: []
    },
    queues: {
      passiveEventIds: [],
      suddenEventIds: []
    }
  };
}

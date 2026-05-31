export type RemoteWorldState = {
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
  events?: {
    promptedSuddenIds: string[];
    resolvedEventIds: string[];
    deferredSuddenIds: string[];
  };
  queues: {
    passiveEventIds: string[];
    suddenEventIds: string[];
  };
};

export type PlaythroughWorldResponse = {
  playthroughId: string;
  worldVersion: number;
  world: RemoteWorldState;
};

export type TextActionRequest = {
  clientActionId: string;
  expectedWorldVersion: number;
  eventId: string;
  allocatedEnergy: number;
  inputMode: "energy_only" | "choice" | "text" | "voice_transcript";
  userText?: string;
  selectedChoice?: string;
  sourceAudioInputId?: string;
};

export type TextActionResponse = {
  playthroughId: string;
  newWorldVersion: number;
  world: RemoteWorldState;
  result: {
    title: string;
    feedback: string;
    npcReplies: Array<{
      characterId: string;
      tone: "warm" | "neutral" | "cold" | "urgent";
      text: string;
      visibility: "player" | "system";
    }>;
  };
};

export type TurnAdvanceRequest = {
  clientTurnId: string;
  expectedWorldVersion: number;
  mode: "next" | "rest_until_morning" | "enter_late_night";
};

export type TurnAdvanceResponse = TextActionResponse;

export type AudioActionResponse = {
  audioInputId: string;
  taskId: string;
  status: "succeeded";
  transcript: string;
  language: string;
  confidence?: number;
};

export class GameApiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = "GameApiError";
  }
}

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3001").replace(/\/$/, "");

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers
    }
  });

  if (!response.ok) {
    let message = response.statusText;
    try {
      const body = await response.json();
      message = body.error ?? message;
    } catch {
      // Keep the HTTP status text when the body is not JSON.
    }
    throw new GameApiError(message, response.status);
  }

  return response.json() as Promise<T>;
}

export function createPlaythrough() {
  return requestJson<PlaythroughWorldResponse>("/v1/playthroughs", {
    method: "POST"
  });
}

export function getPlaythroughWorld(playthroughId: string) {
  return requestJson<PlaythroughWorldResponse>(`/v1/playthroughs/${playthroughId}/world`);
}

export function submitTextAction(playthroughId: string, action: TextActionRequest) {
  return requestJson<TextActionResponse>(`/v1/playthroughs/${playthroughId}/actions/text`, {
    method: "POST",
    body: JSON.stringify(action)
  });
}

export function advanceTurn(playthroughId: string, request: TurnAdvanceRequest) {
  return requestJson<TurnAdvanceResponse>(`/v1/playthroughs/${playthroughId}/turns/advance`, {
    method: "POST",
    body: JSON.stringify(request)
  });
}

export async function uploadAudioAction(playthroughId: string, audio: Blob) {
  const formData = new FormData();
  formData.append("audio", audio, "voice.webm");

  const response = await fetch(`${apiBaseUrl}/v1/playthroughs/${playthroughId}/actions/audio`, {
    method: "POST",
    body: formData
  });

  if (!response.ok) {
    throw new GameApiError(response.statusText, response.status);
  }

  return response.json() as Promise<AudioActionResponse>;
}

export function getPlaythroughStreamUrl(playthroughId: string) {
  return `${apiBaseUrl}/v1/playthroughs/${playthroughId}/stream`;
}

import type { WorldState } from "../domain/worldState.js";
import type { WorldPatch } from "../domain/worldPatch.js";

export type TextActionInput = {
  clientActionId: string;
  expectedWorldVersion: number;
  eventId: string;
  allocatedEnergy: number;
  inputMode: "energy_only" | "choice" | "text" | "voice_transcript";
  userText?: string;
  selectedChoice?: string;
  sourceAudioInputId?: string;
};

export type LlmProvider = {
  readonly name: string;
  adjudicateTextAction(input: { world: WorldState; action: TextActionInput }): Promise<WorldPatch>;
};

export type AsrTranscript = {
  transcript: string;
  language: string;
  confidence: number;
  provider: string;
};

export type AsrProvider = {
  readonly name: string;
  transcribe(input: { audio: Buffer; mimeType: string }): Promise<AsrTranscript>;
};

export class ProviderConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProviderConfigurationError";
  }
}

export class ProviderRetryableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProviderRetryableError";
  }
}

export class ProviderPermanentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProviderPermanentError";
  }
}

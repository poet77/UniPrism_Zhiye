import type { AsrProvider, AsrTranscript, LlmProvider, TextActionInput } from "./types.js";
import { ProviderConfigurationError } from "./types.js";
import type { WorldState } from "../domain/worldState.js";
import type { WorldPatch } from "../domain/worldPatch.js";

type OpenAiProviderOptions = {
  apiKey?: string;
  textModel?: string;
  speechModel?: string;
};

export class OpenAiProvider implements LlmProvider, AsrProvider {
  readonly name = "openai";

  constructor(private readonly options: OpenAiProviderOptions) {}

  async adjudicateTextAction(input: { world: WorldState; action: TextActionInput }): Promise<WorldPatch> {
    this.assertConfigured();
    void input;
    throw new ProviderConfigurationError("OpenAI LLM adapter is configured but not implemented in this MVP branch");
  }

  async transcribe(input: { audio: Buffer; mimeType: string }): Promise<AsrTranscript> {
    this.assertConfigured();
    void input;
    throw new ProviderConfigurationError("OpenAI ASR adapter is configured but not implemented in this MVP branch");
  }

  private assertConfigured() {
    if (!this.options.apiKey) {
      throw new ProviderConfigurationError("OPENAI_API_KEY is required when using the OpenAI provider");
    }
  }
}

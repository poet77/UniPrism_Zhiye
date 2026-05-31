import type { AsrProvider, AsrTranscript, LlmProvider, TextActionInput } from "./types.js";
import { ProviderConfigurationError } from "./types.js";
import type { WorldState } from "../domain/worldState.js";
import type { WorldPatch } from "../domain/worldPatch.js";

type DashScopeProviderOptions = {
  apiKey?: string;
  textModel?: string;
  asrModel?: string;
};

export class DashScopeProvider implements LlmProvider, AsrProvider {
  readonly name = "dashscope";

  constructor(private readonly options: DashScopeProviderOptions) {}

  async adjudicateTextAction(input: { world: WorldState; action: TextActionInput }): Promise<WorldPatch> {
    this.assertConfigured();
    void input;
    throw new ProviderConfigurationError("DashScope LLM adapter is configured but not implemented in this MVP branch");
  }

  async transcribe(input: { audio: Buffer; mimeType: string }): Promise<AsrTranscript> {
    this.assertConfigured();
    void input;
    throw new ProviderConfigurationError("DashScope ASR adapter is configured but not implemented in this MVP branch");
  }

  private assertConfigured() {
    if (!this.options.apiKey) {
      throw new ProviderConfigurationError("DASHSCOPE_API_KEY is required when using the DashScope provider");
    }
  }
}

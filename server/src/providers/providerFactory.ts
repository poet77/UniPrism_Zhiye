import { DashScopeProvider } from "./dashScopeProvider.js";
import { OpenAiProvider } from "./openAiProvider.js";
import { ProviderConfigurationError, type AsrProvider, type LlmProvider } from "./types.js";
import { FakeAsrProvider } from "../services/fakeAsrProvider.js";
import { FakeLlmProvider } from "../services/fakeLlmProvider.js";

export type ProviderBundle = {
  llmProvider: LlmProvider;
  asrProvider: AsrProvider;
};

export function createProvidersFromEnv(env: NodeJS.ProcessEnv = process.env): ProviderBundle {
  const llmProviderName = env.LLM_PROVIDER ?? "fake";
  const asrProviderName = env.ASR_PROVIDER ?? "fake";

  return {
    llmProvider: createLlmProvider(llmProviderName, env),
    asrProvider: createAsrProvider(asrProviderName, env)
  };
}

function createLlmProvider(name: string, env: NodeJS.ProcessEnv): LlmProvider {
  if (name === "openai") {
    return new OpenAiProvider({
      apiKey: env.OPENAI_API_KEY,
      textModel: env.OPENAI_TEXT_MODEL
    });
  }
  if (name === "dashscope") {
    return new DashScopeProvider({
      apiKey: env.DASHSCOPE_API_KEY,
      textModel: env.DASHSCOPE_TEXT_MODEL
    });
  }
  if (name === "fake") {
    return new FakeLlmProvider();
  }
  throw new ProviderConfigurationError(`Unsupported LLM_PROVIDER: ${name}`);
}

function createAsrProvider(name: string, env: NodeJS.ProcessEnv): AsrProvider {
  if (name === "openai") {
    return new OpenAiProvider({
      apiKey: env.OPENAI_API_KEY,
      speechModel: env.OPENAI_SPEECH_MODEL
    });
  }
  if (name === "dashscope") {
    return new DashScopeProvider({
      apiKey: env.DASHSCOPE_API_KEY,
      asrModel: env.DASHSCOPE_ASR_MODEL
    });
  }
  if (name === "fake") {
    return new FakeAsrProvider();
  }
  throw new ProviderConfigurationError(`Unsupported ASR_PROVIDER: ${name}`);
}

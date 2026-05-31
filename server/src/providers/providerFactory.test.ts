import { describe, expect, it } from "vitest";

import { createProvidersFromEnv } from "./providerFactory";
import { ProviderConfigurationError } from "./types";

describe("provider factory", () => {
  it("defaults to fake providers", () => {
    const providers = createProvidersFromEnv({});
    expect(providers.llmProvider.name).toBe("fake");
    expect(providers.asrProvider.name).toBe("fake");
  });

  it("creates configured provider shells for OpenAI", async () => {
    const providers = createProvidersFromEnv({
      LLM_PROVIDER: "openai",
      ASR_PROVIDER: "openai"
    });

    expect(providers.llmProvider.name).toBe("openai");
    await expect(
      providers.asrProvider.transcribe({
        audio: Buffer.from("audio"),
        mimeType: "audio/webm"
      })
    ).rejects.toBeInstanceOf(ProviderConfigurationError);
  });

  it("rejects unknown provider names", () => {
    expect(() => createProvidersFromEnv({ LLM_PROVIDER: "typo" })).toThrow(ProviderConfigurationError);
    expect(() => createProvidersFromEnv({ ASR_PROVIDER: "typo" })).toThrow(ProviderConfigurationError);
  });
});

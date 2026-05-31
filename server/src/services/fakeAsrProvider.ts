import type { AsrProvider, AsrTranscript } from "../providers/types.js";

export class FakeAsrProvider implements AsrProvider {
  readonly name = "fake";

  async transcribe(input: { audio: Buffer; mimeType: string }): Promise<AsrTranscript> {
    return {
      transcript:
        input.audio.byteLength > 0
          ? "我今天只玩半小时，十点前我要回来写作业。"
          : "我想先把问题说清楚，再决定投入多少精力。",
      language: "zh",
      confidence: 0.93,
      provider: "fake-asr"
    };
  }
}

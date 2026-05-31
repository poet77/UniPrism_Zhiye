export type AsrTranscript = {
  transcript: string;
  language: string;
  confidence: number;
  provider: string;
};

export type AsrProvider = {
  transcribe(input: { audio: Buffer; mimeType: string }): Promise<AsrTranscript>;
};

export class FakeAsrProvider implements AsrProvider {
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

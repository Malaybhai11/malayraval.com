import { KeyKing } from "keyking-sdk";
import { lookup } from "./lookup";

declare const DEMO_VAULT: string;
declare const DEMO_PASSWORD: string;
self.onmessage = async ({data}: MessageEvent<unknown>) => {
  if (typeof data !== "string") return;
  const answer = await lookup(data, {
    sdk: KeyKing,
    vault: DEMO_VAULT,
    password: DEMO_PASSWORD,
    ladder: [{ provider: "OpenAI", model: "demo-primary" }, { provider: "Groq", model: "demo-fallback" }],
  });
  self.postMessage(answer);
};

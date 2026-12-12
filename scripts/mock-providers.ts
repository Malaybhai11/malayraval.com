import { localMatches, validQuestion } from "../app/labs/ask/facts";

// esbuild injects this as the preview bundle's local fetch only.
// No global override, network fallback or credential from the environment.
export async function fetch(url: string, options: RequestInit): Promise<Response> {
  if (options.method !== "POST" || typeof options.body !== "string") throw new Error("Unsupported mock request");
  const {model,messages} = JSON.parse(options.body);
  const question = messages?.[1]?.content;
  if (!validQuestion(question)) throw new Error("Invalid question");
  if (url === "https://api.openai.com/v1/chat/completions" && model === "demo-primary") {
    return Response.json({error:{message:"Simulated rate limit"}},{status:429});
  }
  if (url !== "https://api.groq.com/openai/v1/chat/completions" || model !== "demo-fallback") throw new Error("Unknown test route");
  return Response.json({
    id: "local-preview", object: "chat.completion", model, created: 0,
    choices: [{ index: 0, message: { role: "assistant", content: JSON.stringify(localMatches(question)) }, finish_reason: "stop" }],
  });
}

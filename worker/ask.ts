// Optional deployment only. The default static Worker has no inference endpoint.
import { lookup, type Ladder } from "../app/labs/ask/lookup";
import { validQuestion } from "../app/labs/ask/facts";

type RateGate = { limit: (input: {key: string}) => Promise<{success: boolean}> };
interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  ASK_ENABLED?: string;
  ASK_PROVIDER_SPEND_CAP_CONFIRMED?: string;
  ASK_OPENAI_MODEL?: string;
  ASK_GROQ_MODEL?: string;
  ASK_VAULT?: string;
  ASK_PASSWORD?: string;
  ASK_PER_VISITOR?: RateGate;
  ASK_PER_LOCATION?: RateGate;
}

function json(data: unknown, status = 200) {
  return Response.json(data, {status, headers:{
    "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
    "Cross-Origin-Resource-Policy": "same-origin",
  }});
}

async function readQuestion(req: Request): Promise<string | null> {
  const length = Number(req.headers.get("content-length"));
  if (length > 1024 || !req.body || req.headers.get("content-encoding")) return null;
  const reader = req.body.getReader();
  const bytes = new Uint8Array(1024);
  let offset = 0;
  try {
    while (true) {
      const {value, done} = await reader.read();
      if (done) break;
      if (offset + value.byteLength > bytes.length) { await reader.cancel(); return null; }
      bytes.set(value, offset); offset += value.byteLength;
    }
    const body = JSON.parse(new TextDecoder("utf-8", {fatal:true}).decode(bytes.subarray(0, offset)));
    if (!body || Object.keys(body).length !== 1 || !validQuestion(body.question)) return null;
    return body.question.trim();
  } catch { return null; }
}

const model = /^[A-Za-z0-9](?:[A-Za-z0-9_.-]{0,45})$/;
export default {
  async fetch(req: Request, env: Env) {
    const url = new URL(req.url);
    if (url.pathname !== "/api/ask-malay") return env.ASSETS.fetch(req);
    const unavailable = () => json({error:"unavailable"}, 503);
    if (req.method !== "POST") return json({error:"post_required"},405);
    if (url.origin !== "https://malayraval.com" || url.search || req.headers.get("origin") !== url.origin ||
        req.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return json({error:"denied"},403);
    const ip = req.headers.get("CF-Connecting-IP");
    if (!ip || env.ASK_ENABLED !== "yes" || env.ASK_PROVIDER_SPEND_CAP_CONFIRMED !== "yes" ||
      !env.ASK_VAULT || !env.ASK_PASSWORD || !env.ASK_OPENAI_MODEL || !env.ASK_GROQ_MODEL ||
      !model.test(env.ASK_OPENAI_MODEL) || !model.test(env.ASK_GROQ_MODEL) ||
      !env.ASK_PER_VISITOR || !env.ASK_PER_LOCATION) return unavailable();

    try {
      if (!(await env.ASK_PER_VISITOR.limit({key:ip})).success) return json({error:"rate_limited"},429);
      const question = await readQuestion(req);
      if (!question) return json({error:"invalid_question"},400);
      if (!(await env.ASK_PER_LOCATION.limit({key:"ask-malay"})).success) return json({error:"rate_limited"},429);
      const ladder: Ladder = [{provider:"OpenAI", model:env.ASK_OPENAI_MODEL}, {provider:"Groq", model:env.ASK_GROQ_MODEL}];
      const signal = AbortSignal.any([req.signal, AbortSignal.timeout(9000)]);
      return json(await lookup(question, {vault:env.ASK_VAULT, password:env.ASK_PASSWORD, ladder, signal}));
    } catch { return unavailable(); }
  },
};

// Optional only: production's default wrangler.jsonc serves static files.
import { decryptVault } from "keyking-sdk";
import { lookup, type Ladder } from "../app/labs/ask/lookup";
import { validQuestion } from "../app/labs/ask/facts";
export { AskBudget } from "./budget";

type RateGate = { limit: (input: {key: string}) => Promise<{success: boolean}> };
interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  ASK_ENABLED?: string;
  ASK_PROVIDER_SPEND_CAP_CONFIRMED?: string;
  ASK_APPROVED_UNTIL?: string;
  ASK_OPENAI_MODEL?: string;
  ASK_GROQ_MODEL?: string;
  ASK_VAULT?: string;
  ASK_PASSWORD?: string;
  ASK_PER_VISITOR?: RateGate;
  ASK_PER_LOCATION?: RateGate;
  ASK_GLOBAL_BUDGET?: {
    getByName(name: string): { fetch(request: Request): Promise<Response> };
  };
}

const origin = "https://malayraval.com";
const ladder: Ladder = [
  {provider: "OpenAI", model: "gpt-6-luna"},
  {provider: "Groq", model: "openai/gpt-oss-20b"},
];

// Remember only successful structural validation. Never retain decrypted entries,
// share an in-flight request across events, or log errors from the SDK.
const validated = new WeakSet<Env>();
async function isScoped(env: Env, vault: string, password: string) {
  if (validated.has(env)) return true;
  const entries = await decryptVault(vault, password);
  if (entries.length !== 2 || !entries.some(e => e.provider === "OpenAI" && /^sk-[A-Za-z0-9_-]{20,300}$/.test(e.key))
      || !entries.some(e => e.provider === "Groq" && /^gsk_[A-Za-z0-9_-]{20,300}$/.test(e.key))) return false;
  validated.add(env);
  return true;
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

export default {
  async fetch(req: Request, env: Env) {
    const url = new URL(req.url);
    if (url.pathname !== "/api/ask-malay") return env.ASSETS.fetch(req);
    const unavailable = () => json({error:"unavailable"}, 503);
    const check = req.method === "GET";
    if (!check && req.method !== "POST") return json({error:"post_required"}, 405);
    if (url.origin !== origin || url.search || req.headers.get("x-ask-mode") !== "live-v1" ||
        (!check && (req.headers.get("origin") !== origin ||
          req.headers.get("content-type")?.split(";")[0].trim() !== "application/json"))) return json({error:"denied"},403);
    const ip = req.headers.get("CF-Connecting-IP");
    const until = Date.parse(env.ASK_APPROVED_UNTIL || "");
    const now = Date.now();
    if (!ip || env.ASK_ENABLED !== "yes" || env.ASK_PROVIDER_SPEND_CAP_CONFIRMED !== "yes" ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(env.ASK_APPROVED_UNTIL || "") ||
      !(until > now && until - now <= 31 * 86400000) ||
      !env.ASK_VAULT || env.ASK_VAULT.length > 4096 || !env.ASK_PASSWORD || env.ASK_PASSWORD.length < 20 ||
      env.ASK_OPENAI_MODEL !== ladder[0].model || env.ASK_GROQ_MODEL !== ladder[1].model ||
      !env.ASK_PER_VISITOR || !env.ASK_PER_LOCATION || !env.ASK_GLOBAL_BUDGET) return unavailable();
    const limit = () => json({error:"rate_limited"},429);
    try {
      const group = check ? "readiness" : "question";
      if (!(await env.ASK_PER_VISITOR.limit({key: group + ":" + ip})).success) return limit();
      const question = check ? null : await readQuestion(req);
      if (!check && !question) return json({error:"invalid_question"},400);
      if (!(await env.ASK_PER_LOCATION.limit({key:group})).success) return limit();
      if (!await isScoped(env, env.ASK_VAULT, env.ASK_PASSWORD)) return unavailable();
      // Only a method, no request data, crosses into this one shared counter.
      const budget = env.ASK_GLOBAL_BUDGET.getByName("ask-malay-global");
      const slot = await budget.fetch(new Request("https://counter.internal/", {method:req.method}));
      if (slot.status === 429) return limit();
      if (slot.status !== 204 || Date.now() >= until || req.signal.aborted) return unavailable();
      if (check) return json({ready:true});
      if (!question) return unavailable();
      const signal = AbortSignal.any([req.signal, AbortSignal.timeout(9000)]);
      return json(await lookup(question, {
        vault:env.ASK_VAULT, password:env.ASK_PASSWORD, ladder, signal, live:true,
      }));
    } catch { return unavailable(); }
  },
};

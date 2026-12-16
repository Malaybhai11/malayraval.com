import { generate, googleKey, models } from "./generate";
import { facts, validQuestion } from "../app/labs/ask/facts";
import { issueConsent, verifyConsent } from "./consent";
import { expandedPilot } from "./budget";
export { AskBudget } from "./budget";

type RateGate = { limit: (input: {key: string}) => Promise<{success: boolean}> };
export interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  ASK_ENABLED?: string;
  ASK_PROVIDER_SPEND_CAP_CONFIRMED?: string;
  ASK_LIMITED_PILOT?: string;
  ASK_APPROVED_UNTIL?: string;
  ASK_ROUTE_POLICY?: string;
  ASK_GEMINI_API_KEY?: string;
  ASK_MERCURY_API_KEY?: string;
  ASK_MERCURY_TEST_KEY?: string;
  ASK_CONSENT_KEY?: string;
  ASK_PER_VISITOR?: RateGate;
  ASK_PER_LOCATION?: RateGate;
  ASK_GLOBAL_BUDGET?: {
    getByName(name: string): { fetch(request: Request): Promise<Response> };
  };
}

const origin = "https://malayraval.com";


function json(data: unknown, status = 200) {
  return Response.json(data, {status, headers:{
    "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
    "Cross-Origin-Resource-Policy": "same-origin",
  }});
}

async function readQuestion(req: Request): Promise<{question:string; context:string[]} | null> {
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
    if (!body || !validQuestion(body.question) || Object.keys(body).some(k => k !== "question" && k !== "context")) return null;
    const context: unknown = body.context === undefined ? [] : body.context;
    if (!Array.isArray(context) || context.length > 2 || !context.every(id => facts.some(f => f.id === id))) return null;
    return {question:body.question.trim(), context};
  } catch { return null; }
}

export default {
  async fetch(req: Request, env: Env) {
    const url = new URL(req.url);
    if (url.pathname !== "/api/ask-malay") return env.ASSETS.fetch(req);
    const unavailable = () => json({error:"unavailable"}, 503);
    const limit = () => json({error:"rate_limited"},429);
    const check = req.method === "GET";
    if (!check && req.method !== "POST") return json({error:"post_required"},405);
    if (url.origin !== origin || url.search || req.headers.get("x-ask-mode") !== "live-v1" ||
        (!check && (req.headers.get("origin") !== origin ||
          req.headers.get("content-type")?.split(";")[0].trim() !== "application/json"))) return json({error:"denied"},403);

    const ip = req.headers.get("CF-Connecting-IP");
    const now = Date.now();
    const policy = env.ASK_ROUTE_POLICY;
    if (policy !== "gemini-direct-v1" && policy !== "mercury-direct-v1") return unavailable();
    // A separately approved recurring Mercury route keeps the existing
    // expanded-pilot budget and shutdown switch, but has no calendar expiry.
    const recurring = env.ASK_APPROVED_UNTIL === "no-expiry" &&
      policy === "mercury-direct-v1" && env.ASK_LIMITED_PILOT === expandedPilot &&
      env.ASK_PROVIDER_SPEND_CAP_CONFIRMED === "no";
    const until = recurring ? Infinity : Date.parse(env.ASK_APPROVED_UNTIL ?? "");
    const pilot = (env.ASK_LIMITED_PILOT === policy + ",25/day,250/month" ||
      (policy === "mercury-direct-v1" && env.ASK_LIMITED_PILOT === expandedPilot)) &&
      env.ASK_PROVIDER_SPEND_CAP_CONFIRMED === "no" && until - now <= 2 * 86400000;
    if (!ip || env.ASK_ENABLED !== "yes" ||
        (!recurring && (
          !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(env.ASK_APPROVED_UNTIL ?? "") ||
          !(until > now && until - now <= 31 * 86400000) ||
          (!pilot && env.ASK_PROVIDER_SPEND_CAP_CONFIRMED !== "yes")
        )) ||
        !env.ASK_CONSENT_KEY || !/^[a-f0-9]{64}$/.test(env.ASK_CONSENT_KEY) ||
        !env.ASK_PER_VISITOR || !env.ASK_PER_LOCATION || !env.ASK_GLOBAL_BUDGET) return unavailable();
    try {
      const provider = policy === "mercury-direct-v1" ? "Mercury" : "Gemini";
      const model = models[provider];
      const key = provider === "Mercury" ? env.ASK_MERCURY_API_KEY?.trim() : googleKey(env);
      if (provider === "Mercury" && !/^sk_[a-zA-Z0-9_-]{16,508}$/.test(key ?? "")) return unavailable();
      if (!key) return unavailable();
      const group = check ? "readiness" : "question";
      if (!(await env.ASK_PER_VISITOR.limit({key:group + ":" + ip})).success) return limit();
      const input = check ? null : await readQuestion(req);
      if (!check && !input) return json({error:"invalid_question"},400);
      if (!(await env.ASK_PER_LOCATION.limit({key:group})).success) return limit();

      const disclosure = {model, policy, credential:key, signingKey:env.ASK_CONSENT_KEY, until};
      if (!check && !await verifyConsent(req.headers.get("x-ask-consent") ?? "", disclosure)) {
        return json({error:"consent_expired"},409);
      }

      // Same singleton and UTC counters as past releases. Only a method and
      // fixed path reach SQLite; never forward a question, IP or credential.
      const budget = env.ASK_GLOBAL_BUDGET.getByName("ask-malay-global");
      const slot = await budget.fetch(new Request("https://counter.internal/", {method:req.method}));
      if (slot.status === 429) return limit();
      if (slot.status !== 204 || Date.now() >= until || req.signal.aborted) return unavailable();
      if (check) return json({ready:true, providers:[provider], consent:await issueConsent(disclosure)});
      if (!input) return unavailable();

      const signal = AbortSignal.any([req.signal, AbortSignal.timeout(Math.min(15000, Math.max(0, until - Date.now())))]);
      const answer = await generate(input.question, input.context, key, signal, provider);
      if (signal.aborted || Date.now() >= until) return unavailable();
      if (answer.outcome === "failed") return answer.status === 429 ? limit() : unavailable();
      return json({...answer, attempts:[{provider, model, ok:true}]});
    } catch { return unavailable(); }
  },
};

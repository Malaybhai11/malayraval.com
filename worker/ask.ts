// Optional only: production's default wrangler.jsonc serves static files.
import { KeyKing, decryptVault } from "./cited-sdk";
import { lookup, type Ladder } from "../app/labs/ask/lookup";
import { facts, validQuestion } from "../app/labs/ask/facts";
export { AskBudget } from "./budget";

type RateGate = { limit: (input: {key: string}) => Promise<{success: boolean}> };
export interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  ASK_ENABLED?: string;
  ASK_PROVIDER_SPEND_CAP_CONFIRMED?: string;
  ASK_LIMITED_PILOT?: string;
  ASK_APPROVED_UNTIL?: string;
  ASK_PROBE_APPROVED?: "fixed-once";
  ASK_PROBE_SHA256?: string;
  ASK_PROBE_FROM?: string;
  ASK_PROBE_UNTIL?: string;
  ASK_ROUTE_POLICY?: string;
  ASK_FUNDED_INCEPTION_SLOT?: string;
  ASK_INCEPTION_POOL?: string;
  ASK_POOL_ATTEMPTS?: string;
  ASK_MATCH_MARSHELL_PRIMARY?: "fresh";
  ASK_VAULT?: string;
  ASK_PASSWORD?: string;
  ASK_PER_VISITOR?: RateGate;
  ASK_PER_LOCATION?: RateGate;
  ASK_GLOBAL_BUDGET?: {
    getByName(name: string): { fetch(request: Request): Promise<Response> };
  };
}

const origin = "https://malayraval.com";
// Only portfolio-controlled providers and models. No caller-supplied routes.
const policy = "cited-v2";
const cutoff = Date.parse("2026-12-28T00:00:00Z");
async function scope(vault: string, password: string, funded?: string, marshell?: "fresh", poolMode?:string, poolAttempts?:string) {
  const entries = await decryptVault(vault,password);
  const acceptable = (s:string) => /^[A-Za-z0-9._~+/-]{1,512}={0,2}$/.test(s);
  const choose = (provider: string) =>
    entries.find(e=>e.provider.toLowerCase()===provider && acceptable(e.key))?.key;
  const candidates: {provider:"Groq"|"Gemini"|"Inception";model:string;key:string}[] = [];
  const groq = choose("groq"), gemini = choose("gemini");
  let pool="";
  let keysPerTier=1;
  if (poolMode || poolAttempts) {
    const remainder=poolMode==="independent-remainder-v2";
    if (funded || marshell || (!remainder && poolMode!=="independent-v1") ||
        !/^(?:[2-9]|1[0-9]|20)$/.test(poolAttempts??"") || Date.now()>=cutoff) return "no_authorized_route";
    let keys=[...new Set(entries.filter(e=>e.provider.toLowerCase()==="inception").map(e=>e.key))];
    if (keys.length<2 || keys.length>20 || !keys.every(acceptable)) return "no_authorized_route";
    if (remainder) {
      // Exclude both credential identities already rejected in earlier checks.
      // The same vault has the same insertion and SDK lexical order.
      const retired=new Set([keys[0],[...keys].sort()[0]]);
      if (retired.size!==2 || Number(poolAttempts)>18) return "no_authorized_route";
      keys=keys.filter(key=>!retired.has(key));
      if (!keys.length) return "no_authorized_route";
    }
    keysPerTier=Math.min(keys.length,Number(poolAttempts));
    // Bind the one-shot owner approval to this exact ciphertext, inside
    // the Worker only. A later replacement must never inherit approval.
    const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(vault));
    pool=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,"0")).join("");
    if (remainder) pool="v2:"+pool;
    for(const key of keys) candidates.push({provider:"Inception",model:"mercury-3",key});
  } else if (groq) candidates.push({provider:"Groq",model:"openai/gpt-oss-20b",key:groq});
  if (!pool && gemini && gemini!==groq) candidates.push({provider:"Gemini",model:"gemini-3.1-flash-lite",key:gemini});
  // No default Inception credential after a 402. Unlock one explicitly,
  // only with a separately confirmed, owner-approved funded slot (1-based).
  if (!candidates.length && funded && /^[1-9][0-9]?$/.test(funded) && Date.now()<cutoff) {
    const key = entries.filter(e=>e.provider.toLowerCase()==="inception")[Number(funded)-1]?.key;
    if (key && acceptable(key)) candidates.push({provider:"Inception", model:"mercury-3",key});
  }
  if (marshell === "fresh") {
    if (Date.now()>=cutoff || candidates.length || funded) return "no_authorized_route";
    // KeyKing 3.1.1 QuotaMap.sortKeys gives every key equal headroom on
    // a fresh instance and breaks ties by lexical order. Match exactly that
    // one primary, or stop. Never advance to another entry after a failure.
    const pool = entries.filter(e=>e.provider.toLowerCase()==="inception").map(e=>e.key);
    const primary = [...new Set(pool)].sort()[0];
    if (!primary || !acceptable(primary)) return "no_authorized_route";
    if (primary === pool.find(acceptable)) return "same_primary";
    candidates.push({provider:"Inception",model:"mercury-3",key:primary});
  }
  if (!candidates.length) return "no_authorized_route";
  const ladder:Ladder = (pool ? candidates.slice(0,1) : candidates).map(({provider,model})=>({provider,model}));
  const encode = new TextEncoder();
  const base64 = (data: Uint8Array) => btoa(String.fromCharCode(...data));
  const secret = base64(crypto.getRandomValues(new Uint8Array(32)));
  const salt = crypto.getRandomValues(new Uint8Array(32));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const raw = await crypto.subtle.importKey("raw", encode.encode(secret), "PBKDF2", false, ["deriveKey"]);
  const wrapping = await crypto.subtle.deriveKey(
    {name:"PBKDF2",hash:"SHA-256",iterations:100000,salt}, raw,
    {name:"AES-GCM",length:256},false,["encrypt"],
  );
  const bytes = encode.encode(JSON.stringify(candidates.map(({provider,key})=>({provider,key}))));
  try {
    const payload = await crypto.subtle.encrypt({name:"AES-GCM",iv}, wrapping, bytes);
    return {vault:"KK_VAULT_" + base64(new Uint8Array([...salt,...iv,...new Uint8Array(payload)])), password:secret,ladder,pool,keysPerTier};
  } finally { bytes.fill(0); }
}

// Owner-only, single-use QA. No user data or reusable credentials.
async function verifyProbe(req: Request, env: Env, now: number) {
  const from = Date.parse(env.ASK_PROBE_FROM ?? "");
  const until = Date.parse(env.ASK_PROBE_UNTIL ?? "");
  const token = req.headers.get("authorization")?.match(/^Bearer ([0-9a-f]{64})$/)?.[1];
  if (!token || Number(req.headers.get("content-length")) !== 0 || req.headers.has("transfer-encoding") || env.ASK_ENABLED !== "no" || env.ASK_APPROVED_UNTIL ||
      !(from <= now && now < until && until - from <= 600000) ||
      !/^[0-9a-f]{64}$/.test(env.ASK_PROBE_SHA256 ?? "")) return 0;
  const result = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  const hex = Array.from(new Uint8Array(result), b => b.toString(16).padStart(2, "0")).join("");
  return hex === env.ASK_PROBE_SHA256 ? until : 0;
}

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
    let diagnostic = "";
    const unavailable = () => json({error:diagnostic || "unavailable"}, 503);
    const check = req.method === "GET";
    if (!check && req.method !== "POST") return json({error:"post_required"}, 405);
    const probe = !check && req.headers.get("x-ask-mode") === "owner-probe-v1";
    if (url.origin !== origin || url.search || (!probe && req.headers.get("x-ask-mode") !== "live-v1") ||
        (!check && !probe && (req.headers.get("origin") !== origin ||
          req.headers.get("content-type")?.split(";")[0].trim() !== "application/json"))) return json({error:"denied"},403);
    const ip = req.headers.get("CF-Connecting-IP");
    const now = Date.now();
    const until = probe ? await verifyProbe(req,env,now) : Date.parse(env.ASK_APPROVED_UNTIL || "");
    if (probe && !until) return unavailable();
    if (probe) diagnostic = "configuration";
    if (!probe && (env.ASK_ENABLED !== "yes" || env.ASK_PROBE_SHA256 || env.ASK_PROBE_FROM || env.ASK_PROBE_UNTIL ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(env.ASK_APPROVED_UNTIL || "") ||
      !(until > now && until - now <= 31 * 86400000))) return unavailable();
    // Public pilot explicitly authorizes application-only quotas for at most
    // 48 hours. Never infer or claim a provider-side spending cap.
    const pilot = env.ASK_LIMITED_PILOT === "cited-v2,25/day,250/month" &&
      env.ASK_PROVIDER_SPEND_CAP_CONFIRMED === "no" && until - now <= 2 * 86400000;
    if (!ip || (probe ? env.ASK_PROBE_APPROVED !== "fixed-once" : !pilot && env.ASK_PROVIDER_SPEND_CAP_CONFIRMED !== "yes") ||
      !env.ASK_VAULT || env.ASK_VAULT.length > 4096 || !env.ASK_PASSWORD || env.ASK_PASSWORD.length > 1024 ||
      env.ASK_ROUTE_POLICY !== policy ||
      !env.ASK_GLOBAL_BUDGET) return unavailable();
    const limit = () => json({error:"rate_limited"},429);
    try {
      const group = check ? "readiness" : "question";
      if (!probe && (!env.ASK_PER_VISITOR || !env.ASK_PER_LOCATION)) return unavailable();
      if (!probe && !(await env.ASK_PER_VISITOR!.limit({key: group + ":" + ip})).success) return limit();
      const input = probe ? {question:"Who is Malay?", context:[]} : check ? null : await readQuestion(req);
      const question = input?.question;
      if (!check && !question) return json({error:"invalid_question"},400);
      if (!probe && !(await env.ASK_PER_LOCATION!.limit({key:group})).success) return limit();
      if (probe) diagnostic = "vault_unlock";
      const isolated = await scope(env.ASK_VAULT, env.ASK_PASSWORD, env.ASK_FUNDED_INCEPTION_SLOT, env.ASK_MATCH_MARSHELL_PRIMARY, env.ASK_INCEPTION_POOL, env.ASK_POOL_ATTEMPTS);
      if (typeof isolated === "string") {
        if (probe) diagnostic = isolated;
        return unavailable();
      }
      if (probe) diagnostic = "reservation";
      // Never pass prompts, request headers or credentials to the counter.
      const budget = env.ASK_GLOBAL_BUDGET.getByName("ask-malay-global");
      const {pool,ladder,keysPerTier}=isolated;
      const counter=(path:string,method:string,position=0)=>budget.fetch(new Request("https://counter.internal"+path,{
        method, headers:pool ? {"x-pool":pool,"x-position":String(position)} : {},
      }));
      const slot=await counter(probe ? "/probe" : "/",req.method);
      if (slot.status === 429) return limit();
      const expiration=ladder[0].provider==="Inception"?Math.min(until,cutoff):until;
      if (slot.status !== 204 || Date.now() >= expiration || req.signal.aborted) return unavailable();
      const skip=Number(slot.headers.get("x-skip"));
      if (!Number.isInteger(skip) || skip<0 || skip>=keysPerTier) return unavailable();
      if (check) return json({ready:true,providers:ladder.map(r=>r.provider)});
      if (!question) return unavailable();
      if (probe) diagnostic = "execution";
      const signal = AbortSignal.any([req.signal, AbortSignal.timeout(Math.min(9000,Math.max(0,expiration-Date.now())))]);
      const admit=async(index:number)=>{
        if(signal.aborted || Date.now()>=expiration || index>=keysPerTier*ladder.length) return false;
        const admitted=await counter("/attempt","POST",skip+index);
        return admitted.status===204 && !signal.aborted && Date.now()<expiration;
      };
      const result=await lookup(question, {
        ...isolated, sdk:KeyKing, skip, admit, signal, live:true, context:input?.context,
      });
      if (pool && result.outcome==="failed" && result.attempts.at(-1)?.status===402) {
        // No approved route remains, or the rejection was ambiguous. Do not
        // put the visitor in a retry loop or revisit a rejected account.
        await counter("/closed","POST");
      }
      if (probe && pool && result.outcome==="answer" && result.ids.length===1 && result.ids[0]==="bio") {
        if ((await counter("/verified","POST",result.attempts.length-1)).status!==204) return unavailable();
      }
      return json(result);
    } catch { return unavailable(); }
  },
};

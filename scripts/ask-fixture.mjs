// Local-only fixture. No environment variables or provider credentials.
// Miniflare intercepts ALL egress; even unexpected hosts receive mock errors.
import { build } from "esbuild";
import { Miniflare, Response, convertV4MiniflareOptions } from "miniflare";
import { randomBytes, pbkdf2Sync, createCipheriv } from "node:crypto";

export const origin = "https://malayraval.com";
const openAI = "https://api.openai.com/v1/chat/completions";
const groq = "https://api.groq.com/openai/v1/chat/completions";
const primary = "gpt-6-luna";
const secondary = "openai/gpt-oss-20b";

export async function fixture({overrides={}, extra=false, edgeLimit=100, owner=false}={}) {
  const password = randomBytes(24).toString("hex");
  const salt = randomBytes(32), iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm",pbkdf2Sync(password,salt,100000,32,"sha256"),iv);
  const entries = [
    {provider:"OpenAI", key:"sk-" + "mock-only".repeat(4)},
    {provider:"Groq", key:"gsk_" + "mock-only".repeat(4)},
  ];
  if (extra) entries.push({provider:"Extra",key:"unused"});
  const vault = "KK_VAULT_" + Buffer.concat([salt,iv,cipher.update(JSON.stringify(entries)),cipher.final(),cipher.getAuthTag()]).toString("base64");
  const bundle = await build({entryPoints:[owner ? "worker/owner.ts" : "worker/ask.ts"],bundle:true,platform:"browser",format:"esm",target:"es2022",write:false});
  const calls = [];
  const engine = new Miniflare(convertV4MiniflareOptions({
    modules:true, script:bundle.outputFiles[0].text, compatibilityDate:"2026-12-01", cf:false,
    durableObjects:{ASK_GLOBAL_BUDGET:{className:"AskBudget",useSQLite:true}},
    ratelimits:{
      ASK_PER_VISITOR:{namespace_id:"1",simple:{limit:edgeLimit,period:60}},
      ASK_PER_LOCATION:{namespace_id:"2",simple:{limit:edgeLimit,period:60}},
    },
    bindings:{
      ASK_VAULT:vault,ASK_PASSWORD:password,ASK_OPENAI_MODEL:primary,ASK_GROQ_MODEL:secondary,
      ASK_ENABLED:"yes",ASK_PROVIDER_SPEND_CAP_CONFIRMED:"yes",
      ASK_APPROVED_UNTIL:new Date(Date.now()+3600000).toISOString().split(".")[0]+"Z",...overrides,
    },
    outboundService: async req => {
      const isFirst=req.url===openAI;
      if (!isFirst && req.url!==groq) {
        calls.push({invalid:true});
        return new Response("Unexpected route", {status:403});
      }
      const data=await req.json();
      const validAuth=req.headers.get("authorization")==="Bearer "+entries[isFirst ? 0 : 1].key;
      calls.push({model:data.model, validAuth, validBody:data.max_completion_tokens===384 &&
        data.reasoning_effort==="low" && !("max_tokens" in data) && data.stream===false &&
        !data.tools && data.model===(isFirst ? primary : secondary)});
      const q=data.messages.at(-1).content;
      if(q==="Fail both" || (isFirst && q.includes("rate limit"))) {
        return Response.json({error:{message:"private upstream failure"}},{status: isFirst?429:503});
      }
      const content = q==="Invalid selection" ? '["<script>"]' : q.includes("rate limit") ? '["failover"]' : '["bio"]';
      return Response.json({
        id:"fixture",object:"chat.completion",model:data.model,
        choices:[{index:0,message:{role:"assistant",content,reasoning:"unpublished reasoning"},finish_reason:"stop"}],
      });
    },
  }));
  async function request(question) {
    const method=question===undefined ? "GET":"POST";
    return engine.dispatchFetch(origin+"/api/ask-malay",{
      method, headers:{origin,"CF-Connecting-IP":"192.0.2.10","X-Ask-Mode":"live-v1","Content-Type":"application/json"},
      body:method==="POST" ? JSON.stringify({question}):undefined,
    });
  }
  const probe=(proof,body)=>engine.dispatchFetch(origin+"/api/ask-malay",{
    method:"POST",headers:{"CF-Connecting-IP":"192.0.2.10","X-Ask-Mode":"owner-probe-v1","Authorization":"Bearer "+proof},body,
  });
  return {request,probe,calls,dispose:()=>engine.dispose()};
}

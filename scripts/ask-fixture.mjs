// Local-only fixture. No environment variables or provider credentials.
// Miniflare intercepts ALL egress; even unexpected hosts receive mock errors.
import { build } from "esbuild";
import { Miniflare, Response, convertV4MiniflareOptions } from "miniflare";
import { randomBytes, pbkdf2Sync, createCipheriv } from "node:crypto";

export const origin = "https://malayraval.com";
const endpoint = "https://api.groq.com/openai/v1/chat/completions";
const google = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
const inception = "https://api.inceptionlabs.ai/v1/chat/completions";
const model = "openai/gpt-oss-20b";

export async function fixture({overrides={}, poolSize=0, combined=false,remainderGrant, failCount=0, poolFailure, repeat=false, shape="normal", edgeLimit=100, owner=false, password=randomBytes(24).toString("hex")}={}) {
  const salt = randomBytes(32), iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm",pbkdf2Sync(password,salt,100000,32,"sha256"),iv);
  const token = "mock-only.token-without-provider-prefix";
  const entries = [{provider:"OpenAI", key:"unused-mock-only"}];
  const mockPool=Array.from({length:poolSize},(_,i)=>"mock-only-pool-"+String(i).padStart(2,"0"));
  for (const key of mockPool.slice().reverse()) entries.push({provider:"Inception",key});
  if (repeat) entries.push({provider:"Inception",key:mockPool[0]});
  if (!poolSize && (!owner || !["missing","invalid"].includes(shape))) entries.push({provider:"Inception",key:shape==="same" ? "aa-blocked-mock-only" : "blocked-mock-only"},{provider:"Inception",key:"approved-mock-only"});
  if (!owner && !["missing","gemini"].includes(shape)) entries.push({provider:"Groq",key:shape==="invalid" ? "space in bearer" : token});
  if (shape==="duplicate") entries.push({provider:"GROQ",key:"ambiguous-mock-only"});
  if (shape==="both" || shape==="gemini") entries.push({provider:"Gemini",key:"google-mock-only"});
  const vault = "KK_VAULT_" + Buffer.concat([salt,iv,cipher.update(JSON.stringify(entries)),cipher.final(),cipher.getAuthTag()]).toString("base64");
  // Test-only dual entrypoint shares one SQLite object between owner and
  // public simulations. No production entrypoint includes this wrapper.
  const entry=combined ? {stdin:{resolveDir:process.cwd(),contents:`
    import owner from "./worker/owner.ts";
    import ask from "./worker/ask.ts";
    export {AskBudget} from "./worker/budget.ts";
    export default {fetch(req,env){
      const probe=req.headers.get("x-ask-mode")==="owner-probe-v1";
      if(probe && req.headers.get("x-test-remainder")==="true") return owner.fetch(req,{...env,ASK_OWNER_GRANT:env.TEST_GRANT});
      return probe ? owner.fetch(req,env) : ask.fetch(req,env);
    }};
  `}} : {entryPoints:[owner ? "worker/owner.ts" : "worker/ask.ts"]};
  const bundle = await build({...entry,bundle:true,platform:"browser",format:"esm",target:"es2022",write:false});
  const calls = [];
  const engine = new Miniflare(convertV4MiniflareOptions({
    modules:true, script:bundle.outputFiles[0].text, compatibilityDate:"2026-12-01", cf:false,
    durableObjects:{ASK_GLOBAL_BUDGET:{className:"AskBudget",useSQLite:true}},
    ratelimits:{
      ASK_PER_VISITOR:{namespace_id:"1",simple:{limit:edgeLimit,period:60}},
      ASK_PER_LOCATION:{namespace_id:"2",simple:{limit:edgeLimit,period:60}},
    },
    bindings:{
      TEST_GRANT:remainderGrant??"",ASK_VAULT:vault,ASK_PASSWORD:password,ASK_ROUTE_POLICY:"cited-v2",
      ASK_ENABLED:"yes",ASK_PROVIDER_SPEND_CAP_CONFIRMED:"yes",
      ASK_APPROVED_UNTIL:new Date(Date.now()+3600000).toISOString().split(".")[0]+"Z",...overrides,
    },
    outboundService: async req => {
      if (![endpoint,google,inception].includes(req.url) || req.method!=="POST") {
        calls.push({invalid:true});
        return new Response("Unexpected route", {status:403});
      }
      const data=await req.json();
      const expected=req.url===endpoint ? token : req.url===google ? "google-mock-only" : "approved-mock-only";
      const position=mockPool.findIndex(k=>req.headers.get("authorization")==="Bearer "+k);
      const validAuth=poolSize ? position>=0 && req.url===inception : req.headers.get("authorization")==="Bearer "+expected;
      const schema=data.response_format?.json_schema;
      const q=data.messages.at(-1).content;
      calls.push({...(poolSize?{position}:{}),model:data.model, validAuth, validBody:data.max_tokens===96 &&
        data.reasoning_effort===(req.url===inception ? "instant" : "low") && !("max_completion_tokens" in data) && data.stream===false &&
        !data.tools && data.model===(req.url===endpoint ? model : req.url===google ? "gemini-3.1-flash-lite" : "mercury-3") && data.response_format?.type==="json_schema" &&
        schema?.strict===true && schema.schema.properties.ids.items.enum.includes("bio") &&
        data.messages.length===2 && data.messages[0].role==="system" && data.messages[1].role==="user" &&
        (combined || !owner || q==="Who is Malay?") && Buffer.byteLength(JSON.stringify(data)) <= 4096});
      if(poolSize && position<(typeof failCount==="function"?failCount(q):failCount)) {
        if(poolFailure?.prior && position===0) return Response.json({error:{message:"Unknown failure"}},{status:402});
        if(poolFailure==="partial")return Response.json({choices:[{message:{content:'{"ids":["bio"]}'},finish_reason:"length"}]});
        if(poolFailure==="slow") await new Promise(resolve=>setTimeout(resolve,4200));
        return Response.json(poolFailure?.body??{error:{message:"Account is inactive",type:"billing_error",code:"account_inactive"}},
          {status:poolFailure?.status??402,headers:poolFailure?.headers??{}});
      }
      if(q==="Payment needed" || shape==="declined") return Response.json({error:{message:"private upstream failure"}},{status:402});
      if(q==="Failure" || (req.url===endpoint && q==="What happens on a rate limit?")) {
        return Response.json({error:{message:"private upstream failure"}},{status:q==="Failure"?503:429});
      }
      const content = JSON.stringify({ids:[q==="What about that?" && data.messages[0].content.endsWith("Prior source IDs for follow-ups: keyking") ? "keyking" : q==="Invalid selection" ? "<script>" : q.includes("handle") ? "failover" : "bio"]});
      return Response.json({
        id:"fixture",object:"chat.completion",model:data.model,
        choices:[{index:0,message:{role:"assistant",content,reasoning:"unpublished reasoning"},finish_reason:"stop"}],
      });
    },
  }));
  async function request(question,context) {
    const method=question===undefined ? "GET":"POST";
    return engine.dispatchFetch(origin+"/api/ask-malay",{
      method, headers:{origin,"CF-Connecting-IP":"192.0.2.10","X-Ask-Mode":"live-v1","Content-Type":"application/json"},
      body:method==="POST" ? JSON.stringify({question,context}):undefined,
    });
  }
  const probe=(proof,body,remainder=false)=>engine.dispatchFetch(origin+"/api/ask-malay",{
    method:"POST",headers:{"CF-Connecting-IP":"192.0.2.10","X-Ask-Mode":"owner-probe-v1","Authorization":"Bearer "+proof,"x-test-remainder":String(remainder)},body,
  });
  return {request,probe,calls,dispose:()=>engine.dispose()};
}

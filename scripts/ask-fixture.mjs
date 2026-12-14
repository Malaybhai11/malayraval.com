// Local only: all egress goes to a fixture, never to a network provider.
import { build } from "esbuild";
import { Miniflare, Response, convertV4MiniflareOptions } from "miniflare";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";

const config = JSON.parse(readFileSync("wrangler.jsonc", "utf8"));

export const origin = "https://malayraval.com";
export const primary = "AQ." + "test-only.".repeat(3);
export const legacy = "AIza" + "a".repeat(35);
export const endpoint = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent";
export const expiry = (ms=3600000)=>new Date(Date.now()+ms).toISOString().split(".")[0]+"Z";

export async function fixture({overrides={},edgeLimit=100,useLegacy=false}={}) {
  const bundle = await build({entryPoints:[config.main],bundle:true,platform:"browser",format:"esm",target:"es2022",write:false});
  const calls = [];
  const engine = new Miniflare(convertV4MiniflareOptions({
    modules:true,script:bundle.outputFiles[0].text,compatibilityDate:config.compatibility_date,cf:false,
    durableObjects:{ASK_GLOBAL_BUDGET:{className:"AskBudget",useSQLite:true}},
    ratelimits:Object.fromEntries(config.ratelimits.map(({name,namespace_id,simple}) =>
      [name,{namespace_id,simple:{...simple,limit:edgeLimit}}])),
    bindings:{
      ASK_CONSENT_KEY:randomBytes(32).toString("hex"),ASK_ROUTE_POLICY:"gemini-direct-v1",
      ASK_ENABLED:"yes",ASK_PROVIDER_SPEND_CAP_CONFIRMED:"yes",
      ...(useLegacy ? {} : {ASK_GEMINI_API_KEY:primary}), ASK_MERCURY_TEST_KEY:legacy,
      ASK_APPROVED_UNTIL:expiry(),...overrides,
    },
    outboundService:async req=>{
      const data = await req.json();
      if (req.url === "https://api.inceptionlabs.ai/v1/chat/completions") {
        const question = data.messages[1].content;
        calls.push({
          request:req.method === "POST" && req.headers.get("authorization") === "Bearer " + overrides.ASK_MERCURY_API_KEY
            && !req.headers.has("x-goog-api-key"),
          body:data.model === "mercury-3" && data.reasoning_effort === "instant" && data.max_tokens === 320
            && data.response_format.json_schema.schema.properties.id.enum.includes("bio")
            && data.messages.length === 2 && data.messages[0].content.includes("Jamnagar"),
        });
        if (question === "HTTP 401") return Response.json({}, {status:401});
        const reply = {id:question === "Bad citation" ? "alien" : "bio", text:""};
        if (question === "Is Malay a good designer?") {
          reply.id = "theme";
          reply.text = "Absolutely. Kana Dojo merged his Mountain Onsen theme.";
        }
        if (question.startsWith("roast")) {
          reply.id = "banter";
          reply.text = question === "roast unsafe" ? "<script>" : "Fixture punchline";
        }
        return Response.json({choices:[{finish_reason:"stop",message:{content:JSON.stringify(reply)}}]});
      }
      const q = data.contents?.[0].parts?.[0].text;
      const config = data.generationConfig;
      calls.push({
        request:req.method==="POST" && req.url===endpoint && req.headers.get("x-goog-api-key")===(useLegacy?legacy:primary)
          && !["authorization","cookie","origin","cf-connecting-ip","x-ask-consent"].some(k=>req.headers.has(k)),
        body:config?.maxOutputTokens===320 && config?.candidateCount===1 && config?.thinkingConfig?.thinkingLevel==="LOW"
          && config?.responseMimeType==="application/json" && config?.responseJsonSchema?.properties.ids.items.enum.includes("bio")
          && data.contents.length===1 && data.contents[0].role==="user" && !data.tools && !data.model
          && data.systemInstruction.parts[0].text.includes("Jamnagar") && Buffer.byteLength(JSON.stringify(data))<=16384,
      });
      if (q==="Slow answer") await new Promise(resolve=>setTimeout(resolve,4100));
      if (q==="Redirect") return new Response(null,{status:302,headers:{Location:"https://example.org/wrong-host"}});
      if (q.startsWith("HTTP ")) return Response.json({error:"private upstream details"},{status:Number(q.slice(5))});
      if (q==="Malformed") return new Response("invalid",{headers:{"Content-Type":"application/json"}});
      if (q==="Oversized") return Response.json({value:"a".repeat(50000)});
      const follow = data.systemInstruction.parts[0].text.endsWith("Prior source IDs: keyking");
      const reply = q==="Unknown" ? {text:"",ids:[]} : {
        ids:q==="Bad citation" ? ["alien"] : follow ? ["keyking"] : ["bio"],
        text:q==="Unsafe text" ? "<script>" : follow ? "KeyKing can route requests." : "Malay is a developer from Jamnagar.",
      };
      return Response.json({candidates:[{finishReason:q==="Partial" ? "MAX_TOKENS" : "STOP",
        content:{role:"model",parts:[{thought:true,text:"private reasoning"},{text:JSON.stringify(reply)}]}}]});
    },
  }));
  let token;
  async function raw(question,context,proof,headers={},other={}) {
    const method=question===undefined ? "GET":"POST";
    return engine.dispatchFetch(origin+"/api/ask-malay",{
      method,headers:{origin,"CF-Connecting-IP":"192.0.2.10","X-Ask-Mode":"live-v1","Content-Type":"application/json",
        ...(proof?{"X-Ask-Consent":proof}:{}),...headers},
      body:method==="POST" ? JSON.stringify({question,context,...other}):undefined,
    });
  }
  async function request(question,context) {
    if(question===undefined || !token) {
      const status=await raw();
      if(!status.ok)return status;
      token=(await status.clone().json()).consent;
      if(question===undefined)return status;
    }
    return raw(question,context,token);
  }
  return {request, raw, calls, dispose:()=>engine.dispose()};
}

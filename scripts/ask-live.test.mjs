import { test } from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./ask-fixture.mjs";

test("the live SDK uses one credential per authorized provider, sanitizes failures, and reserves global slots atomically", async () => {
  const {request,calls,dispose}=await fixture();
  try {
    assert.deepEqual(await (await request()).json(),{ready:true,providers:["Groq"]});
    assert.equal(calls.length,0);
    const primary=await (await request("Who is Malay?")).json();
    assert.deepEqual(primary.ids,["bio"]);
    assert.equal(primary.attempts.length,1);
    assert.deepEqual(primary.attempts.map(a=>[a.provider,a.model,a.ok]),[["Groq","openai/gpt-oss-20b",true]]);
    const denied=await (await request("What happens on a rate limit?")).json();
    assert.deepEqual(denied.ids,[]);
    assert.deepEqual(denied.attempts.map(a=>[a.provider,a.ok,a.status]),[["Groq",false,429]]);
    assert.ok(!denied.fallback);
    const invalid=await (await request("Invalid selection")).json();
    const failure=await (await request("Failure")).json();
    assert.equal(invalid.outcome,"failed");
    assert.equal(failure.outcome,"failed");
    assert.equal(failure.attempts.length,1);
    assert.doesNotMatch(JSON.stringify([primary,denied,invalid,failure]),/mock-only|<script>|KK_VAULT_|private upstream|unpublished reasoning|192\.0\.2|Who is Malay/);
    assert.equal(calls.length,4);
    // Four slots spent already, including both failures. Concurrent attempts cannot
    // pass the global day cap even with the local edge limits deliberately raised.
    const batch=await Promise.all(Array.from({length:27},async()=>{const r=await request("Who is Malay?");await r.text();return r.status;}));
    assert.equal(batch.filter(s=>s===200).length,21);
    assert.equal(batch.filter(s=>s===429).length,6);
    assert.equal(calls.length,25);
    assert.ok(calls.every(c=>c.validAuth && c.validBody));
    assert.equal((await request()).status,429);
  } finally { await dispose(); }
});

test("live readiness declines unapproved configurations without provider traffic",async()=>{
  for (const options of [{shape:"missing"},{shape:"invalid"},{overrides:{ASK_PASSWORD:"invalid-long-password-should-not-unlock"}},{overrides:{ASK_ENABLED:"no"}},
    {overrides:{ASK_APPROVED_UNTIL:"2000-01-01T00:00:00Z"}},{overrides:{ASK_ROUTE_POLICY:"unapproved"}},
    {overrides:{ASK_PROVIDER_SPEND_CAP_CONFIRMED:"no"}}]) {
    const {request,calls,dispose}=await fixture(options);
    try {
      assert.equal((await request()).status,503);
      assert.equal((await request("Who is Malay?")).status,503);
      assert.equal(calls.length,0);
    } finally {await dispose()}
  }
});

test("the production stage rejects every API request even with variables set",async()=>{
  const {build}=await import("esbuild");
  const {readFileSync}=await import("node:fs");
  const config=JSON.parse(readFileSync("wrangler.jsonc","utf8"));
  assert.ok(["worker/stage.ts","worker/owner.ts"].includes(config.main));
  assert.deepEqual(config.assets.run_worker_first,["/api/ask-malay"]);
  assert.equal(config.assets.binding,"ASSETS");
  assert.deepEqual(config.durable_objects.bindings,[{name:"ASK_GLOBAL_BUDGET",class_name:"AskBudget"}]);
  assert.deepEqual(config.migrations,[{tag:"ask-budget-v1",new_sqlite_classes:["AskBudget"]}]);
  const bundle=await build({entryPoints:["worker/stage.ts"],bundle:true,platform:"browser",format:"esm",write:false});
  const code=bundle.outputFiles[0].text;
  assert.doesNotMatch(code,/ASK_VAULT|ASK_PASSWORD|openai\.com|groq\.com|inceptionlabs\.ai|keyking-sdk|console\./i);
  const {default:handler}=await import("data:text/javascript;base64,"+Buffer.from(code).toString("base64"));
  const env=new Proxy({ASSETS:{fetch:()=>new Response("unchanged static page")}},{
    get(target,key){assert.equal(key,"ASSETS","stage must not access any secret");return target[key];},
  });
  for(const method of ["GET","POST","OPTIONS","PUT","DELETE","HEAD"]){
    const response=await handler.fetch(new Request("https://malayraval.com/api/ask-malay?test",{method}),env);
    assert.equal(response.status,503);
    assert.deepEqual(await response.json(),{ready:false});
    assert.match(response.headers.get("cache-control"),/no-store/);
  }
  assert.equal(await (await handler.fetch(new Request("https://malayraval.com/labs/"),env)).text(),"unchanged static page");
});
test("Cloudflare runtime serves existing assets and headers without any external requests",async()=>{
  const {Miniflare, convertV4MiniflareOptions, Response}=await import("miniflare");
  const {build}=await import("esbuild");
  const {readFileSync}=await import("node:fs");
  const cfg=JSON.parse(readFileSync("wrangler.jsonc","utf8"));
  const {directory,binding,run_worker_first,...assetConfig}=cfg.assets;
  const code=(await build({entryPoints:[cfg.main],bundle:true,platform:"browser",format:"esm",write:false})).outputFiles[0].text;
  let calls=0;
  const engine=new Miniflare(convertV4MiniflareOptions({
    name:cfg.name,cf:false,compatibilityDate:cfg.compatibility_date,modules:true,script:code,
    assets:{routerConfig:{has_user_worker:true},directory,binding,run_worker_first,assetConfig},
    outboundService:async()=>{calls++;return new Response(null,{status:403});},
  }));
  try{
    const fetch=(path,init)=>engine.dispatchFetch("https://malayraval.com"+path,init);
    for(const path of ["/","/about/","/labs/","/sitemap.xml","/robots.txt","/ask-malay-demo.js"]) {
      const res=await fetch(path);
      assert.equal(res.status,200,path);
      assert.equal(res.headers.get("x-content-type-options"),"nosniff");
      const body=await res.text();
      if(path==="/labs/") assert.ok(body.includes('id="ask-malay"'));
      if(path==="/ask-malay-demo.js") assert.match(res.headers.get("content-security-policy"),/connect-src 'none'/);
    }
    const missing=await fetch("/not-a-page/");
    assert.equal(missing.status,404);
    for(const method of ["GET","POST"]) {
      const res=await fetch("/api/ask-malay",{method,headers:{"X-Ask-Mode":"live-v1"}});
      assert.equal(res.status,503);
      assert.deepEqual(await res.json(),{ready:false});
    }
    assert.equal(calls,0);
  }finally{await engine.dispose()}
});

test("owner probe is time-boxed, fixed input and atomically one-shot even under concurrent retries",{skip: Date.now()>=Date.parse("2026-12-28T00:00:00Z")},async()=>{
  const {randomBytes,createHash}=await import("node:crypto");
  const token=randomBytes(32).toString("hex");
  const opts={
    authorization:"fixed-once",digest:createHash("sha256").update(token).digest("hex"),
    from:new Date(Date.now()-5000).toISOString(),until:new Date(Date.now()+295000).toISOString(),
  };
  const {request,probe,calls,dispose}=await fixture({password:"synthetic-short",owner:true,overrides:{ASK_OWNER_GRANT:JSON.stringify(opts)}});
  try {
    assert.equal((await request()).status,503);
    assert.equal((await request("Who is Malay?")).status,503);
    assert.equal((await probe("0".repeat(64))).status,503);
    assert.equal((await probe(token,"custom prompt")).status,503);
    assert.equal(calls.length,0);
    const batch=await Promise.all(Array.from({length:6},async()=> {
      const r=await probe(token); if(r.status===200) assert.deepEqual((await r.json()).ids,["bio"]); return r.status;
    }));
    assert.equal(batch.filter(s=>s===200).length,1,JSON.stringify(batch));
    assert.equal(batch.filter(s=>s===429).length,5);
    assert.equal(calls.length,1);
    assert.deepEqual(calls,[{model:"mercury-3",validAuth:true,validBody:true}]);
  } finally {await dispose()}
  for(const shape of ["same","declined"]) {
    const check=await fixture({shape,owner:true,overrides:{ASK_OWNER_GRANT:JSON.stringify(opts)}});
    try {
      const res=await check.probe(token);
      if(shape==="same"){
        assert.equal(res.status,503);
        assert.deepEqual(await res.json(),{error:"same_primary"});
        assert.equal(check.calls.length,0);
      }else{
        const json=await res.json();
        assert.deepEqual(json.attempts.map(a=>a.status),[402]);
        assert.equal((await check.probe(token)).status,429);
        assert.deepEqual(check.calls,[{model:"mercury-3",validAuth:true,validBody:true}]);
      }
    }finally{await check.dispose()}
  }
  const expired=await fixture({owner:true,overrides:{ASK_OWNER_GRANT:JSON.stringify({...opts,until:new Date(Date.now()-1000).toISOString()})}});
  try {
    assert.equal((await expired.probe(token)).status,503);
    assert.equal(expired.calls.length,0);
  } finally {await expired.dispose()}
});

test("SDK accepts short nonempty passphrases; empty, oversized or invalid credentials fail closed",async()=>{
  const short=await fixture({password:"short"});
  try {
    const result=await short.request("Who is Malay?");
    assert.equal(result.status,200);
    assert.deepEqual((await result.json()).ids,["bio"]);
  }finally{await short.dispose()}
  const {randomBytes,createHash}=await import("node:crypto");
  const token=randomBytes(32).toString("hex");
  const grant=JSON.stringify({authorization:"fixed-once",digest:createHash("sha256").update(token).digest("hex"),
    from:new Date(Date.now()-5000).toISOString(),until:new Date(Date.now()+295000).toISOString()});
  for(const [opts,issue] of [[{password:""},"configuration"],[{password:"a".repeat(1025)},"configuration"],
    [{shape:"missing"},"no_authorized_route"],
    [{shape:"invalid"},"no_authorized_route"],[{overrides:{ASK_PASSWORD:"incorrect"}},"vault_unlock"]]){
    const harness=await fixture({owner:true,...opts,overrides:{...opts.overrides,ASK_OWNER_GRANT:grant}});
    try {
      const result=await harness.probe(token);
      assert.equal(result.status,503);
      assert.deepEqual(await result.json(),{error:issue});
      assert.equal(harness.calls.length,0);
    }finally{await harness.dispose()}
  }
});

test("bounded pilot permits only cited follow-up context and never asserts a provider cap", async()=>{
  const pilot={ASK_PROVIDER_SPEND_CAP_CONFIRMED:"no",ASK_LIMITED_PILOT:"cited-v2,25/day,250/month"};
  const {request,calls,dispose}=await fixture({overrides:pilot});
  try{
    assert.deepEqual(await (await request()).json(),{ready:true,providers:["Groq"]});
    for(const c of [["bio","now","projects"],["secret"],"arbitrary history",null]){
      assert.equal((await request("What about that?",c)).status,400);
    }
    assert.equal(calls.length,0);
    assert.deepEqual((await (await request("What about that?",["keyking"])).json()).ids,["keyking"]);
    assert.equal(calls.length,1);
    assert.ok(calls[0].validAuth && calls[0].validBody);
    const payment=await (await request("Payment needed")).json();
    assert.equal(payment.outcome,"failed");
    assert.equal(payment.attempts.length,1);
    assert.equal(payment.attempts[0].status,402);
    assert.equal(calls.length,2);
    assert.doesNotMatch(JSON.stringify(payment),/private upstream|mock-only/);
    const lengthy=await (await request("文".repeat(220),["projects","failover"])).json();
    assert.equal(lengthy.outcome,"answer");
    assert.ok(calls.every(c=>c.validBody));
  }finally{await dispose()}
  const long=await fixture({overrides:{...pilot,ASK_APPROVED_UNTIL:new Date(Date.now()+3*86400000).toISOString().split(".")[0]+"Z"}});
  try{
    assert.equal((await long.request()).status,503);
    assert.equal(long.calls.length,0);
  }finally{await long.dispose()}
});

test("distinct-provider fallback is bounded and no key rotation follows a billing failure",async()=>{
  const {request,calls,dispose}=await fixture({shape:"both"});
  try{
    assert.deepEqual(await (await request()).json(),{ready:true,providers:["Groq","Gemini"]});
    const fallback=await (await request("What happens on a rate limit?")).json();
    assert.deepEqual(fallback.attempts.map(a=>[a.provider,a.status,a.ok]),[["Groq",429,false],["Gemini",undefined,true]]);
    assert.ok(fallback.fallback);
    assert.equal(calls.length,2);
    assert.ok(calls.every(c=>c.validAuth && c.validBody));
  }finally{await dispose()}
  const duplicate=await fixture({shape:"duplicate"});
  try {
    for(const prompt of ["Payment needed","Payment needed"]){
      const result=await (await duplicate.request(prompt)).json();
      assert.deepEqual(result.attempts.map(a=>a.status),[402]);
    }
    assert.equal(duplicate.calls.length,2);
    assert.ok(duplicate.calls.every(c=>c.validAuth && c.validBody));
  }finally{await duplicate.dispose()}
  const funds=await fixture({shape:"missing",overrides:{ASK_FUNDED_INCEPTION_SLOT:"2"}});
  try{
    if (Date.now()>=Date.parse("2026-12-28T00:00:00Z")) {
      assert.equal((await funds.request()).status,503);
      return;
    }
    const fail=await (await funds.request("Payment needed")).json();
    assert.equal(fail.attempts[0]?.status,402);
    assert.deepEqual(funds.calls,[{model:"mercury-3",validAuth:true,validBody:true}]);
  }finally{await funds.dispose()}
});

const beforeSunset={skip:Date.now()>=Date.parse("2026-12-28T00:00:00Z")};
async function independent(opts={}) {
  const {randomBytes,createHash}=await import("node:crypto");
  const token=randomBytes(32).toString("hex");
  const grant=JSON.stringify({
    authorization:"independent-once",attempts:20,digest:createHash("sha256").update(token).digest("hex"),
    from:new Date(Date.now()-5000).toISOString(),until:new Date(Date.now()+295000).toISOString(),
  });
  const remainderGrant=JSON.stringify({...JSON.parse(grant),authorization:"independent-remainder-once",attempts:18});
  const engine=await fixture({poolSize:20,owner:true,...opts,remainderGrant,overrides:{
    ASK_OWNER_GRANT:grant,ASK_INCEPTION_POOL:"independent-v1",ASK_POOL_ATTEMPTS:"20",...opts.overrides,
  }});
  return {...engine,run:()=>engine.probe(token),resume:()=>engine.probe(token,undefined,true)};
}
test("a single SDK call can advance through independent billing failures; provider-wide failures stop",beforeSunset,async()=>{
  for (const [size,failCount] of [[19,1],[20,19],[20,20]]) {
    const h=await independent({poolSize:size,failCount,repeat:true});
    try {
      assert.equal((await h.request()).status,503);
      assert.equal((await h.request("Who is Malay?")).status,503);
      assert.equal(h.calls.length,0);
      const r=await h.run();
      assert.equal(r.status,200);
      const answer=await r.json();
      assert.equal(answer.outcome,failCount===size?"failed":"answer");
      const count=Math.min(failCount+1,size);
      assert.equal(answer.attempts.length,count);
      assert.deepEqual(h.calls.map(c=>c.position),Array.from({length:count},(_,i)=>i));
      assert.ok(h.calls.every(c=>c.validAuth && c.validBody));
      assert.ok(answer.attempts.slice(0,failCount).every(a=>a.status===402 && a.reason==="Billing" && !a.ok));
      if(failCount<size){
        assert.deepEqual(answer.ids,["bio"]);
        assert.equal(answer.fallback,true);
        assert.equal(answer.attempts.at(-1).ok,true);
      }
      assert.doesNotMatch(JSON.stringify(answer),/mock-only|inactive|token|position|password|slot|192\.0\.2|Who is Malay|KK_VAULT_|providerError/i);
      assert.equal((await h.run()).status,429);
      assert.equal(h.calls.length,count);
    }finally{await h.dispose()}
  }
});
test("a pilot is bound to the owner-verified ciphertext, skips rejected accounts and returns a complete source only",beforeSunset,async()=>{
  const h=await independent({combined:true,failCount:2});
  try{
    assert.equal((await h.request()).status,503);
    assert.equal((await h.request("Who is Malay?")).status,503);
    assert.equal(h.calls.length,0);
    const answer=await (await h.run()).json();
    assert.deepEqual(answer.ids,["bio"]);
    assert.deepEqual(await (await h.request()).json(),{ready:true,providers:["Inception"]});
    const follow=await (await h.request("What about that?",["keyking"])).json();
    assert.deepEqual(follow.ids,["keyking"]);
    assert.deepEqual(h.calls.map(c=>c.position),[0,1,2,2]);
    assert.equal(follow.attempts.length,1);
    assert.ok(h.calls.every(c=>c.validAuth && c.validBody));
  }finally{await h.dispose()}
});
test("global limits, unclear billing scope, authentication, incomplete generation and timeouts never rotate the Inception pool",beforeSunset,async()=>{
  for (const poolFailure of [
    {body:{error:{message:"Account is inactive",scope:"organization"}}},
    {body:{error:{message:"Payment required",code:"organization_quota_exceeded"}}},
    {body:{error:{message:"Shared quota exceeded"}}},
    {body:{error:{message:"Service disabled by provider"}}},
    {body:{error:{message:"Payment required",scope:"project"}}},
    {body:{error:{message:"Unknown failure"}}},
    {headers:{"Retry-After":"30"}},{status:429},{status:401},{status:403},{status:503},"partial","slow",
  ]){
    const h=await independent({combined:true,failCount:1,poolFailure});
    try{
      const r=await h.run();
      const answer=await r.json();
      assert.equal(answer.outcome,"failed",JSON.stringify(poolFailure));
      assert.deepEqual(answer.ids,[]);
      assert.equal(h.calls.length,1);
      assert.equal((await h.request()).status,503);
      assert.doesNotMatch(JSON.stringify(answer),/mock-only|quota_exceeded|disabled by provider|inactive/i);
    }finally{await h.dispose()}
  }
});
test("a non-approved pool never makes a call and >20 credentials fail closed",beforeSunset,async()=>{
  for(const n of [1,21]){
    const h=await independent({poolSize:n});
    try{
      assert.equal((await h.run()).status,503);
      assert.equal(h.calls.length,0);
    }finally{await h.dispose()}
  }
});

test("one visitor submit after an owner check advances within KeyKing, then quarantines an unresolved pool",beforeSunset,async()=>{
  const h=await independent({combined:true,poolSize:20,failCount:q=>q==="Who is Malay?"?0:q==="What is KeyKing?"?19:20});
  try{
    assert.deepEqual((await (await h.run()).json()).ids,["bio"]);
    assert.equal(h.calls.length,1);
    const answer=await (await h.request("What is KeyKing?")).json();
    assert.equal(answer.attempts.length,20);
    assert.equal(answer.outcome,"answer");
    assert.deepEqual(h.calls.slice(1).map(c=>c.position),Array.from({length:20},(_,i)=>i));
    assert.equal((await (await h.request("What is a project?")).json()).outcome,"failed");
    assert.equal((await h.request()).status,503);
    assert.equal((await h.request("Who is Malay?")).status,503);
    assert.equal(h.calls.length,22);
  }finally{await h.dispose()}
});

test("upstream slots also have a shared atomic cap for all 402s, independent of question slots",async()=>{
  const {build}=await import("esbuild");
  const {Miniflare,convertV4MiniflareOptions}=await import("miniflare");
  const code=(await build({stdin:{resolveDir:process.cwd(),contents:`
    export {AskBudget} from "./worker/budget.ts";
    export default {fetch(req,env){return env.BUDGET.getByName("one").fetch(req);}};
  `},bundle:true,platform:"browser",format:"esm",write:false})).outputFiles[0].text;
  const e=new Miniflare(convertV4MiniflareOptions({modules:true,script:code,cf:false,compatibilityDate:"2026-12-01",
    durableObjects:{BUDGET:{className:"AskBudget",useSQLite:true}}}));
  try{
    const hit=(path,headers={})=>e.dispatchFetch("https://counter.internal/"+path,{method:"POST",headers});
    const binding={"x-pool":"a".repeat(64)};
    assert.equal((await hit("probe",binding)).status,204);
    assert.equal((await hit("verified",binding)).status,204);
    assert.equal((await hit("",{"x-pool":"b".repeat(64)})).status,403);
    const results=await Promise.all(Array.from({length:55},async()=> (await hit("attempt",binding)).status));
    assert.equal(results.filter(s=>s===204).length,50);
    assert.equal(results.filter(s=>s===429).length,5);
    assert.equal((await hit("",binding)).status,429);
  }finally{await e.dispose()}
});

test("same-vault remainder must exclude both historical accounts and must not replay the earlier proof",beforeSunset,async()=>{
  for(const poolSize of [19,20]){
    const h=await independent({poolSize,combined:true,repeat:true,failCount:poolSize-2,
      poolFailure:{prior:true,body:{detail:"Insufficient billing balance"}},
      overrides:{ASK_INCEPTION_POOL:"independent-remainder-v2",ASK_POOL_ATTEMPTS:"18"}});
    try{
      assert.equal((await h.resume()).status,503);
      assert.equal(h.calls.length,0);
      // A previous closed-at-first-account fixture uses the same ciphertext.
      const initial=await (await h.run()).json();
      assert.equal(initial.outcome,"failed");
      assert.deepEqual(h.calls.map(c=>c.position),[0]);
      assert.equal((await h.request()).status,503);
      const answer=await (await h.resume()).json();
      assert.deepEqual(answer.ids,["bio"]);
      assert.equal(answer.attempts.length,poolSize-2);
      assert.deepEqual(h.calls.slice(1).map(c=>c.position),Array.from({length:poolSize-2},(_,i)=>i+1));
      assert.equal((await h.run()).status,429);
      assert.equal((await h.resume()).status,429);
      assert.equal((await h.request()).status,200);
      const live=await (await h.request("What about that?",["keyking"])).json();
      assert.deepEqual(live.ids,["keyking"]);
      assert.equal(live.attempts.length,1);
      assert.equal(h.calls.at(-1).position,poolSize-2);
    }finally{await h.dispose()}
  }
});

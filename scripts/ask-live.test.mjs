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

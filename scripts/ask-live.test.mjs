import { test } from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./ask-fixture.mjs";

test("the live SDK routes only to the allowed models, sanitizes failures, and reserves global slots atomically", async () => {
  const {request,calls,dispose}=await fixture();
  try {
    assert.deepEqual(await (await request()).json(),{ready:true});
    assert.equal(calls.length,0);
    const primary=await (await request("Who is Malay?")).json();
    assert.deepEqual(primary.ids,["bio"]);
    assert.equal(primary.attempts.length,1);
    const fallback=await (await request("How does KeyKing handle a rate limit?")).json();
    assert.deepEqual(fallback.ids,["failover"]);
    assert.deepEqual(fallback.attempts.map(a=>[a.provider,a.ok,a.status]),[["OpenAI",false,429],["Groq",true,undefined]]);
    assert.equal(fallback.fallback,true);
    const invalid=await (await request("Invalid selection")).json();
    const failure=await (await request("Fail both")).json();
    assert.equal(invalid.outcome,"failed");
    assert.equal(failure.outcome,"failed");
    assert.equal(failure.attempts.length,2);
    assert.doesNotMatch(JSON.stringify([primary,fallback,invalid,failure]),/mock-only|<script>|KK_VAULT_|private upstream|unpublished reasoning|192\.0\.2|Who is Malay/);
    assert.equal(calls.length,6);
    // Four slots spent already, including both failures. Concurrent attempts cannot
    // pass the global day cap even with the local edge limits deliberately raised.
    const batch=await Promise.all(Array.from({length:27},async()=>{const r=await request("Who is Malay?");await r.text();return r.status;}));
    assert.equal(batch.filter(s=>s===200).length,21);
    assert.equal(batch.filter(s=>s===429).length,6);
    assert.equal(calls.length,27);
    assert.ok(calls.every(c=>c.validAuth && c.validBody));
    assert.equal((await request()).status,429);
  } finally { await dispose(); }
});

test("live readiness declines unapproved configurations without provider traffic",async()=>{
  for (const options of [{extra:true},{overrides:{ASK_PASSWORD:"invalid-long-password-should-not-unlock"}},{overrides:{ASK_ENABLED:"no"}},
    {overrides:{ASK_APPROVED_UNTIL:"2000-01-01T00:00:00Z"}},{overrides:{ASK_OPENAI_MODEL:"unapproved"}},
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
  assert.ok(["worker/stage.ts","worker/owner.ts","worker/configuration.ts"].includes(config.main));
  assert.deepEqual(config.assets.run_worker_first,["/api/ask-malay"]);
  assert.equal(config.assets.binding,"ASSETS");
  assert.deepEqual(config.durable_objects.bindings,[{name:"ASK_GLOBAL_BUDGET",class_name:"AskBudget"}]);
  assert.deepEqual(config.migrations,[{tag:"ask-budget-v1",new_sqlite_classes:["AskBudget"]}]);
  const bundle=await build({entryPoints:["worker/stage.ts"],bundle:true,platform:"browser",format:"esm",write:false});
  const code=bundle.outputFiles[0].text;
  assert.doesNotMatch(code,/ASK_VAULT|ASK_PASSWORD|openai\.com|groq\.com|keyking-sdk|console\./i);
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

test("owner probe is time-boxed, fixed input and atomically one-shot even under concurrent retries",async()=>{
  const {randomBytes,createHash}=await import("node:crypto");
  const token=randomBytes(32).toString("hex");
  const opts={
    authorization:"fixed-once",digest:createHash("sha256").update(token).digest("hex"),
    from:new Date(Date.now()-5000).toISOString(),until:new Date(Date.now()+295000).toISOString(),
  };
  const {request,probe,calls,dispose}=await fixture({owner:true,overrides:{ASK_OWNER_GRANT:JSON.stringify(opts)}});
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
  } finally {await dispose()}
  const expired=await fixture({owner:true,overrides:{ASK_OWNER_GRANT:JSON.stringify({...opts,until:new Date(Date.now()-1000).toISOString()})}});
  try {
    assert.equal((await expired.probe(token)).status,503);
    assert.equal(expired.calls.length,0);
  } finally {await expired.dispose()}
});

test("guarded setup checks expose only a single generic enum and cannot contact providers",async()=>{
  const {build}=await import("esbuild");
  const {randomBytes,createHash}=await import("node:crypto");
  const code=(await build({entryPoints:["worker/configuration.ts"],bundle:true,format:"esm",write:false})).outputFiles[0].text;
  assert.doesNotMatch(code,/decrypt|api\.openai|groq\.com|keyking-sdk|console\./i);
  const {default:handler}=await import("data:text/javascript;base64,"+Buffer.from(code).toString("base64"));
  const token=randomBytes(32).toString("hex");
  const grant=JSON.stringify({authorization:"structure-only",digest:createHash("sha256").update(token).digest("hex"),
    from:new Date(Date.now()-5000).toISOString(),until:new Date(Date.now()+85000).toISOString()});
  const env={ASK_SETUP_GRANT:grant,ASK_VAULT:"KK_VAULT_"+"Z".repeat(180),ASK_PASSWORD:"!a".repeat(24),ASK_GLOBAL_BUDGET:{getByName:()=>null}};
  const run=async(overrides={},proof=token,ip="192.0.2.1")=>handler.fetch(new Request("https://malayraval.com/api/ask-malay",{
    method:"POST",headers:{"CF-Connecting-IP":ip,"X-Ask-Mode":"owner-setup-v1",Authorization:"Bearer "+proof},
  }),{...env,...overrides});
  assert.equal((await run({},"0".repeat(64))).status,503);
  assert.deepEqual(await (await run()).json(),{problem:"ok"});
  assert.deepEqual(await (await run({},token,"")).json(),{problem:"header"});
  assert.deepEqual(await (await run({ASK_PASSWORD:"test"})).json(),{problem:"password_policy"});
  assert.deepEqual(await (await run({ASK_VAULT:"invalid"})).json(),{problem:"vault_format"});
  assert.deepEqual(await (await run({ASK_VAULT:"invalid",ASK_PASSWORD:"test"})).json(),{problem:"credentials"});
  assert.deepEqual(await (await run({ASK_GLOBAL_BUDGET:null})).json(),{problem:"binding"});
});

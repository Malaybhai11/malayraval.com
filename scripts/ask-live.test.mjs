import { test } from "node:test";
import assert from "node:assert/strict";
import { fixture, expiry } from "./ask-fixture.mjs";

test("Cloudflare routes Ask Malay to the production handler and serves assets with chat disabled",async()=>{
  const {Miniflare, convertV4MiniflareOptions, Response}=await import("miniflare");
  const {build}=await import("esbuild");
  const {readFileSync}=await import("node:fs");
  const cfg=JSON.parse(readFileSync("wrangler.jsonc","utf8"));
  const {directory,binding,run_worker_first,...assetConfig}=cfg.assets;
  assert.deepEqual(cfg.durable_objects.bindings,[{name:"ASK_GLOBAL_BUDGET",class_name:"AskBudget"}]);
  assert.deepEqual(cfg.migrations,[{tag:"ask-budget-v1",new_sqlite_classes:["AskBudget"]}]);
  const code=(await build({entryPoints:[cfg.main],bundle:true,platform:"browser",format:"esm",write:false})).outputFiles[0].text;
  let calls=0;
  const engine=new Miniflare(convertV4MiniflareOptions({
    name:cfg.name,cf:false,compatibilityDate:cfg.compatibility_date,modules:true,script:code,
    assets:{routerConfig:{has_user_worker:true},directory,binding,run_worker_first,assetConfig},
    outboundService:async()=>{calls++;return new Response(null,{status:403});},
  }));
  try{
    const fetch=(path,init)=>engine.dispatchFetch("https://malayraval.com"+path,init);
    for(const path of ["/","/about/","/labs/","/sitemap.xml","/robots.txt"]) {
      const res=await fetch(path);
      assert.equal(res.status,200,path);
      assert.equal(res.headers.get("x-content-type-options"),"nosniff");
      const body=await res.text();
      if(path==="/labs/") assert.ok(body.includes('id="ask-malay"'));
    }
    assert.equal((await fetch("/ask-malay-demo.js")).status,404);
    const missing=await fetch("/not-a-page/");
    assert.equal(missing.status,404);
    for(const method of ["GET","POST"]) {
      const res=await fetch("/api/ask-malay",{method,headers:{"X-Ask-Mode":"live-v1",
        "CF-Connecting-IP":"192.0.2.10",origin:"https://malayraval.com","Content-Type":"application/json"}});
      assert.equal(res.status,503);
      assert.deepEqual(await res.json(),{error:"unavailable"});
      assert.match(res.headers.get("cache-control"),/no-store/);
    }
    assert.equal(calls,0);
  }finally{await engine.dispose()}
});

test("a disclosed direct native request returns bounded prose and local source IDs",async()=>{
  const {request,raw,calls,dispose}=await fixture();
  try {
    const {consent,providers}=await (await request()).json();
    assert.deepEqual(providers,["Gemini"]);
    for(const proof of [undefined,consent.slice(0,-2)+"zz"]) {
      assert.equal((await raw("Who is Malay?",[],proof)).status,409);
    }
    assert.equal(calls.length,0);
    const reply=await (await request("Who is Malay?")).json();
    assert.deepEqual(reply,{ids:["bio"],text:"Malay is a developer from Jamnagar.",outcome:"answer",
      attempts:[{provider:"Gemini",model:"gemini-3.8-flash",ok:true}]});
    assert.deepEqual((await (await request("What about that?",["keyking"])).json()).ids,["keyking"]);
    assert.equal((await (await request("Unknown")).json()).outcome,"unknown");
    assert.equal(calls.length,3);
    assert.ok(calls.every(c=>c.request && c.body));
  } finally {await dispose()}
});

test("no redirects or retries; discarded private, truncated and invalid provider output",async()=>{
  const {request,calls,dispose}=await fixture();
  try {
    const cases=["Redirect","HTTP 401","HTTP 402","HTTP 429","HTTP 503","Malformed","Oversized","Bad citation","Unsafe text","Partial"];
    for (const q of cases) {
      const result=await request(q);
      assert.equal(result.status,q==="HTTP 429"?429:503,q);
      assert.deepEqual(await result.json(),{error:q==="HTTP 429"?"rate_limited":"unavailable"});
    }
    assert.equal(calls.length,cases.length);
    assert.ok(calls.every(c=>c.request && c.body));
  } finally {await dispose()}
});

test("concurrent questions cannot exceed the UTC budget, including failed requests",async()=>{
  const {request,calls,dispose}=await fixture();
  try {
    assert.equal((await request("HTTP 503")).status,503);
    const batch=await Promise.all(Array.from({length:28},async()=>{const r=await request("Who is Malay?");await r.text();return r.status;}));
    assert.equal(batch.filter(s=>s===200).length,24);
    assert.equal(batch.filter(s=>s===429).length,4);
    assert.equal(calls.length,25);
    assert.equal((await request()).status,429);
  } finally {await dispose()}
});

test("legacy binding accepts Google-shaped keys only, only when no primary is present", async()=>{
  const {request,calls,dispose}=await fixture({useLegacy:true});
  try {
    assert.equal((await request("Who is Malay?")).status,200);
    assert.deepEqual(calls,[{request:true,body:true}]);
  } finally {await dispose()}
  for(const overrides of [{ASK_MERCURY_TEST_KEY:"not-google"},{ASK_MERCURY_TEST_KEY:""},{ASK_GEMINI_API_KEY:"invalid"}]) {
    const f=await fixture({useLegacy:true,overrides});
    try {assert.equal((await f.request()).status,503);assert.equal(f.calls.length,0)} finally {await f.dispose()}
  }
});

test("owner opt-in and expiry are mandatory; pilot approval cannot outlive 48 hours",async()=>{
  const pilot={ASK_PROVIDER_SPEND_CAP_CONFIRMED:"no",ASK_LIMITED_PILOT:"gemini-direct-v1,25/day,250/month"};
  for(const overrides of [{ASK_ENABLED:"no"},{ASK_ROUTE_POLICY:"cited-v2"},{ASK_APPROVED_UNTIL:expiry(-2000)},
      {ASK_APPROVED_UNTIL:expiry(32*86400000)},{ASK_CONSENT_KEY:""},{ASK_PROVIDER_SPEND_CAP_CONFIRMED:"no"},
      {...pilot,ASK_APPROVED_UNTIL:expiry(49*3600000)}]) {
    const f=await fixture({overrides});
    try {assert.equal((await f.request()).status,503);assert.equal(f.calls.length,0)} finally {await f.dispose()}
  }
  const f=await fixture({overrides:pilot,edgeLimit:1});
  try {
    assert.equal((await f.request("Who is Malay?")).status,200);
    assert.equal((await f.request("Who is Malay?")).status,429);
    assert.equal(f.calls.length,1);
  } finally {await f.dispose()}
});

test("a valid Gemini response beyond the retired four-second cutoff still works",async()=>{
  const f=await fixture();
  try {
    assert.equal((await f.request("Slow answer")).status,200);
    assert.equal(f.calls.length,1);
  } finally {await f.dispose()}
});

test("Mercury uses its own pilot, credentials and validated sources", async () => {
  const pilot = {
    ASK_ROUTE_POLICY:"mercury-direct-v1", ASK_PROVIDER_SPEND_CAP_CONFIRMED:"no",
    ASK_LIMITED_PILOT:"mercury-direct-v1,25/day,250/month",
  };
  const missing = await fixture({overrides:pilot});
  try {
    assert.equal((await missing.request()).status,503);
    assert.equal(missing.calls.length,0);
  } finally { await missing.dispose(); }
  const f = await fixture({overrides:{...pilot,ASK_MERCURY_API_KEY:"sk_"+"a".repeat(64)}});
  try {
    assert.deepEqual((await (await f.request()).json()).providers,["Mercury"]);
    const answer = await (await f.request("Who is Malay?")).json();
    assert.deepEqual(answer.ids,["bio"]);
    assert.deepEqual(answer.attempts,[{provider:"Mercury",model:"mercury-3",ok:true}]);
    assert.equal((await f.request("Bad citation")).status,503);
    assert.equal((await f.request("HTTP 401")).status,503);
    const joke = await (await f.request("roast me")).json();
    assert.equal(joke.outcome, "banter");
    assert.equal(joke.text, "Fixture punchline");
    assert.deepEqual(joke.ids, []);
    assert.equal((await f.request("roast unsafe")).status,503);
    const design = await (await f.request("Is Malay a good designer?")).json();
    assert.deepEqual(design.ids, ["theme"]);
    assert.match(design.text, /Mountain Onsen/);
    assert.equal(f.calls.length,6);
    assert.ok(f.calls.every(call=>call.request && call.body));
  } finally { await f.dispose(); }
});

for (const mode of ["dated", "no-expiry"]) test(`the expanded Mercury route stops at 100 reservations (${mode})`, async () => {
  const f = await fixture({edgeLimit:150, overrides:{
    ASK_ROUTE_POLICY:"mercury-direct-v1", ASK_PROVIDER_SPEND_CAP_CONFIRMED:"no",
    ASK_LIMITED_PILOT:"mercury-direct-v1,100/day,250/month",
    ASK_APPROVED_UNTIL:mode === "dated" ? expiry() : mode, ASK_MERCURY_API_KEY:"sk_"+"b".repeat(64),
  }});
  try {
    await f.request();
    const statuses = await Promise.all(Array.from({length:102}, async () => {
      const response = await f.request("Who is Malay?");
      await response.text();
      return response.status;
    }));
    assert.equal(statuses.filter(status => status === 200).length,100);
    assert.equal(statuses.filter(status => status === 429).length,2);
    assert.equal(f.calls.length,100);
  } finally { await f.dispose(); }
});

test("no expiry requires exact expanded Mercury configuration and normal gates", async () => {
  const recurring = {
    ASK_APPROVED_UNTIL:"no-expiry", ASK_ROUTE_POLICY:"mercury-direct-v1",
    ASK_PROVIDER_SPEND_CAP_CONFIRMED:"no", ASK_LIMITED_PILOT:"mercury-direct-v1,100/day,250/month",
    ASK_MERCURY_API_KEY:"sk_"+"b".repeat(64),
  };
  for (const invalid of [
    {ASK_ENABLED:"no"}, {ASK_ROUTE_POLICY:"gemini-direct-v1"},
    {ASK_LIMITED_PILOT:"mercury-direct-v1,101/day,250/month"},
    {ASK_MERCURY_API_KEY:""}, {ASK_CONSENT_KEY:"invalid"},
    {ASK_APPROVED_UNTIL:""}, {ASK_PROVIDER_SPEND_CAP_CONFIRMED:"yes"},
  ]) {
    const f = await fixture({overrides:{...recurring,...invalid}});
    try {
      assert.equal((await f.request()).status,503);
      assert.equal(f.calls.length,0);
    } finally { await f.dispose(); }
  }
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

const bundle = readFileSync("public/ask-malay-demo.js","utf8");
async function preview(question) {
  const self = {postMessage: value => {self.reply = JSON.parse(JSON.stringify(value));}};
  // No native fetch in the sandbox. Only the bundled mock adapter can respond.
  runInNewContext(bundle, {self, crypto, atob, btoa, TextDecoder, TextEncoder, AbortController, AbortSignal, Response, Headers, Request, URL, setTimeout, clearTimeout});
  await self.onmessage({data:question});
  return self.reply;
}
test("the built SDK preview receives a real two-attempt receipt from mock responses, offline", async () => {
  const result=await preview("How does KeyKing handle a rate limit?");
  assert.deepEqual(result.ids,["failover"]);
  assert.equal(result.fallback,true);
  assert.deepEqual(result.attempts.map(a=>[a.provider,a.ok,a.status]),[["OpenAI",false,429],["Groq",true,undefined]]);
  assert.ok(result.ms >= 0);
  assert.doesNotMatch(JSON.stringify(result), /not-a-key|error"|KK_VAULT_|authorization/i);
});
test("local research points to published facts and declines private or unknown answers", async()=>{
  for(const [q,ids] of [["Who is Malay?",["bio"]],["Why build Ledgion?",["hrms","campus"]],["What is Marshell?",["marshell"]],["What is his private home address?",[]],["Favourite ice cream?",[]]]) {
    assert.deepEqual((await preview(q)).ids,ids);
  }
  for(const q of ["x".repeat(221),"sk-testcredential","person@example.com"]) assert.equal((await preview(q)).attempts.length,0);
});

test("optional inference path fails closed without opt-in or rate gates and rejects oversized or cross-origin bodies",async()=>{
  const dir=mkdtempSync(join(tmpdir(),"ask-malay-"));
  try {
    const file=join(dir,"worker.mjs");
    const entry=await build({entryPoints:["worker/ask.ts"],bundle:true,format:"esm",platform:"browser",target:"es2022",write:false});
    writeFileSync(file,entry.outputFiles[0].contents);
    const {default:handler}=await import(pathToFileURL(file));
    const root="https://malayraval.com";
    const req=(body,origin=root)=>new Request(root+"/api/ask-malay",{method:"POST",headers:{origin,"x-ask-mode":"live-v1","content-type":"application/json","cf-connecting-ip":"192.0.2.1"},body:JSON.stringify(body)});
    const question={question:"Who is Malay?"};
    assert.equal((await handler.fetch(req(question),{})).status,503);
    const pass={limit:async()=>({success:true})};
    const env={ASK_ENABLED:"yes",ASK_PROVIDER_SPEND_CAP_CONFIRMED:"yes",ASK_OPENAI_MODEL:"gpt-6-luna",ASK_GROQ_MODEL:"openai/gpt-oss-20b",ASK_VAULT:"invalid",ASK_PASSWORD:"sentinel-test-fixture-credential",ASK_APPROVED_UNTIL:new Date(Date.now()+3600000).toISOString().split(".")[0]+"Z",ASK_GLOBAL_BUDGET:{},ASK_PER_VISITOR:pass,ASK_PER_LOCATION:pass};
    assert.equal((await handler.fetch(req(question,"https://example.org"),env)).status,403);
    assert.equal((await handler.fetch(req({...question,model:"override"}),env)).status,400);
    assert.equal((await handler.fetch(req({question:"z".repeat(2000)}),env)).status,400);
    assert.equal((await handler.fetch(req(question),{...env,ASK_PER_LOCATION:undefined})).status,503);
    assert.equal((await handler.fetch(req(question),{...env,ASK_PER_VISITOR:{limit:async()=>({success:false})}})).status,429);
    const invalid=await handler.fetch(req(question),env);
    assert.equal(invalid.status,503);
    const failure=await invalid.json();
    assert.doesNotMatch(JSON.stringify(failure),/sentinel|invalid|192\.0\.2|Who is Malay/);
  } finally {rmSync(dir,{force:true,recursive:true})}
});

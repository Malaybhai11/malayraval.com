// Build a Worker-only KeyKing 3.1.1 adapter. No mutation of node_modules,
// global fetch or endpoints. Fail the build on SDK drift, not at runtime.
import {build} from "esbuild";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {resolve} from "node:path";
await build({
  stdin:{contents:'export {KeyKing,decryptVault} from "keyking-sdk"',resolveDir:process.cwd()},
  outfile:"worker/cited-sdk.js",bundle:true,platform:"browser",format:"esm",target:"es2022",
  plugins:[{name:"bounded-routes",setup(builder){
    builder.onLoad({filter:/[\\/]keyking-sdk[\\/]dist[\\/]router\.js$/},async ({path})=>{
      let source=await readFile(path,"utf8");
      if(createHash("sha256").update(source).digest("hex")!=="cb8d407fbfb94dc0111baad87d81351fdeace8acccfcc39420f3c4092e074fe1")
        throw new Error("Re-review the pinned KeyKing SDK before changing its router");
      const patch=(before,after)=>{
        if(source.split(before).length!==2) throw new Error("Unrecognized KeyKing router");
        source=source.replace(before,()=>after);
      };
      // The SDK still selects, deduplicates and advances routes and returns
      // its real ordered attempts. No per-key loop in the application.
      patch("quotaMap.sortKeys(candidateKeys).slice(0, keysPerTier)", "quotaMap.sortKeys(candidateKeys).slice(options.skip??0).slice(0, keysPerTier)");
      patch("for (const key of keysToTry) {", [
        "for (const key of keysToTry) {",
        "if (options.signal?.aborted || Date.now()>=deadline || !await options.admit?.(attempts.length)) throw new types_js_1.RequestAbortedError();"
      ].join("\n"));
      patch('kind: (0, failure_js_1.classifyHttpFailure)(response.status, errText ?? ""),', [
        'kind: (0, failure_js_1.classifyHttpFailure)(response.status, errText ?? ""),',
        'retryable: provider==="Inception" ? response.status===402 && !response.headers.has("retry-after") && require('+
           JSON.stringify(resolve("worker/billing.ts"))+').accountBillingOnly(errText) : undefined,'
      ].join("\n"));
      patch("if (!providerError.retryable) {",
        'if (!providerError.retryable || (tier.provider==="Inception" && providerError.statusCode!==402)) {');
      return {contents:source,loader:"js"};
    });
  }}],
});

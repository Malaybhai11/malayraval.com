// Temporary controlled-release entry point. It cannot enter the public path.
import { type Env, default as ask } from "./ask";
import stage from "./stage";
export { AskBudget } from "./budget";

export default {
  async fetch(req: Request, env: Env & { ASK_OWNER_GRANT?: string }) {
    if (req.method !== "POST" || new URL(req.url).pathname !== "/api/ask-malay" ||
        req.headers.get("x-ask-mode") !== "owner-probe-v1" || !env.ASK_OWNER_GRANT) {
      return stage.fetch(req,env);
    }
    try {
      const grant = JSON.parse(env.ASK_OWNER_GRANT);
      const independent=grant?.authorization==="independent-once" && grant?.attempts===20;
      const remainder=grant?.authorization==="independent-remainder-once" && grant?.attempts===18;
      if (!remainder && !independent && grant?.authorization !== "fixed-once") return stage.fetch(req,env);
      return await ask.fetch(req, {
        ASSETS:env.ASSETS, ASK_GLOBAL_BUDGET:env.ASK_GLOBAL_BUDGET,
        ASK_VAULT:env.ASK_VAULT, ASK_PASSWORD:env.ASK_PASSWORD,
        ASK_ROUTE_POLICY:"cited-v2", ...(remainder ? {ASK_INCEPTION_POOL:"independent-remainder-v2",ASK_POOL_ATTEMPTS:"18"} : independent ? {ASK_INCEPTION_POOL:"independent-v1",ASK_POOL_ATTEMPTS:"20"} : {ASK_MATCH_MARSHELL_PRIMARY:"fresh" as const}),
        ASK_ENABLED:"no", ASK_PROVIDER_SPEND_CAP_CONFIRMED:"no",
        ASK_PROBE_APPROVED:"fixed-once", ASK_PROBE_SHA256:grant.digest,
        ASK_PROBE_FROM:grant.from, ASK_PROBE_UNTIL:grant.until,
      });
    } catch { return stage.fetch(req,env); }
  },
};

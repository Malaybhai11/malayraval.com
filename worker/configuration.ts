// Temporary structural preflight. No SDK, decryption, storage or provider I/O.
import stage from "./stage";
export { AskBudget } from "./budget";
type Setup = Parameters<typeof stage.fetch>[1] & {
  ASK_SETUP_GRANT?: string; ASK_VAULT?: string; ASK_PASSWORD?: string;
  ASK_GLOBAL_BUDGET?: {getByName?:unknown};
};

export default {
  async fetch(req: Request, env: Setup) {
    const deny = () => stage.fetch(req, env);
    if (req.method !== "POST" || req.url !== "https://malayraval.com/api/ask-malay" ||
      req.headers.get("x-ask-mode") !== "owner-setup-v1" || !env.ASK_SETUP_GRANT) return deny();
    try {
      const grant = JSON.parse(env.ASK_SETUP_GRANT);
      const token = req.headers.get("authorization")?.match(/^Bearer ([0-9a-f]{64})$/)?.[1];
      const from = Date.parse(grant.from), until = Date.parse(grant.until), now = Date.now();
      if (grant.authorization !== "structure-only" || !token ||
        !(from <= now && now < until && until-from <= 180000)) return deny();
      const result = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
      if (Array.from(new Uint8Array(result), b=>b.toString(16).padStart(2,"0")).join("") !== grant.digest) return deny();
      const badVault = !env.ASK_VAULT || env.ASK_VAULT.length > 4096 ||
        !/^KK_VAULT_[A-Za-z0-9+/]{80,}={0,2}$/.test(env.ASK_VAULT);
      const badPassword = !env.ASK_PASSWORD || env.ASK_PASSWORD.length < 20;
      const problem = badVault && badPassword ? "credentials" : badVault ? "vault_format" :
        badPassword ? "password_policy" : !req.headers.get("CF-Connecting-IP") ? "header" :
        typeof env.ASK_GLOBAL_BUDGET?.getByName !== "function" ? "binding" : "ok";
      return Response.json({problem},{headers:{"Cache-Control":"private, no-store"}});
    } catch {return deny()}
  },
};

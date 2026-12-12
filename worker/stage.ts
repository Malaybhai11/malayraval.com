export { AskBudget } from "./budget";
// Deliberately inert production entry point. Cloudflare needs a runtime to
// accept private secrets. This build reads none of them and has no AI client.
interface StageBindings { ASSETS: { fetch(request: Request): Promise<Response> } }

export default {
  fetch(request: Request, env: StageBindings) {
    if (new URL(request.url).pathname !== "/api/ask-malay") return env.ASSETS.fetch(request);
    return Response.json({ready:false}, {status:503, headers:{
      "Cache-Control":"private, no-store",
      "X-Content-Type-Options":"nosniff",
      "Cross-Origin-Resource-Policy":"same-origin",
    }});
  },
};

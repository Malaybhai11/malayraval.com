# Malay Raval · Selected work

A static Next.js App Router portfolio. The project index and case notes are in
`app/data.ts`. Colors and layout live in `app/site.css`. No database or runtime
secrets are needed. Project marks are SVG.

## Develop and test

Requires Node 22 or later.

```sh
npm ci
npm run dev
# Release checks
npm run build
npm run typecheck
npm test
npm run deploy:check
```

## Production

Cloudflare Workers Builds is the only production deployer for this portfolio.
The Worker is `malayraval-portfolio` and the GitHub repository is
`Malaybhai11/malayraval.com`. The production branch is `main`; preview
builds are disabled. Cloudflare's build command is `npm run build && npm test`
and its deploy command is `npm run deploy:production`.

The deploy command adds `/release.txt` containing the exact commit before
uploading `out/` to the Worker. `wrangler.jsonc` attaches only
`malayraval.com`. Do not change `www` or any mail records in this project.

GitHub Actions validates pull requests and pushes but does not deploy. It
requires no Cloudflare secret. Do not add a second automatic deployer to
`main`. After deploying, compare `https://malayraval.com/release.txt` with
the intended SHA and check the home page over HTTPS. To undo a release,
revert the bad commit on `main` and let Cloudflare build the revert.

## Ask Malay — /labs/#ask-malay

Default release: a static, credential-free preview. The dedicated browser Worker runs the
pinned keyking-sdk with a public test fixture. The primary returns a simulated 429, then
the fallback selects approved fact IDs by local keyword matching. This is **not live AI**.
Labels, attempt order, failure status and elapsed SDK time come from SDK metadata.
The display renders only reviewed answers and relative links, never generated HTML.
No network API is provided to the preview bundle: esbuild injects a narrow mock fetch
and the Worker script also has a connect-src 'none' policy in production. The browser
downloads the script from this site. The public demo never transmits the question.
No saved history, keys or account. TypeScript and the preview are built with Node 22.
Use npm run build before npm test. The prebuild and predev scripts regenerate the
ignored public/ask-malay-demo.js deterministically; do not put secrets in fixtures.

### Optional live model selection (off, not part of the static deploy)

The isolated worker/ask.ts and wrangler.ask.jsonc are a reference for a separately
reviewed activation; npm run ask:check bundles them locally without deploying.
The SDK decrypts its own scoped vault with Web Crypto: no desktop proxy or tunnel.
A live model selects up to two fact IDs; no tool calls, URLs or generated prose are
executed or rendered. Provider calls always transmit the question plus approved
public facts. Do not enable before reviewing provider data retention, applicable user
notice and actual spending limits. No app-level prompt logging; infrastructure and
provider retention are separate. Never use personal credentials or an unrestricted vault.

To activate after separate approval, provision only the two intended service keys
with enforceable hard, prepaid provider budgets. If hard caps are unavailable, stay
in preview mode. Review and allocate unique rate limit namespaces (3 per visitor
and 15 per location each minute; Cloudflare edge limits are approximate and are
not a global spending limit). The optional configuration requires server-only
ASK_VAULT and ASK_PASSWORD secrets, explicit approved ASK_OPENAI_MODEL and
ASK_GROQ_MODEL identifiers, and ASK_ENABLED plus ASK_PROVIDER_SPEND_CAP_CONFIRMED
set to yes. Validate Worker CPU budget and vault decryption on isolated staging before
any production activation. Opt in at build time with NEXT_PUBLIC_ASK_LIVE=1 only
for that reviewed paired deployment. Never put secrets in client environment variables.
Up to 220 characters, 1024 body bytes, 48 generated tokens, 2 attempts, 4 seconds per
attempt, 8.5 seconds overall plus a 9-second abort, 11.5 seconds on the client.
An error never substitutes the demo for a real response. Restore the default
static build (no NEXT_PUBLIC_ASK_LIVE) and default Wrangler config to disable.

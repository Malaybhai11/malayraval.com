# Malay Raval · Selected work

A static Next.js App Router portfolio. The project index and case notes are in
`app/data.ts`. Colors and layout live in `app/site.css`. The static pages need
no database or runtime secrets. Project marks are WebP.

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
npm run ask:test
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

## Ask Malay — homepage and /labs/#ask-malay

The production Worker serves static files and handles `/api/ask-malay`. Chat
returns 503 until the owner configures the runtime bindings below. Configure
approval variables under the Worker's Variables and Secrets settings.
`keep_vars` preserves those variables across code deploys, and the Worker
checks the approval deadline on each request.
The separate KeyKing signal tracer is an offline simulation with mock providers.
The desk handles greetings and terminal commands locally. Mercury writes answers grounded in portfolio pages and a reviewed snapshot of public repositories and merged contributions in `app/labs/ask/github.ts`. Refresh that file when projects change. Complaints take priority over playful banter. If chat fails, the desk shows the error and keeps the draft for retry.

Only with explicit owner approval and all gates satisfied can worker/ask.ts
make one server-side request to Mercury 3 or Gemini 3.8 Flash.
It never retries or rotates providers. The server returns plain text with
allowlisted source IDs and discards reasoning, invalid output and raw errors.
The authenticated disclosure expires within ten minutes or on a credential,
model, policy, signing-key or expiry change. Send shares the current question,
public facts and up to two prior source IDs with the selected provider. It may retain
these; never send sensitive data. No previous prompt text or app chat logs.

- For mercury-direct-v1, store ASK_MERCURY_API_KEY as an encrypted Worker
  secret. Inception ends API service after December 28, 2026.
- For gemini-direct-v1, store ASK_GEMINI_API_KEY as an encrypted Worker secret. Only if absent,
  the transitional ASK_MERCURY_TEST_KEY binding accepts a Google-format
  credential. A malformed primary fails closed; no provider fallback.
- Use a separate encrypted ASK_CONSENT_KEY (32 random bytes as lowercase hex).
  Never put either secret in Git, browser code, build logs or a public variable.
- After validating provider policies and spend controls, activation requires
  ASK_ROUTE_POLICY set to the selected policy, ASK_ENABLED=yes, ASK_APPROVED_UNTIL
  (UTC YYYY-MM-DDTHH:MM:SSZ up to 31 days ahead), and
  ASK_PROVIDER_SPEND_CAP_CONFIRMED=yes. Without a provider cap, only a
  separately authorized pilot (at most 48 hours, ASK_LIMITED_PILOT set to
  the policy followed by `,25/day,250/month` and cap confirmation no) is eligible.
  An app quota is not a financial cap. No approval is implied by this code.
- With explicit owner approval for recurring public Mercury use, set
  `ASK_APPROVED_UNTIL=no-expiry` instead of a UTC timestamp. This only
  works with `mercury-direct-v1,100/day,250/month` and the existing
  Mercury configuration. It is not a provider spending cap. Consent
  still expires after 10 minutes. Set `ASK_ENABLED=no` to pause chat.
- Keep both edge gates (3/visitor and 15/location per minute per operation),
  existing singleton/migration, and 250 questions/month UTC budget. The daily limit is 25 unless the owner
  authorizes the Mercury pilot with `mercury-direct-v1,100/day,250/month`.
  The same transaction reserves one question and one upstream call, failures
  included. Readiness checks never invoke either provider. No prompts, IPs or
  credentials are passed to the global counter. Do not reset reservations.
- `npm run ask:test` exercises the production entry point with intercepted
  egress, synthetic inputs and SQLite. After approved activation, verify
  readiness and submit a sample question from the site to check provider access.

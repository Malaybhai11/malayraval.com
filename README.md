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
npm run ask:test
npm run ask:check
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

The public Ask panel is live-only. It checks the same-origin Worker before
showing a form. While disabled or limited, it displays links instead of a
local answer. Selecting a sample only fills the field. Pressing Send passes
one question, reviewed facts and up to two previous source IDs to the named providers via KeyKing. This is semantic source selection: the model returns
only IDs, and the browser displays reviewed excerpts with source links.
A four-turn transcript stays in page memory and Clear chat removes it.
No previous question text goes to the API. The provider may retain requests.

The independent 429 simulator is explicitly a mock exercise, not a fallback.
The reproducible no-key SDK test fixture runs offline during npm test only;
the chat application never imports it.

### Secure owner setup (off until separately reviewed and approved)

Normal production `wrangler.jsonc` deploys assets plus the inert
`worker/stage.ts`. Its API **always returns 503**. The shared SQLite class
is kept across versions. During a separately approved smoke window only,
`worker/owner.ts` can run one fixed proof-gated request. This permits storing encrypted
Worker secrets without making any model requests. The inert stage never reads secrets.
The optional `wrangler.ask.jsonc` is NOT used by the production deploy command.
Keep it that way unless separately approved. Do not run an ad-hoc deploy.

1. Rotate any previously exposed credentials. Use dedicated, project-scoped
   provider credentials; restrict allowed models, hard provider budgets and rate
   limits. A spending alert is not a hard cap. If you cannot enforce the approved
   limits, leave live operation off. Check provider data retention and your
   Cloudflare plan, CPU limits and spending controls. A vault format check
   cannot verify financial limits or whether provider credentials work.
2. Use the existing owner-approved encrypted KeyKing vault. The `cited-v2`
   routing policy uses one Groq (GPT-OSS 20B) and/or one
   Gemini (3.1 Flash-Lite) credential. The first eligible key in vault order is used per named
   provider. These independent-provider routes never rotate keys.
   With no eligible alternatives, Inception is disabled unless the owner
   explicitly approves a funded, 1-based Inception-only slot. This route
   expires on December 28, 2026 UTC. Never select a series of slots to
   work around billing errors. Use a unique random
   password and store it in a password manager. Use the exact nonempty vault
   passphrase (up to 1,024 characters). No trimming, padding or minimum length
   beyond the nonempty check. The deployed SDK still has to decrypt the vault.
3. Owner only: Cloudflare → Workers & Pages → malayraval-portfolio → Settings →
   Variables and Secrets → Add → Secret. Enter `ASK_VAULT` and `ASK_PASSWORD`
   separately as runtime secrets. Save/Deploy on the inert release. Never use
   Build variables, API examples, Git, chat, logs or a `NEXT_PUBLIC_` variable
   for these values. Check only names/types with Wrangler's secret list.
4. After building, `npm run ask:test` uses local Miniflare with all provider
   traffic replaced, including concurrent and denied requests.
   `npm run deploy:check` checks the inert stage; `npm run ask:check` dry-runs
   the optional profile. Neither provisions Cloudflare resources.
5. Before any live test, separately review the optional profile and its
   SQLite Durable Object migration, both rate-limit namespaces and the budget.
   Do not deploy a migration without approval. After a migration, retain that
   class and migration history for rollback; first close access by setting
   `ASK_ENABLED=no` and clearing activation/probe values in the **same** profile.
   Do not assume an older script without the Durable Object class can replace it.

#### Single controlled provider test (optional, not public)

Only after explicit single-request approval: temporarily select
`worker/owner.ts` as the main entry. Do not enable public mode or set a
provider-side cap flag. Keep frontend discovery off. Verify normal requests
still receive 503 before adding the one-time grant.
Create a fresh private proof (32 random bytes encoded as 64 lower-case hex
characters). Keep it in owner-controlled memory. Set only a temporary encrypted runtime secret
`ASK_OWNER_GRANT` containing a JSON object with authorization equal to
`fixed-once`, digest equal to the SHA-256 of the UTF-8 hex text, and from
and until as UTC ISO timestamps at most ten minutes apart. Use the reviewed
owner Worker with production origin only. A bodyless POST to
`/api/ask-malay`, `X-Ask-Mode: owner-probe-v1`, and `Authorization: Bearer`
with that ephemeral proof is the only accepted probe. Never put the proof
in a URL, command line, build log, source file or chat. Do not retry.

The Worker sends only the fixed public question “Who is Malay?” and reviewed
facts. A single persistent reservation across all regions is consumed before
inference, even if the provider fails. There is no client reset. Public mode
and the probe are mutually exclusive. Delete only the new temporary grant and restore
`worker/stage.ts` with the class and migration retained after the test. Confirm the API is unavailable. A successful test
does not authorize public use.

#### Public mode (separate approval required)

The optional profile defaults to off. Confirm a successful real owner test
and explicit approval before activating. For a short app-limited pilot only,
set ASK_LIMITED_PILOT to `cited-v2,25/day,250/month`, leave the provider
spend-cap flag set to `no`, set ASK_ENABLED to `yes`, choose an explicit
UTC expiry within **48 hours**, and retain all app counters. Across an
arbitrary 48-hour window the pilot can span 3 UTC days (at most 75 requests).
This is not a provider-side currency cap. No pilot is enabled by this commit.
Rollback: return to `worker/stage.ts` with the same class binding and
migration, then verify 503 for GET and POST and public asset availability.

Only for an independently approved longer public window with hard external
caps and no probe or pilot fields: `ASK_ENABLED=yes`,
`ASK_PROVIDER_SPEND_CAP_CONFIRMED=yes`, `ASK_APPROVED_UNTIL` as UTC
YYYY-MM-DDTHH:mm:ssZ within 31 days, `ASK_ROUTE_POLICY=cited-v2`. Readiness
requires valid configuration, a decryptable scoped vault and remaining quota.
The visitor must press Send. The readiness response names eligible providers; no hidden local fallback.
The provider may retain these requests. The model selects at most two source IDs;
the UI renders reviewed text and citations only. No tools, arbitrary URLs,
model-generated prose, raw errors or reasoning are shown. No app prompt logs.

Limits: 220 characters, 1,024 body bytes, 4,096 bytes for the prepared SDK
payload, normally up to two non-streaming SDK attempts (one per provider),
96 output tokens per attempt, 4 seconds per attempt,
8.5 seconds overall SDK timeout, 9-second abort and 11.5-second client timeout.
The edge gates are approximate (3 per IP and 15 per location per minute per
request category); the shared object atomically reserves at most 25 questions
per UTC day and 250 per UTC month; a separate global budget also charges
50 upstream attempts/day and 500/month, including rejected calls. Counts are not currency limits. Check real
Worker CPU usage, provider restrictions, response shape and failure handling
before public launch. No live failure falls back to the browser simulation.

#### Independently authorized Inception accounts (optional, off by default)

Only for a vault whose **distinct Inception credentials are each approved for
this portfolio and billed separately**. A second key on the same account
is not another billing scope. Do not use trial/bonus pools or try to escape
account, provider or organization limits. Expiry is hard-coded before
2026-12-28 00:00 UTC. Other providers and arbitrary models are excluded.
No key, billing scope, API endpoint, credentials or route is accepted from a
visitor. Keep the default Wrangler stage inactive until separately approved.

For this profile only, the separately authorized one-time owner proof above
uses authorization `independent-once` plus numeric `attempts:20`. A single
fixed question can use up to 20 distinct entries in SDK order, stopping at the
first complete result or refusal. The shared object binds the grant to the
SHA-256 of the encrypted vault, not a key. Only a successful exact bio result
unlocks eligibility for that ciphertext. This does not enable the public API.
Removing the temporary grant, restoring the inert release, and reviewing the
test remain mandatory. Never reset the one-time counter. A new vault requires
new review, and never inherits this activation.

Under separate pilot approval only, set `ASK_INCEPTION_POOL=independent-v1`
and `ASK_POOL_ATTEMPTS` to a decimal integer 2–20. Leave the single-slot
selector empty. All the public timing, rate and budget gates still apply.
The SDK tries at most that many eligible accounts, sequentially in a single
non-streaming completion, with one global call reservation per attempt and a
single 8.5s deadline. The rejected prefix stays out of future requests.
Terminal billing failure closes this pool; never ask visitors to retry a
known dead route. No fallback is attempted after partial output.

The worker-only build in `scripts/build-cited-sdk.mjs` checks the pinned
KeyKing 3.1.1 router hash before adding the budget admission callback and
narrow retry policy. It edits no installed package, global fetch or endpoint.
See [Inception error codes](https://docs.inceptionlabs.ai/resources/error-codes):
402 can also mean quota exhaustion. A documented account payment rejection in the explicitly authorized independent pool can advance. Service,
organization, project and common quota denials, unknown scopes, Retry-After,
429, auth failures and timeouts stop. No error body leaves the Worker.

The separate `independent-remainder-once` grant (numeric `attempts:18`)
requires the exact prior closed-at-first-account binding. It rejects any
changed ciphertext and excludes the two historically declined credentials
(first in the original vault, first in fresh SDK order). The earlier grant
is never reset. A successful result can be used only with the separately
approved `independent-remainder-v2` policy and a 2–18 attempt limit, no
single-slot configuration. All UTC, deadline, and decommission gates apply.

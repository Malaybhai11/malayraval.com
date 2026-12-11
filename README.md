# Malay Raval · Selected work

A static Next.js App Router portfolio. The project index and case notes are in
`app/data.ts`. Colors and layout live in `app/site.css`. No database or runtime
secrets are needed. The illustrated diagram is inline SVG.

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

`wrangler.jsonc` binds the static-assets Worker named `malayraval-portfolio` to
`malayraval.com`. Do not attach `www` or alter mail records through this project.

GitHub Actions builds and checks pull requests without deployment credentials.
Pushes to `main` and manual runs on `main` deploy and verify the exact Git commit
over HTTPS. Configure the repository variable `CLOUDFLARE_ACCOUNT_ID` and the
encrypted repository secret `CLOUDFLARE_API_TOKEN`. Use a restricted Cloudflare
token with Workers Scripts edit access for the owning account, Zone read and
Workers Routes write for this zone; use DNS read to inspect records. Never put
the token in source or frontend environment variables. The workflow reports a
clear error until the secret and variable exist. Do not add a second automatic
deployment for the same branch. To re-run production, use the Portfolio workflow
on `main`. Roll back by reverting the bad commit and pushing the revert to
`main`; do not force-push to recover a deployment.

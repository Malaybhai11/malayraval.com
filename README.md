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

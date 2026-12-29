# DUM3 S#!T

DUM3 S#!T is the Life of Shivankur content-planning PWA. It is deployed as a Cloudflare Worker with Workers Static Assets.

## Build and deploy

Run from this directory:

```bash
npm run build
npx wrangler deploy
```

The Worker serves the PWA from `dist/` and sends `/api/*` requests to `worker.js`. The API implementation lives in `api.js`; the Pages Functions entrypoint re-exports the same handler to preserve the previous deployment as a rollback target.

## Cloudflare bindings

- `DB`: existing D1 database `life-of-shivankur-scheduler`.
- `AI`: Workers AI binding used by BLAZE.
- `ASSETS`: Workers Static Assets.
- `CLERK_ALLOWED_ORIGINS`: the current `workers.dev` origin.

Set the Clerk credentials as Worker secrets. Never commit them:

```bash
npx wrangler secret put CLERK_PUBLISHABLE_KEY
npx wrangler secret put CLERK_SECRET_KEY
```

The app's `/api/config` endpoint intentionally stays unavailable until both Clerk credentials are configured.

# Deploying Bs247 on Vercel

The site is a Vite + React single-page app. On Vercel it is served as static files and it talks to
the app's backend (database + functions) over HTTPS — nothing runs on a server you have to maintain.

## 1. Push the code

1. In the builder, connect the repo to GitHub (or download the project).
2. In Vercel: **Add New → Project → Import** the repo.

## 2. Build settings (Vercel reads `vercel.json`, so these are already filled)

| Setting | Value |
| --- | --- |
| Framework | Vite |
| Build command | `npm run build` |
| Output directory | `dist` |
| Install command | `npm install` |

## 3. Environment variables (Vercel → Project → Settings → Environment Variables)

| Name | Value | Why |
| --- | --- | --- |
| `VITE_BASE44_APP_ID` | your app id | lets the deployed site reach its database and functions |
| `VITE_BASE44_APP_BASE_URL` | `https://telefilter.base44.app` | API host for the same backend |
| `VITE_BASE44_FUNCTIONS_VERSION` | `prod` | keeps function calls on the stable version |

Server-side secrets (the TMDB key and the bot token) stay on the backend. Never put them in a
`VITE_` variable — those are visible in the browser.

Both values can be copied from the Admin panel → **Deployment** tab, which prints the exact block to
paste. They are public identifiers, not credentials.

## 4. Deploy

Press **Deploy**. Every route (`/files`, `/plex/...`, `/account`, `/earn`, `/admin`) is rewritten to
`index.html`, so deep links work.

## 5. After the first deploy

1. Open `https://<your-vercel-domain>/` and check: home page loads, live visitor badge appears,
   browser ID is created (Admin panel → Deployment → **Run health check**).
2. Add your custom domain in Vercel → Settings → Domains, then point the same domain in the app's
   Domains page.
3. Keep the Telegram webhook on the backend host — Telegram needs one stable public URL:
   `https://telefilter.base44.app/functions/telegramWebhook`
4. Scheduled jobs (forwarding, auto-delete) keep running on the backend. Vercel only serves the
   frontend, so nothing has to be re-scheduled there.

## What runs where

| Part | Where it runs |
| --- | --- |
| Pages, player UI, routing, browser ID storage | Vercel (static) |
| Database, auth for the admin panel, all `functions` APIs | App backend |
| Telegram webhook, forwarding pump, auto-delete schedules | App backend |
| Ad links, TMDB, Telegram CDN | Third-party |

There is no separate database URL to host: the site uses the app's own database through the SDK. If
you later move data to your own Postgres/Neon instance, the backend functions must be rewritten
against it — the frontend does not change.

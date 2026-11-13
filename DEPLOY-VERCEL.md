# Deploying Bs247 on Vercel

The site is a Vite + React single-page app. Vercel only serves the pages; the database, all
`functions` (search, unlocks, earn credits, Telegram bot, forwarding, schedules) keep running on the
app's own backend. So **both URLs — the Base44 one and the Vercel domain — use the same data, the same
admin panel and the same keys.** Nothing has to be rebuilt or re-imported on Vercel.

## 1. Push the code

1. Connect the repo to GitHub (or download the project).
2. In Vercel: **Add New → Project → Import** the repo.

## 2. Build settings

`vercel.json` in the repo already sets them:

| Setting | Value |
| --- | --- |
| Framework | Vite |
| Build command | `npm run build` |
| Output directory | `dist` |
| Install command | `npm install` |

Every route (`/admin`, `/files`, `/plex/...`, `/account`, `/earn`) is rewritten to `index.html`, so
deep links and refreshes work.

## 3. Environment variables — not required

The build carries the app's own identity as a built-in default (Admin → **Deployment** shows the exact
values and a **Test connection** button). Set these only if you move to a different backend:

| Name | Value |
| --- | --- |
| `VITE_BASE44_APP_ID` | the app id shown in Admin → Deployment |
| `VITE_BASE44_APP_BASE_URL` | `https://telefilter.base44.app` |
| `VITE_BASE44_FUNCTIONS_VERSION` | `prod` |

These are public identifiers, not credentials — they end up in the browser bundle either way. Real
secrets never go into `VITE_` variables.

## 4. Admin panel after deploy

Open `https://<your-domain>/admin` and log in with your Base44 account (the app owner account). The
admin panel is the same on both domains — same bot settings, same offers, same keys.

If `/admin` shows the login page, that is expected on a fresh browser: log in once. If it says access
denied, the logged-in account is not an admin.

## 5. Keys and secrets (no redeploy needed)

Set them inside the admin panel, not in the code:

| Key | Where |
| --- | --- |
| TMDB API key | Admin → **API Keys** |
| Bot token, admin Telegram IDs | Admin → **Setup** |
| Bridge URL / bridge key | Admin → **Bridge** |
| TeraBox API endpoints | Admin → **TeraBox APIs** |
| GTM container | Admin → **Tracking** |

`Admin → API Keys` values are stored in the app database (admin-only) and read by the backend
functions at runtime, so changing a key takes effect immediately on both domains — no Vercel rebuild.

## 6. After the first deploy

1. Open the deployed site → Admin → **Deployment** → **Test connection** (should say "Connected in …ms").
2. Press **Run health check** — it verifies bot settings, webhook, offers, file index, browser IDs and
   the TMDB key.
3. Add your custom domain in Vercel → Settings → Domains, and point the same domain in the app's
   Domains page.
4. Keep the Telegram webhook on the backend host (one stable public URL):
   `https://telefilter.base44.app/functions/telegramWebhook`
5. Scheduled jobs (forwarding, auto-delete) keep running on the backend — nothing to schedule on
   Vercel.

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| Blank page, every section empty, admin not opening | The build lost the app identity (older builds needed env vars) | Update to the current code; open Admin → Deployment → Test connection |
| "Test connection" fails | Wrong `VITE_BASE44_APP_BASE_URL` in Vercel | Remove it (built-in default is correct) or set it to `https://telefilter.base44.app` |
| Admin asks to log in | No session on the new domain | Log in once with the owner account |
| Access denied in /admin | Account is not an admin | Make that account an admin in App Users |
| Movies/poster sections empty | TMDB key missing | Admin → API Keys → paste key |
| Deep link 404s | `vercel.json` rewrites missing | Keep the repo's `vercel.json` at the project root |

# Credit-free worker (Vercel) — forwarding + auto-delete

Forwarding aur auto-delete ab Base44 backend function par nahi chalte, isliye inka
koi integration credit nahi lagta. Worker seedha:

- Telegram Bot API (own bot token) — free
- Base44 **database API** (`/api/apps/<appId>/entities/...`) — database read/write
  Base44 par free hai, function run charge nahi lagta

Website, admin panel, credits, file search — sab pehle jaisa Base44 par hi hai.
Sirf do background jobs Vercel par shift hue hain.

## Endpoints

| Endpoint | Kaam | Default schedule |
| --- | --- | --- |
| `/api/worker/forward` | ek flood-safe batch copy karta hai (default 8 files) | every 5 min |
| `/api/worker/autodelete` | due `PendingDelete` rows delete karta hai (default 50) | every 15 min |
| `/api/health` | secret + database + bot status (koi secret return nahi karta) | — |

Sab endpoints auth maangte hain:
- Vercel Cron khud `Authorization: Bearer $CRON_SECRET` bhejta hai.
- Manual / external scheduler: `?key=<WORKER_KEY>` ya header `x-worker-key`.

## Vercel par 3 environment variables

Project → Settings → Environment Variables (Production + Preview):

| Name | Value |
| --- | --- |
| `BASE44_APP_ID` | app ka id (`base44/config.jsonc` se, ya app URL ke API page se) |
| `BASE44_API_TOKEN` | personal access token (app owner/admin ka, taaki admin-only data padha ja sake) |
| `CRON_SECRET` | koi lamba random string — cron isi se authorized hota hai |

Optional tuning:

| Name | Default |
| --- | --- |
| `FORWARD_BATCH` | `8` (max 12) |
| `FORWARD_GAP_MS` | `2500` |
| `AUTODELETE_BATCH` | `50` (max 100) |
| `BASE44_ORIGIN` | `https://telefilter.base44.app` |

Token kahan se: Vercel par variable add karke **redeploy** karna zaroori hai.
`/api/health` kholne par `{ ok: true }` aana chahiye.

## Cron schedules — plan note

`vercel.json` me frequent cron (`*/5`) hai. Iske liye:

- **Vercel Pro** → kuch nahi karna, cron khud chalega.
- **Vercel Hobby** → Hobby par cron sirf **din me ek baar** allowed hai, isliye
  `*/5` deploy fail kar sakta hai. Us case me `crons` block hata do aur ya:
  - `"schedule": "0 3 * * *"` rakho (ek batch roz), ya
  - free external scheduler (cron-job.org / UptimeRobot) se har 1–5 min
    `https://<site>/api/worker/forward?key=<WORKER_KEY>` hit karo
    (autodelete ke liye `.../autodelete?key=...`). Iske liye `WORKER_KEY` env
    variable bhi add karo.

## Cutover checklist

1. Vercel par 3 env variables add karo → redeploy.
2. `/api/health` check karo → `ok: true`.
3. `?key=...` ke saath ek manual forward call karo → `copied` badhna chahiye.
4. Admin panel me Forward All ka progress dikhega (wohi `BotSettings` fields
   worker likhta hai — done/failed/last tick/skipped channels).
5. Sab theek chale, tab **Workflows → Forward Pump ko pause** karo. Warna wo
   Base44 function se bhi copy karega aur credits khaayega.

## Rollback

Workflows → Forward Pump ko wapas activate karo, admin panel se forwarding
start karo. Base44 function abhi bhi maujood hai aur waise hi kaam karta hai.

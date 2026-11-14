# Bs247 on Vercel — deploy, env, admin & credit-free worker

Ye document batata hai ki Vercel deployment par kya chahiye, admin kaise banta hai,
aur kaunse kaam Vercel par chalte hain (bina Base44 integration credit ke).

## 1. Kaam ka batwara (stage 1)

Vercel par (credit-free):
- Forwarding (Telegram copyMessage batches, cursor + flood-safe)
- Auto-delete queue (`PendingDelete`)
- Admin login / one-time locked setup
- Readiness + worker status

Base44 par (jaisa tha waisa, credits lagte hain):
- Website pages, admin panel, file search, unlock/earn, streaming, TeraBox, TMDB, analytics
- Inko bhi Vercel par shift karna stage 2 hai — endpoints ek-ek karke add honge,
  pehle wala rasta tab tak chalta rahega (rollback safe).

## 2. Environment variables

`.env.example` file repo me hai. Sab values bharo → file ka naam `.env` karo →
Vercel → Project → Settings → Environment Variables → **Import .env** →
Production + Preview dono → **Redeploy**.

| Variable | Zaroori | Kaam |
| --- | --- | --- |
| `BASE44_APP_ID` | haan | app id (public, secret nahi) |
| `BASE44_API_TOKEN` | haan | Base44 personal access token (app owner ka, admin data ke liye) |
| `BASE44_ORIGIN` | haan | `https://telefilter.base44.app` |
| `CRON_SECRET` | haan | Vercel Cron authorization |
| `WORKER_KEY` | haan | external scheduler / manual call |
| `ADMIN_SESSION_SECRET` | haan | admin session cookie sign (min 16 chars) |
| `FORWARD_BATCH`, `FORWARD_GAP_MS`, `AUTODELETE_BATCH` | nahi | tuning |
| `TMDB_API_KEY` | stage 2 | TMDB endpoints Vercel par shift hone par |

Note: Vercel project ke env variables Base44 ke Secrets se alag hote hain.
Base44 ke andar `TMDB_API_KEY` already set hai; Vercel par tab chahiye jab wo
endpoint Vercel par shift ho.

## 3. Admin — ek baar banao, phir lock

1. Deploy ke baad `https://<site>/setup` kholo.
2. Email + password (min 8 chars) → **Create admin & lock setup**.
3. Usi waqt `AdminAccount` record banta hai aur setup **permanently lock** ho jata hai.
   Doosra admin banane ka koi rasta nahi (server-side check, sirf UI par nahi).
4. Aage sign in `https://<site>/admin-console`.

Security:
- Password scrypt se hashed (salt ke saath) — plain text kahin nahi.
- Session HttpOnly + Secure + SameSite=Lax cookie, 12 ghante, HMAC signed.
- Do parallel setup requests me sirf pehla jeet-ta hai (race guard).
- Koi credential frontend code ya repo me nahi hai.

Admin page se: readiness (missing env), forwarding progress, "Run one forward batch",
"Run delete sweep", sign out.

## 4. Cron

`vercel.json` me:
- `/api/worker/forward` — every 5 min
- `/api/worker/autodelete` — every 15 min

Plan note: Hobby par cron sirf **din me ek** allowed hai, isliye frequent cron deploy
fail kar sakta hai. Us case me `crons` hata do aur koi free external scheduler
(cron-job.org) har 1–5 min ye URL hit kare:

```
https://<site>/api/worker/forward?key=<WORKER_KEY>
https://<site>/api/worker/autodelete?key=<WORKER_KEY>
```

## 5. Health

`/api/health` → `{ ok, checks }`. Sirf booleans/short messages, koi secret nahi.

## 6. Cutover & rollback

1. Env variables → redeploy → `/api/health` par `ok: true`.
2. `/setup` se admin banao → `/admin-console` par readiness check karo.
3. Ek manual forward batch chalao → `copied` badhna chahiye.
4. Sab theek → **Workflows → Forward Pump pause** karo (warna purana Base44 rasta
   bhi copy karega aur credits khaayega).

Rollback: Forward Pump wapas activate karo + app admin panel se forwarding start
karo. Base44 function abhi bhi maujood hai.

## 7. Logging

Vercel → Deployments → Functions → logs. Worker har run par status/error
`BotSettings` me bhi likhta hai (`forward_last_tick`, `forward_last_error`,
`forward_done`, `forward_failed`), jo app admin panel bhi dikhata hai.

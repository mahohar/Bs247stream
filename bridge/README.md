# Telegram Stream Bridge

Telegram files ko site par **stream** aur **download** karne ka chhota server.
Ye `mahohar/file2link` (DxStreamerBot) ke range-streaming code par bana hai, bas isme
Telegram bot ke chat ki jagah website ke liye HTTP API hai.

> Base44 par Python process nahi chalta, is liye ye file yahan sirf code ke roop me hai.
> Isko Render / Koyeb / VPS par deploy karna padta hai (free plan se chal jata hai).

## Kaise kaam karta hai

```
Browser -> Base44 /functions/tgStream -> ye bridge -> Telegram
```

App pehle se taiyar hai: **Admin -> Bridge** me sirf bridge ka URL aur key daalni hai.

| Endpoint | Kaam |
| --- | --- |
| `GET /health` | `{ "ok": true, "account": "@username" }` |
| `POST /stream` | body `{ chat_id, message_id }` -> `{ "url": "https://.../v/<token>" }` |
| `GET /v/<token>` | file bytes, HTTP Range support (video seek chalega) |

`/health` aur `/stream` dono me header `X-Bridge-Key: <BRIDGE_KEY>` chahiye.

## Env vars

| Var | Kahan se |
| --- | --- |
| `API_ID`, `API_HASH` | https://my.telegram.org -> API development tools |
| `BOT_TOKEN` | Telegram par @BotFather |
| `SESSION_STRING` | optional — user account session (private channels ke liye best) |
| `BRIDGE_KEY` | koi lamba random string, khud banao (e.g. 32+ characters) |
| `PORT` | host khud deta hai |

`SESSION_STRING` diya to wahi use hoga, warna `BOT_TOKEN`.
Bot token mode me bot ko un sab channels me **admin** banana padega jinki files stream karni hain.

## Deploy (Render, ~5 minute, free)

1. GitHub par ek naya **private** repo banao aur is folder ki 4 files upload karo
   (`main.py`, `requirements.txt`, `Dockerfile`, `README.md`).
2. Render -> **New -> Web Service** -> apna repo chuno. Render `Dockerfile` khud detect kar lega.
3. **Environment** me upar wale vars daalo (`API_ID`, `API_HASH`, `BOT_TOKEN` ya `SESSION_STRING`, `BRIDGE_KEY`).
4. Deploy hone par URL milega, jaise `https://my-bridge.onrender.com`.
5. App me **Admin -> Bridge** kholo:
   - Bridge URL = wo URL
   - Bridge Key = wahi `BRIDGE_KEY`
   - **Save** dabao, phir **Test Connection** — "Connected" aana chahiye.
6. Unlock page / `StreamWatch` par video direct Telegram se stream hona shuru ho jayegi
   (Telegram ki delivery alag se chalti rahegi).

## Note

- Free Render instance 15 min idle ke baad so jata hai; pehli request 30-50 sec le sakti hai.
  Behtar speed ke liye paid instance ya Koyeb free web service use karo.
- Bridge down ho to playback band ho jata hai, Telegram par file milna band nahi hota.
- `API_ID` / `API_HASH` / session sirf bridge host par rakho — app me kabhi na daalo.
// Endpoint reference sections — rebuild prompt ka appendix (A2Z).
// Sirf structure aur names. Koi secret ya key value yahan nahi.

export const ENDPOINT_SECTIONS = [
  {
    id: "ep-catalog",
    title: "20. Endpoint reference — catalog aur streaming APIs",
    body: `Base44 functions ka URL pattern: /functions/<name> (POST, JSON body). Base44 app se hamesha SDK se call karo: base44.functions.invoke("<name>", payload).

tmdb — TMDB metadata (key sirf server par)
  POST /functions/tmdb
  body: { action, id, type, query, page, season, genre, language, provider, region, sort }
  actions: home | search | details | season | discover | genres | providers
  out: normalized titles, seasons, episodes, genres, provider list

plexApi — multi-provider gateway (ek hi shape, kai sources)
  POST /functions/plexApi
  body: { action, kind, tab, q, id, page, filter, source, url, vid, ep, season, folder, slug, movie, se }
  actions: shelves | browse | search | suggest | detail | seasons | stream |
           anime_home | anime_catalog | anime_search | anime_detail |
           fourk_home | fourk_category | fourk_search |
           drama_browse | drama_detail | iptv |
           provider adapters (source se choose) | download_search | resolve
  out: { title, poster, year, type, seasons[], episodes[], streams[], downloads[] }
  note: har provider ka apna adapter, sab ek normalize function se guzarte hain. Ek provider fail ho to baaki chalte rahein.

cineSource — MovieLinkBD style catalog
  POST /functions/cineSource
  body: { action, ...target }   actions: home | search | title | details | streams | servers | resolve | catalog
  source order: public API (movielinkbd worker) -> scraper fallback -> saaf error
  host rule: sirf allowed domains aur unke subdomains (movielinkbd.* jaise rotating hosts)
  redirect: manually follow karo (redirect: 'error' edge par todta hai)

hubStream — quality wise stream servers
  POST /functions/hubStream   body: { id, type, season, episode }
  out: { servers[] } with quality labels + playable URLs

hubTracks — file ke andar ke audio tracks
  POST /functions/hubTracks   body: { id }
  out: { tracks[] } (Hindi / English / ... + per-track stream URL)

tvChannels — Live TV channel list
  POST /functions/tvChannels  body: { source, group, q, limit, offset, format }
  sources: iptv-org public lists + starter channels; health check alag module (tvHealth)

tvProxy — HLS proxy (CORS + https)
  GET  /functions/tvProxy?u=<encoded url>&s=<hmac signature>
  POST /functions/tvProxy  body: { action: "inspect", u, s }
  rules: sirf allowlisted stream URLs (isAllowedStreamUrl), warna 400 blocked_url
         signature galat -> 403 bad_signature; playlist ke andar relative URLs rewrite
         segment responses streamed (206/200), playlist nahi to 502 not_a_playlist

nxApi — download nodes
  POST /functions/nxApi  body: { action: "downloads" | "providers", id, type, season, episode, imdb_id, tmdbId }
  rule: node fail ho to 500 nahi — khali list + providers list (degraded). Client fallback chalata hai.

vodPlaylist — M3U export
  GET /functions/vodPlaylist?key=<key>&limit=<n>
  out: text/plain M3U (VLC / TiviMate compatible)

terabox* — TeraBox pipeline
  POST /functions/teraboxResolve  body: { url | link }   out: { ok, provider, files[], error }
  POST /functions/teraboxPreview  body: { links[] }      out: { items[] } (title + thumbnail)
  POST /functions/teraboxEnrich   body: { links[] }      (metadata bharna)
  POST /functions/teraboxImport   body: { items[] }      (admin import)
  POST /functions/teraboxTitleFix body: {}               (job state: running/fixed/thumbs/failed)
  resolver order: TeraBoxApi entity (order + enabled) -> pehla jo kaam kare`
  },
  {
    id: "ep-files",
    title: "21. Endpoint reference — files, unlock aur credits",
    body: `fileSearch — site file search (bot wala hi shared ranking module)
  POST /functions/fileSearch  body: { query, lang, page }
  out: { ok, items[], total, all_total, page, pages, langs[] }  (disabled:true jab search band ho)

tgStream — file playback (redirect / proxy)
  GET  /functions/tgStream?t=<token>              -> 307 Location: signed media URL
  GET  /functions/tgStream?t=<token>&dl=1         -> download mode
  GET  /functions/tgStream?t=<token>&info=1       -> { ok, via, size, mime, is_video, accepts_ranges }
  CORS + Range support. Bot API wali chhoti files proxy hoti hain (bot token leak na ho).
  errors: missing_token 400 | invalid_token 404 | expired 410 | upstream_<status> 502

telegramTv — Telegram channel browser
  POST /functions/telegramTv  body: { action: "list", query, chat_id, limit, cursor }
  POST /functions/telegramTv  body: { action: "play", file_index_id }
  out: { items[], next_cursor } | { url, ... }  (seek/resume support)

streamLink — indexed file ka public link
  POST /functions/streamLink  body: { action: "create", file_index_id }   (admin)
  POST /functions/streamLink  body: { action: "resolve", token }          (public)
  out: { token } | file info

shareLink — share / referral short link
  POST /functions/shareLink  body: { path }  out: { ok, long_url, short_url }

indexTools — index maintenance (admin)
  POST /functions/indexTools  body: { action: "overview" | "search_test" | "delete_ids" | "fix_keywords" | "clean_duplicates", query, ids }

bulkImport — channel history import (admin)
  POST /functions/bulkImport  body: { key, files[] }

downloadUnlock — kisi bhi download URL ka unlock token
  POST /functions/downloadUnlock  body: { url, label }
  out: { token } | { error: "not_configured" }

fileUnlock — indexed file ka unlock
  POST /functions/fileUnlock  body: { file_index_id, device_id }  out: { token }

plexUnlock — plex / castle content unlock
  POST /functions/plexUnlock  body: { action: "start" | "content", device_id, target, label, movie, se, ep }
  out: { token }

unlockVisit — stage visit + timer start (server time)
  POST /functions/unlockVisit  body: { token, stage, index }  out: { ok, stage }

unlockComplete — stage verify + aage badho
  POST /functions/unlockComplete  body: { token, stage }
  out: { ok, stage, unlocked } | 400 confirm_pending (timer ya click kam hai)

unlockCheck — token ka target (sirf unlock hone par)
  POST /functions/unlockCheck  body: { token }
  out: { ok, target_type, file_name, movie_type, movie_id, download_url, stream_path, unlocked, expired }
  rule: download_url sirf tab jab target_type = download aur unlocked = true

credits
  POST /functions/credits  body: { action: "me" | "claim", device_id, token }
  rule: credit sirf server side verify hone par badhe

identity
  POST /functions/identity  body: { action: "resolve" | "balance", device_id }
  out: { device_id, credits, total_earned }

earn — ad offers
  POST /functions/earn  body: { action: "list" | "start" | "click" | "claim", device_id, offer_id, attempt_id }

earnPostback — provider server-to-server postback
  GET/POST /functions/earnPostback  (provider ka configured postback URL)
  rule: sirf yahan se credit. Client se claim request par bharosa nahi.`
  },
  {
    id: "ep-bot",
    title: "22. Endpoint reference — bot, worker aur admin",
    body: `telegramWebhook — Telegram updates
  POST /functions/telegramWebhook?secret=<webhook_secret>
  rules: secret mismatch -> 403; update types: message, callback_query, chat_member
  kaam: force join check -> search / commands -> index -> log channel
  commands: /start /help /id /genlink /stats (admin) /broadcast (admin) /import (admin)

setupBot — bot aur webhook set karna
  POST /functions/setupBot
  body: { token, add_bot, update_bot, remove_bot, activate_bot, add_channel, remove_channel, set_display_bot }

cloneBot — multiple bots ek codebase se
  POST /functions/cloneBot
  body: { action: "list" | "create" | "update" | "delete" | "set_webhook" | "channel_access",
          token, public_id, welcome_message, ad_links, unlock_seconds, auto_delete_minutes,
          join_check_required, shared_index, copy_settings }

broadcastSend — sabko message (admin)
  POST /functions/broadcastSend  body: { text }   (rate limit ke saath batch)

autoDelete — purge queue
  POST /functions/autoDelete   (koi body nahi) — PendingDelete due rows delete

forwardFiles — flood-safe forwarding
  POST /functions/forwardFiles  body: { action: "status" | "start" | "stop" | "tick" | "rewind" | "retry_chats", key, target }
  state fields: forward_running, forward_done, forward_failed, forward_last_date, forward_last_ids,
                forward_dead_chats, forward_chat_errors, forward_flood_pauses, forward_paused_until,
                forward_lock_until, forward_caught_up

bridgeConfig — bridge health aur settings (admin)
  POST /functions/bridgeConfig
  body: { action: "get" | "save" | "test" | "filebot_save" | "filebot_test" | "filebot_clear",
          bridge_url, bridge_key, enabled, filebot_url, filebot_token }

adminConsole — admin auth (Base44 par)
  POST /functions/adminConsole  body: { action: "session" | "setup" | "login" | "logout", email, password, token }
  out: { ready, setup_locked, authenticated, admin }

adminStats — dashboard numbers (admin)
  POST /functions/adminStats  body: { days }

siteAnalytics — visitors, live count, ad counters
  POST /functions/siteAnalytics  body: { action: "track" | "live" | "ad" | "stats", browser_id, path, banner_id, kind, days }
  access: track / live / ad public (browser_id required), stats admin-only (401 / 403)
  daily cap: ek browser_id ka daily visit cap, capped:true return karta hai

siteInfo — public safe config (tokens/keys kabhi nahi)
saveSettings — BotSettings save (admin) — saare bot fields ek hi call me
supportReport — { category, message, contact, page_path, device_id, screenshot_uri } -> SupportTicket + Telegram
deployCheck — {} -> har dependency ka status (env, DB, bot, bridge, workflows)
deleteAccount — { confirm_email } + identity token (token se hi account, body se nahi)`
  },
  {
    id: "ep-edge",
    title: "23. Endpoint reference — Vercel edge routes (api/)",
    body: `Ye chhote serverless endpoints hain, Base44 app ke saath hi deploy hote hain (admin console aur cron ke liye).

POST /api/admin/setup      — pehla admin account banao (ek hi baar; setup_locked ke baad band)
POST /api/admin/login      — { email, password } -> session cookie
POST /api/admin/logout     — session clear
GET  /api/admin/session    — { ready, setup_locked, authenticated, reason? } (public read-only)
GET  /api/health           — readiness booleans: env (app_id, api_token, cron_secret, worker_key,
                             admin_session_secret), database, auth, telegram, admin session
GET  /api/worker/status    — WORKER_KEY chahiye; FileIndex count, PendingDelete count, forward state
POST /api/worker/forward   — cron; ek forwarding batch
POST /api/worker/autodelete— cron; ek delete sweep

Env (Vercel side): BASE44_APP_ID, BASE44_API_TOKEN, CRON_SECRET, WORKER_KEY, ADMIN_SESSION_SECRET

vercel.json rewrites (SPA ke saath backend bhi same domain par):
  /api/:path*       -> https://<base44-host>/api/:path*
  /functions/:path* -> https://<base44-host>/functions/:path*
  baaki sab         -> /index.html (SPA fallback)
headers: /api/* no-store; /assets/* immutable
functions: api/worker/forward.js aur api/worker/autodelete.js maxDuration 60, api/health.js 20

Note: env var manually panel me nahi dalne — jo config chahiye wo entity (DeployConfig) se padho, taaki one-click deploy rahe.`
  },
  {
    id: "ep-hosts",
    title: "24. Endpoint reference — bahar ke provider hosts",
    body: `Ye sab sirf server side se call hote hain (backend function ke andar). Browser ko direct nahi.

https://api.themoviedb.org/3          TMDB metadata (Bearer key)
https://image.tmdb.org/t/p/...        TMDB posters
https://api.telegram.org/bot<token>/  Telegram Bot API: getMe, setWebhook, getUpdates, sendMessage,
                                      copyMessage, deleteMessage, getChatMember, getFile
https://eliteplex-api.vercel.app      plexApi provider (shelves, browse, detail, stream)
https://movielinkbd.foxsapp.workers.dev  cineSource public API
https://hubstream.apistream.workers.dev  hubStream servers
https://nxsha.space                   nxApi download nodes (encrypted responses)
TeraBox resolvers (TeraBoxApi entity me admin se badalte hain):
  terabox-api-free / free2 / free3 / paid workers, tbox-abf.pages.dev
https://iptv-org.github.io            public IPTV lists (channels, groups, logos)
movielinkbd.* aur unke rotating subdomains   stream hosts (allowlist se validate)
<bridge-host>                         apni Python bridge service (neeche contract)

Rules:
- Host allowlist har jagah: koi bhi user-supplied URL seedha fetch mat karo (SSRF).
- Har provider call par timeout + fallback. Ek provider down ho to app 500 na de.
- Retry sirf idempotent GET par, max 2 baar, backoff ke saath.
- Keys sirf function ke andar process.env / AppSecret se.`
  },
  {
    id: "ep-bridge",
    title: "25. Bridge service contract (exact)",
    body: `Ye alag Python service hai (Telethon / Pyrogram), Base44 par nahi chalti.

Endpoints:
  GET  /health
       header: X-Bridge-Key
       out: { ok: true, account: "@botusername" }

  POST /stream
       header: X-Bridge-Key
       body: { chat_id, message_id }
       out: { url: "https://<bridge-host>/v/<token>" }

  GET  /v/<token>
       out: file bytes; HTTP Range support (206 partial, seek chalega), correct Content-Type

  GET  /thumb
       signed request (chat_id + message_id ka HMAC) -> thumbnail bytes

Env:
  API_ID, API_HASH   (my.telegram.org)
  BOT_TOKEN          (Telegram bot)
  BRIDGE_KEY         (lamba random string, Base44 ke BridgeConfig me wahi)
  PORT

Behaviour:
- Bina X-Bridge-Key ya galat key -> 401. Key kabhi URL me na ho.
- Media session cache rakho (Telegram par baar baar connect na karo).
- Chunked read: pehla aur aakhla chunk alag handle karo, beech ka stream.
- File 2GB+ ho to bhi Range se chale; poora file memory me na load karo.

Base44 side:
- BridgeConfig: bridge_url, bridge_key, enabled, last_status, last_checked_at, last_error
- Admin -> Bridge -> Test = GET /health
- tgStream bridge se URL le kar browser ko 307 redirect karta hai (function se bytes nahi guzarte)
- Bridge down -> 502/503 saaf message, admin panel me red status`
  },
  {
    id: "ep-errors",
    title: "26. Envelopes, error codes aur secrets map",
    body: `Response envelope (sab functions):
  success: { ok: true, ...data }
  error:   { error: "<code>", message: "<user-friendly text>" }
Public pages kabhi stack trace ya internal message na dikhayein.

Error codes:
  400 missing_token / missing_url / invalid_action / confirm_pending / not_configured
  403 bad_signature / Forbidden (non-admin)
  404 invalid_token / file_not_available
  405 method_not_allowed
  410 expired
  500 telegram_tv_error / generic (log karo, user ko saaf message)
  502 upstream_<status> / not_a_playlist

Secrets map (kahan kya):
  TMDB_API_KEY                 Base44 secret (already set)
  TELEGRAM_BOT_TOKEN           BotSettings entity (admin panel se, env me nahi)
  TELEGRAM_WEBHOOK_SECRET      BotSettings.webhook_secret
  API_ID / API_HASH            bridge host env
  BRIDGE_KEY                   bridge host env + BridgeConfig entity
  SHORTENER_API_KEY            BotSettings.shortener_api
  BASE44_APP_ID / API_TOKEN    Vercel env (worker + admin)
  CRON_SECRET / WORKER_KEY     Vercel env
  ADMIN_SESSION_SECRET         Vercel env
  Provider keys (agar paid)    AppSecret entity ya Base44 secret

Call karte waqt yaad rakho:
  /functions/<name> par POST + JSON
  /api/* sirf admin aur cron ke liye
  Media bytes kabhi Base44 function se na bhejo — redirect ya bridge URL do`
  }
];
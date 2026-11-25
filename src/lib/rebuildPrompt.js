// Poora rebuild prompt — sections me bata hua, copy karne ke liye ready.
// Koi secret, token ya private API key yahan nahi hai: sirf placeholders.

import { ENDPOINT_SECTIONS } from "@/lib/rebuildEndpoints";

const BASE_SECTIONS = [
  {
    id: "role",
    title: "1. Tumhara role aur goal",
    body: `Tum ek senior full-stack engineer ho. Mujhe ek movie/series/file-discovery platform banana hai jo teen hisson me chalta hai:

1. Web app — React + Vite + Tailwind, Base44 par hosted, mobile-first.
2. Backend — Base44 entities (database) + Base44 functions (Deno TypeScript me HTTP handlers).
3. Telegram bot + ek alag Python bridge service — channel files ko site par stream aur download karwane ke liye.

Neeche poora architecture, feature list, endpoint inventory, data model, security rules aur deployment steps diye hain. Tumhe bilkul isi structure par project banana hai.

Bahut zaroori: jahan main koi API key, bot token, domain, private channel ya provider detail nahi de raha, wahan code me placeholder rakho aur mujhse poocho. Apne se koi key, domain, endpoint ya private API invent mat karo, aur kisi doosri site ka data scrape mat karo.

Kaam ka tarika: pehle frontend ka ek chalta hua entry screen banao, phir entities aur functions, phir bot aur bridge, phir admin, phir end-to-end test. Har button ka kaam poora hona chahiye — adhoora stub nahi.`
  },
  {
    id: "stack",
    title: "2. Tech stack aur layers",
    body: `FRONTEND
- React 18 + Vite, Tailwind CSS, shadcn/ui components, react-router-dom.
- Icons: lucide-react. Animation: framer-motion. Data: @tanstack/react-query. Charts: recharts.
- Design tokens src/index.css me (HSL variables), tailwind.config.js me mapped. Dark + light dono theme.
- Mobile first: bottom tab bar mobile par, top bar desktop par. Inputs ka font-size mobile par 16px (iOS zoom band).

BACKEND (Base44)
- Entities = JSON schema (base44/entities/*.jsonc). Built-in fields: id, created_date, updated_date, created_by_id.
- Functions = base44/functions/<name>/entry.ts (Deno). SDK: base44.asServiceRole se admin-level data, base44.entities se user-level.
- Shared logic base44/shared/*.ts me — ek hi jagah rakho, duplicate mat karo.
- Workflows = base44/workflows/*.jsonc (scheduled ya trigger-based).
- RLS har entity par: public content read-open, admin data admin-only.

BOT + BRIDGE
- Bot: Telegram Bot API, webhook mode (Base44 function /functions/telegramWebhook).
- Bridge: Python (Telethon ya Pyrogram) + FastAPI, HTTP Range streaming ke saath. Ye Base44 par nahi chalta — Render / Koyeb / VPS par deploy hota hai.

OPTIONAL EDGE (Vercel)
- api/ folder me chhote serverless endpoints (admin login/session, worker cron, health). Vercel par env var manually nahi dalne — config DB (entity) se padho.`
  },
  {
    id: "routes",
    title: "3. Public routes aur modules",
    body: `Home /                        — hero, search bar, trending rows, continue watching, blog teaser
/files                        — Telegram file index search (bot wala hi index)
/stream                       — streaming catalog browse
/stream/:type/:id             — stream watch page
/tv                           — Telegram channel videos browser + player
/plex                         — Plex hub (movie/series/anime/OTT tiles)
/plex/movies | /series | /anime — browse grids with filters
/plex/library                 — meri library (watchlist + progress)
/plex/otts, /plex/ott/:id     — OTT platform wise browse
/plex/:type/:id               — title page (cast, seasons, episodes)
/plex/watch/:type/:id         — player (unlock gated)
/plex/download/:type/:id      — download page (quality list, unlock gated)
/castle + sub-routes          — doosra catalog skin (movies/series/anime, watch page)
/cine                         — MovieLinkBD style catalog + player
/cinema + /cinema/watch/:type/:id — high quality provider embeds (Vidy/VidFast/Videasy type)
/terabox                      — TeraBox link resolve + preview + play
/unlock                       — do-stage ad unlock page (token based)
/watch                        — unlock ke baad Telegram file player
/earn                         — ad offers se credits
/account                      — mera ID, credits, history, delete account
/help                         — FAQ + report issue form
/blog, /blog/:slug            — SEO blog
/admin, /analytics, /ad-settings — admin-only (protected)
/login, /register, /forgot-password, /reset-password, /mfa — admin auth pages
/setup, /admin-console        — admin account setup + console
/rebuild-prompt               — yahi document

Rules:
- "/" par hi main page. Not-found page last me, aur usme meta prerender-status-code 404 lagao.
- Har page par back button kaam kare, aur mobile par safe-area ka dhyan rakho.`
  },
  {
    id: "identity",
    title: "4. Identity, credits aur progress",
    body: `Public user ka koi email/password nahi. Identity browser par hoti hai:

1. Browser ek random device_id localStorage me banata hai (crypto.randomUUID).
2. Har call me device_id bheja jata hai. Server usi ko account maanta hai.
3. DeviceUser entity me device_id, credits, total_earned, last_seen rehta hai.
4. identity function ke actions:
   - resolve — device_id do, record banao ya lauta do, balance ke saath
   - balance — sirf current credits
5. Credits function ke actions:
   - me — mera balance
   - claim — server-side verify hone par hi credit badhe (client se seedha credit nahi)
6. WatchProgress (per device: media_type, media_id, season, episode) — continue watching.
   Watchlist — save for later.
7. Playback memory localStorage me bhi rakho (instant resume), server record optional.

Security: device_id ko user id ki tarah treat karo, par body se aayi identity ko auth token ki jagah mat maano. Account delete function identity sirf token se leta hai, kabhi body se nahi.`
  },
  {
    id: "unlock",
    title: "5. Unlock flow (do stage, server verified)",
    body: `Maqsad: download ya watch link sirf tab khule jab user do sponsor stages poore kare. Timer aur clicks server verify kare, client par bharosa na karo.

Config entity: ShortlinkConfig
- stage1_links[], stage2_links[] — {label, url} (sponsor/ad links)
- stage1_seconds, stage2_seconds — server timer
- visible_seconds — user ko dikhne wala timer (chhota, jaise 15s)
- background_seconds — asli minimum dwell (jaise 40s)
- unlock_enabled, referral_enabled, referral_rewards, android_app_url

Record entity: UnlockRequest
- token (uuid), target_type (file/movie/download), target_label, download_url, direct_play,
  chat_id, message_id, file_index_id, movie_type, movie_id,
  stage (0/1/2), stage1_at, stage2_at, stage1_clicks[], stage2_clicks[],
  expires_at, unlocked, delivered

Functions:
- downloadUnlock  : { url, label } -> token. Kisi bhi download link ke liye request banao.
- fileUnlock      : indexed file ka unlock (bot wala hi record shape).
- plexUnlock      : { action: start | content } — plex/castle content ke liye.
- unlockVisit     : { token, stage, index } — user ne ad khola, timer isi waqt start.
- unlockComplete  : { token } — server timer + clicks check kare, phir stage aage.
- unlockCheck     : { token } -> target (download_url / stream_path) sirf unlock hone par.

Flow:
1. User unlock button dabata hai -> downloadUnlock -> token -> /unlock?token=...
2. Page stage cards dikhata hai (StageCard): har link naye tab me khulta hai (anchor, target=_blank, rel=noopener).
3. Link kholte hi unlockVisit (stage, index). Server time note karta hai.
4. Timer poora hone par unlockComplete. Server: clicks >= 1 aur elapsed >= background_seconds, warna 400 confirm_pending.
5. Dono stage ke baad unlocked = true. Page asli link dikhata hai / player khol deta hai.
6. Token expire ho to naya banao.

Credits shortcut: agar user ke paas credits hain to CreditUnlock se seedha unlock (ads skip). Credit sirf server side se kato.

Watch gate: player page WatchGate me wrapped ho. sessionStorage me pass rakho, unlockCheck se verify, tab hi player render ho.`
  },
  {
    id: "bot",
    title: "6. Telegram bot (webhook, commands, admin)",
    body: `Setup:
- BotSettings entity (singleton) me: bot_token, bot_username, webhook_secret, channel_id, channels[], force_channels[],
  unlock_seconds, auto_delete_minutes, filter_enabled, web_search_enabled, shared_index, admins[], log_channel,
  shortener_enabled/site/api, forward_* fields, welcome_message, import_key.
- setupBot function: token set karke webhook lagata hai -> /functions/telegramWebhook?secret=<webhook_secret>.
- telegramWebhook: har update par secret match kare, warna 403. Kaam:
  1. Force join check — force_channels[] me user member hai ya nahi (getChatMember).
  2. Auto filter — channel post me se file name nikaal ke FileIndex me save (indexTools / shared/search.ts).
  3. Search — user jo type kare uspar index se top matches, inline keyboard buttons ke saath.
  4. /start, /help, /id, /genlink, /stats (admin), /broadcast (admin), /import (admin, import_key se).
  5. Unlock link — fileUnlock se token banao, site ka /unlock URL bhejo.
  6. Log channel me important events.
- autoDelete function + "Auto Delete Sweep" workflow: purane bot messages clean karna (clean_chat_minutes / auto_delete_minutes).
- forwardFiles + "Forward Pump" workflow: source chats se target channel me files copy karna, flood-safe (Telegram ~20 copies/min), cursor (forward_last_date + forward_last_ids), dead chats skip, flood pause.
- cloneBot: har clone bot ka apna token + apna webhook secret; ek hi codebase se multiple bots.
- broadcastSend: admins ko / users ko message bhejna, rate limit ke saath.

Language: bot replies teen language modes (hinglish / english / hindi) — BotSettings.bot_language se.`
  },
  {
    id: "index",
    title: "7. File index aur search engine",
    body: `Entity FileIndex (bot aur site dono yahi use karte hain):
- settings_id, file_name, normalized_name, keywords[] (array), chat_id, message_id,
  media_type (video/document/audio), source, file_id (Telegram file_id), file_size (bytes)

Normalization (shared/search.ts):
1. lowercase, extension hatao
2. dots, underscores, brackets ko space
3. quality/format tags hatao: 480p, 720p, 1080p, 2160p, 4k, hdcam, webrip, web-dl, x264, x265, hevc, aac, esub
4. saal (19xx / 20xx) alag field me rakho, naam me se hata do
5. season/episode pattern nikaalo (S01E02, 1x02)
6. bache hue words -> keywords[] (stopwords hata kar)
7. normalized_name = clean title

Search (shared/search.ts):
- Query bhi same normalize karo, phir keyword overlap + exact phrase bonus + saal match bonus se score.
- Top N results (default 10-20) lauta do. Empty query par kuch na bhejo.
- SearchStat / SearchSession me query aur result count log karo (admin insights ke liye).
- fileSearch function: site ka endpoint, bot wala hi shared module use karta hai (duplicate logic nahi).

Bulk import: bulkImport function (Telegram getUpdates / channel history se) + admin panel se trigger. Bade channel ke liye ek alag Telethon script chalao — serverless function me ghante bhar ka loop mat chalao.`
  },
  {
    id: "stream",
    title: "8. Telegram streaming (bridge service)",
    body: `Problem: Base44 par long-running Python process nahi chalta. Telegram file ko browser me stream karne ke liye ek chhoti alag service chahiye.

Bridge service (Python, apne hosting par):
- Telethon ya Pyrogram se bot account/channel files padhta hai.
- Endpoints:
  GET  /health        -> { ok: true, account: "@username" }
  POST /stream        -> body { chat_id, message_id } -> { url: "https://bridge-host/v/<token>" }
  GET  /v/<token>     -> file bytes, HTTP Range support (video seek chalega)
  GET  /thumb/<token> -> thumbnail (agar available)
- /health aur /stream par header X-Bridge-Key: <BRIDGE_KEY> zaroori.
- Env: API_ID, API_HASH (my.telegram.org), BOT_TOKEN, BRIDGE_KEY, PORT.
- Dockerfile ke saath deploy karo (Render / Koyeb / VPS). Free plan bhi chal jata hai.

Base44 side:
- BridgeConfig entity: bridge_url, bridge_key, enabled, last_status, last_checked_at, last_error.
- tgStream function: { chat_id, message_id } -> bridge se signed URL lo -> short-lived HMAC signed URL browser ko do (expiry + file id ke saath). Media bytes function se guzar kar mat bhejo.
- Bridge down ho to saaf error do (404/503), 500 stack trace nahi. Admin -> Bridge panel me health check button.
- Thumbnail bhi signed endpoint se, direct bridge URL browser me expose mat karo.

Security: bridge key sirf server par. Signed URL me expiry rakho. Range requests allow karo warna seek nahi hoga.`
  },
  {
    id: "catalog",
    title: "9. Catalog APIs (movie, series, live TV, TeraBox)",
    body: `1. TMDB (metadata)
- Key sirf server par (secret TMDB_API_KEY). Browser ko kabhi na jaye.
- tmdb function actions: trending, search, title, season, episodes, similar.
- Client 10 min cache rakhe (react-query staleTime) — credits bachane ke liye.

2. Multi-provider movie gateway (plexApi)
- Ek hi shape me multiple providers: MovieBox, HindiAnime, 4KHDHub, Dramachi type sources.
- Provider adapter pattern: har provider ka apna module, sab ek common normalize function se guzarte hain.
- Output: { title, poster, year, type, seasons[], episodes[], streams[], downloads[] }.

3. Cine catalog (cineSource)
- actions: home, search, title, details, streams, servers, resolve, catalog.
- Do source: public API + scraper fallback. API fail ho to scraper, scraper fail ho to saaf error.
- Host validation: sirf allowed domains (aur unke subdomains). Redirect manually follow karo.
- Title match: bracketed tags (year, Full HD) hata kar compare karo.

4. Hub stream (hubStream, hubTracks)
- hubStream: per title quality wise stream servers.
- hubTracks: file ke andar ke audio tracks (Hindi/English...) + unka stream URL.

5. Live TV (tvChannels, tvProxy)
- tvChannels: IPTV source list (public M3U / iptv-org type) se channels laata hai, health check ke saath (tvHealth).
- tvProxy: HLS playlist aur segments ko https + CORS ke saath serve karta hai, relative URLs rewrite karke.
- Channel dead ho to fallback channel ya saaf message.

6. TeraBox
- teraboxResolve: share link -> direct file info.
- teraboxPreview: public cards ke title + thumbnail.
- teraboxEnrich / teraboxImport / teraboxTitleFix: admin import, title/thumbnail bharna.
- TeraBoxApi entity: multiple resolver API endpoints, order + enabled (ek fail ho to next).

7. VOD playlist (vodPlaylist)
- Indexed library ko M3U playlist me export (VLC/TiviMate compatible), category wise.

8. Downloads (nxApi + fallback)
- nxApi: node API (encrypted responses) se providers + download links.
- Node fail ho to 500 mat do — khali list + degraded flag do.
- Fallback: cineSource details se quality wise files (480p/720p/1080p + size).
- Client: getDownloadNodes -> khali ho to backup source -> tabhi "no links" message.`
  },
  {
    id: "entities",
    title: "10. Data model (entities)",
    body: `Public / site
- FileIndex       : indexed files (bot + site search)
- SearchStat      : search queries ka count
- SearchSession   : search sessions (analytics)
- StreamLink      : admin banaye stream/download links
- WatchProgress   : per device progress (continue watching)
- Watchlist       : save for later
- DeviceUser      : browser identity + credits
- EarnOffer       : ad offers (title, url, credits, seconds, cooldown, postback_key)
- EarnConversion  : offer claim records (pending / earned / rejected)
- UnlockRequest   : unlock tokens aur stage state
- ShortlinkConfig : unlock stages, timers, referral, android app url
- AdBanner        : ad slots (mode image/code, placement, impressions, clicks)
- SiteConfig      : GTM id, tracking on/off, live badge
- SiteVisit       : visitor count (browser_id, day, path_group)
- BlogPost        : SEO blog
- SupportTicket   : user reports (status new/in_progress/closed)
- DeployConfig    : site_url, backend_url, health check
- AppSecret       : admin-managed key/value (TMDB etc.)

Bot / Telegram
- BotSettings     : singleton config (token, channels, force join, timers, forward state)
- BotUser         : bot users (tg id, language, credits)
- PendingDelete   : auto-delete queue
- BridgeConfig    : bridge url/key/status
- TitleFixJob     : title/thumbnail fix job state
- TeraBoxItem     : TeraBox rows
- TeraBoxApi      : resolver endpoints

Admin
- AdminAccount    : email, password_hash, password_salt, session_hash, session_expires_at
- User            : platform built-in (admin role for /admin pages)

RLS: sab admin-only entities par admin role, public content (blog, ad banners read) open, aur device records ko owner/admin tak seemit rakho.`
  },
  {
    id: "functions",
    title: "11. Backend function inventory",
    body: `Public / content
- tmdb            : TMDB proxy (key server par)
- plexApi         : multi-provider movie/series gateway
- cineSource      : cine catalog + streams + resolve (home/search/title/details/streams/servers/resolve/catalog)
- hubStream       : quality wise stream servers
- hubTracks       : audio tracks per file
- nxApi           : download nodes (degrade to empty on failure)
- tvChannels      : live TV channel list
- tvProxy         : HLS proxy (CORS + https)
- vodPlaylist     : M3U export
- teraboxResolve  : TeraBox link -> file info
- teraboxPreview  : public card title + thumbnail
- teraboxEnrich   : import ke waqt metadata bharna (admin)
- teraboxImport   : rows import (admin)
- teraboxTitleFix : purane rows ka title/thumbnail fix (admin)

Files / search
- fileSearch      : site file search (shared ranking)
- indexTools      : index maintenance (reindex, dedupe)
- bulkImport      : channel history import (admin)
- tgStream        : bridge se signed stream URL
- telegramTv      : Telegram channel videos browser data (action: play)
- streamLink      : admin banata hai indexed file ka link (action: create)
- shareLink       : referral/share short links

Unlock / credits
- downloadUnlock  : kisi bhi URL ke liye unlock token
- fileUnlock      : indexed file unlock
- plexUnlock      : plex/castle content unlock (start/content)
- unlockVisit     : stage visit + timer start
- unlockComplete  : stage verify + complete
- unlockCheck     : token ka target (sirf unlock hone par)
- credits         : me / claim
- earn            : list / start / click / claim
- earnPostback    : provider server-to-server postback (credit sirf yahan se)
- identity        : resolve / balance

Bot / admin
- setupBot        : bot token + webhook set
- telegramWebhook : Telegram updates (secret verified)
- autoDelete      : purge queue
- forwardFiles    : flood-safe forward batch
- cloneBot        : cloned bot setup
- broadcastSend   : broadcast messages
- adminConsole    : login / logout / session / setup
- adminStats      : dashboard numbers
- siteAnalytics   : visitor + unlock analytics
- siteInfo        : public safe config
- saveSettings    : settings save (admin)
- bridgeConfig    : bridge status / test
- supportReport   : report -> Telegram + SupportTicket
- deployCheck     : admin smoke test (har dependency ka status)
- deleteAccount   : account delete (identity token se)

Poora endpoint level detail (har function ka action, body, output aur error codes) section 20 se 26 me hai.

Note: exact request/response shape is project ke source se verify karo. Neeche diye gaye naam aur purpose follow karo, par field names apne project ke hisaab se final karo.`
  },
  {
    id: "workflows",
    title: "12. Workflows aur scheduled kaam",
    body: `1. Auto Delete Sweep (scheduled, har 5-10 min)
   - PendingDelete me due messages lao, bot se delete karo, failures log karo.

2. Forward Pump (scheduled, har 1 min)
   - forward_running check, lock (forward_lock_until) se double-run roko
   - ek batch me N messages copy (flood-safe), cursor aage badhao
   - flood wait aaye to forward_paused_until set karo, agla run baad me
   - dead chat list me daalo, dobara try mat karo
   - sab ho jaye to forward_caught_up = true

3. Optional: daily analytics rollup, sitemap refresh, bridge health check.

Rule: cron ka kaam function ke andar chhupa hua na ho — workflow me dikhna chahiye.`
  },
  {
    id: "admin",
    title: "13. Admin panel",
    body: `Auth (public users se alag):
- AdminAccount entity me email, password_hash, password_salt, session_hash, session_expires_at.
- Setup sirf ek baar (setup_locked = true uske baad).
- Login -> session token (httpOnly cookie ya signed hash) -> har admin call par verify.
- api/admin/{setup,login,logout,session}.js (agar Vercel edge chahiye) aur adminConsole function (Base44 par) — dono ek hi logic follow karein.

Admin pages:
- /admin           : tabs — Settings, Bots, Channels, Force join, Import, Index tools, Forward,
                     Broadcast, Bridge, TeraBox APIs, Banners, Earn offers, Shortener, Unlock stages,
                     Blog, Support, Clones, Deploy check
- /analytics       : visitors, unlock funnel, top pages, live now
- /ad-settings     : ad banners + placements + totals
- /admin-console   : readiness cards, worker status, deploy check

Rules: admin commands aur help entries normal users ko kabhi na dikhein. Har destructive action confirm maange.`
  },
  {
    id: "secrets",
    title: "14. Integrations, secrets aur placeholders",
    body: `Ye cheezein main khud dunga — code me sirf placeholder rakho, aur naam yahi rakho:

- TMDB_API_KEY              (TMDB metadata)
- TELEGRAM_BOT_TOKEN        (bot)
- TELEGRAM_WEBHOOK_SECRET   (webhook verification)
- TELEGRAM_API_ID / API_HASH (bridge, my.telegram.org)
- BRIDGE_URL / BRIDGE_KEY   (stream bridge)
- SHORTENER_API_KEY         (agar shortener on hai)
- AD_NETWORK_LINKS          (sponsor / direct links, admin panel se)
- ADMIN_EMAIL / ADMIN_PASSWORD (pehla admin setup)
- PROVIDER_KEYS             (jo bhi paid catalog provider use ho)

Base44 secrets me daalo, .env me nahi. Client bundle me kabhi secret na aaye — key sirf backend function me padho.

Ad monetisation: ad network ke direct links ShortlinkConfig me, banners AdBanner me. Ads naye tab me khulein (anchor + target=_blank + rel=noopener), iframe me inject mat karo.`
  },
  {
    id: "security",
    title: "15. Security, legal aur guardrails",
    body: `- Secrets server side. Token, key, bridge key kabhi response me na jaye.
- Har public function par input validation, size limits, aur rate limit (per device_id).
- Admin-only entities par RLS admin role; public entities par read open, write admin.
- Telegram webhook par secret token check, warna 403.
- Bridge ke bina file access nahi — signed URL short expiry ke saath.
- Sirf wahi content jo tumhare paas hai ya jiske liye tumhare paas licence/permission hai. Kisi doosri site ka pirated content scrape, host, ya redistribute mat karo. Platform ka kaam hai: apni authorised library ko index karna, search karna, aur apne users ko dena.
- Kisi bhi site ka access control bypass (paywall, login, DRM) mat karo. Undocumented private APIs ko reverse engineer karke use mat karo.
- Piracy ke liye koi feature nahi: no torrent scraping, no pirated mirrors, no "premium unlock" bypass.
- Privacy: device_id anonymous rakho, koi personal data collect na karo, delete account ka rasta do.`
  },
  {
    id: "deploy",
    title: "16. Deployment",
    body: `1. Base44 app publish karo (Publish button). Custom domain connect karo.
2. Secrets: Base44 dashboard -> Secrets me upar wali keys daalo.
3. Bot: setupBot chalao -> webhook URL set hoga:
   https://<your-app-host>/functions/telegramWebhook?secret=<webhook_secret>
4. Bridge: Docker image Render/Koyeb/VPS par deploy karo, env vars do, phir Admin -> Bridge me URL + key daalo, health check chalao.
5. Vercel (optional): api/ endpoints ke liye. Env vars manually nahi — DeployConfig entity se config padho, taaki one-click deploy rahe.
6. Workflows activate karo (Auto Delete Sweep, Forward Pump).
7. deployCheck chalao — har dependency ka green hona chahiye.`
  },
  {
    id: "order",
    title: "17. Build order (checklist)",
    body: `1. Frontend shell: theme tokens, top bar, bottom tabs, back button, home screen.
2. Entities: pehle public (FileIndex, DeviceUser, UnlockRequest, ShortlinkConfig, WatchProgress, Watchlist), phir admin (BotSettings, BridgeConfig, AdminAccount, ...).
3. Public APIs: tmdb, fileSearch, identity, credits.
4. Unlock flow: downloadUnlock -> unlockVisit -> unlockComplete -> unlockCheck + /unlock page.
5. Playback: tgStream + bridge contract + player page + WatchGate.
6. Catalog: plexApi, cineSource, hubStream, tvChannels/tvProxy, terabox*.
7. Downloads: nxApi + fallback, download page, quality list.
8. Bot: setupBot, telegramWebhook, indexTools, autoDelete, forwardFiles, cloneBot, broadcastSend.
9. Workflows: Auto Delete Sweep, Forward Pump.
10. Admin: auth + saare tabs + analytics.
11. Extras: earn, blog, support, playlist export, share links.
12. Test pass: neeche wali acceptance list.`
  },
  {
    id: "tests",
    title: "18. Acceptance tests",
    body: `Har test pass hona chahiye:

1. Home load hota hai, search kaam karta hai, koi 500 nahi.
2. File search: query se results aate hain, result kholne par unlock page khulta hai.
3. Unlock: stage 1 link khulta hai, timer server par chalta hai, jaldi complete karne par 400 confirm_pending, poora karne par link khulta hai.
4. Watch: unlock ke bina player band, unlock ke baad chalta hai; refresh par bhi pass yaad rehta hai.
5. Download page: links aate hain (primary ya fallback), "no links" sirf tab jab dono khali hon.
6. Live TV: channel chalta hai ya saaf error deta hai, spinner atka nahi.
7. Bot: /start reply, search reply, force join block, /genlink se unlock link.
8. Webhook: galat secret par 403.
9. Bridge down: tgStream saaf error deta hai, app crash nahi.
10. Admin: login, settings save, import trigger, deployCheck green.
11. Mobile: 360px par kuch overflow nahi, inputs 16px, back button kaam karta hai.
12. RLS: admin-only entity non-admin se khali/403.`
  },
  {
    id: "limits",
    title: "19. Known limits (jo design me maan kar chalo)",
    body: `- Base44 par lamba Python process nahi chalta: bridge alag host par hi rahega.
- Telegram flood limits: forwarding ko batch + pause chahiye.
- Node/third-party APIs rotate hote hain: har provider adapter ko degrade gracefully karna chahiye (khali list + flag, 500 nahi).
- Serverless function ka time limit hota hai: ghante bhar ka import script alag chalao.
- Live TV upstream channels aksar dead hote hain: health check + fallback zaroori.
- Ad networks cross-origin iframes block karte hain: ads sirf naye tab ya apne sandboxed document me.
- Credits/integration limits: AI image/video/email jaise core integrations plan par depend karte hain.

Agar inme se koi cheez missing ho, to mujhse poocho — chupchaap koi alternate ya workaround invent mat karo.`
  }
];

export const PROMPT_SECTIONS = [...BASE_SECTIONS, ...ENDPOINT_SECTIONS];

const HEADER = `# REUSABLE BUILD PROMPT — "Bs247" type streaming + file discovery platform
# (Hindi) Is poore text ko copy karke kisi bhi AI app builder me paste karo.
# Placeholder <...> wali jagah apni keys/details daalo.`;

export const FULL_PROMPT =
  HEADER +
  "\n\n" +
  PROMPT_SECTIONS.map((s) => `${s.title}\n${"-".repeat(s.title.length)}\n${s.body}`).join("\n\n");
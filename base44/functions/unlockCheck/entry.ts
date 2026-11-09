import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getSettings, getSettingsById } from '../../shared/telegram.ts';
import { getBridgeConfig, streamConfigured, streamSourceUrl } from '../../shared/bridge.ts';
import { getShortlinkConfig, stageTimer, clicksOf, visibleRemaining } from '../../shared/shortlink.ts';
import { ensureStreamLink, streamUrls, appBaseUrl } from '../../shared/tglinks.ts';

// Video file ko site par play karne ka public embed link nikalta hai (public channel username zaroori hai)
function buildPlayInfo(settings, filePage) {
  if (!filePage) return { isVideo: false, playUrl: "" };
  const mediaType = String(filePage.media_type || "").toLowerCase();
  const fileName = String(filePage.file_name || "").toLowerCase();
  const isVideo = mediaType.includes("video") || /\.(mp4|mkv|webm|mov|avi|m4v|ts)$/.test(fileName);
  if (!isVideo) return { isVideo: false, playUrl: "" };

  let username = "";
  if (settings.channel_id && String(settings.channel_id) === String(filePage.chat_id)) {
    username = settings.channel_username || "";
  }
  if (!username) {
    const ch = (settings.channels || []).find(
      (c) => c && String(c.id) === String(filePage.chat_id) && c.username
    );
    username = ch ? ch.username : "";
  }
  username = String(username).replace(/^@/, "").trim();
  if (!username) return { isVideo: true, playUrl: "" };

  return {
    isVideo: true,
    playUrl: `https://t.me/${username}/${filePage.message_id}?embed=1&single=1&discussion=0`,
  };
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const token = String(body.token || "").trim();
    if (!token) return Response.json({ error: 'missing_token' }, { status: 400 });

    const page = await base44.asServiceRole.entities.UnlockRequest.filter({ token }, { limit: 1 });
    const ur = page.items[0];
    if (!ur) return Response.json({ error: 'invalid_token' }, { status: 404 });

    const settings = ur.settings_id ? await getSettingsById(base44, ur.settings_id) : await getSettings(base44);
    if (!settings) return Response.json({ error: 'not_configured' }, { status: 400 });

    const cfg = await getShortlinkConfig(base44, settings);
    const targetType = ur.target_type === 'movie' ? 'movie' : ur.target_type === 'download' ? 'download' : 'file';

    let filePage = null;
    let fileInfo = { isVideo: false, playUrl: "" };
    let playUrl = "";
    let playMode = "";
    let watchPath = "";

    if (targetType === 'file' && ur.file_index_id) {
      filePage = await base44.asServiceRole.entities.FileIndex.get(ur.file_index_id).catch(() => null);
      fileInfo = buildPlayInfo(settings, filePage);

      // Koi bhi playable / downloadable source sirf unlock ke baad hi resolve hota hai.
      // Bina unlock ke token sirf stage info deta hai — direct bridge/filebot URL kabhi nahi.
      if (ur.unlocked) {
        playUrl = fileInfo.playUrl;
        playMode = playUrl ? 'embed' : '';

        if (fileInfo.isVideo && filePage) {
          try {
            const streamCfg = await getBridgeConfig(base44);
            if (streamConfigured(streamCfg)) {
              const source = await streamSourceUrl(streamCfg, {
                chat_id: filePage.chat_id,
                message_id: filePage.message_id,
                file_name: filePage.file_name,
              });
              playUrl = source.url;
              playMode = source.via === 'filebot' ? 'filebot' : 'stream';
            }
          } catch (e) {}
        }

        // Direct stream server nahi hai to site ka chunk proxy (Bot API, 20 MB tak).
        // Direct source hone par browser seedha wahan se chunks maangta hai — Base44 par load zero.
        if (fileInfo.isVideo && filePage && !playUrl) {
          try {
            const link = await ensureStreamLink(base44, settings, filePage);
            playUrl = streamUrls(appBaseUrl(req), link.token).stream_url;
            playMode = 'stream';
            watchPath = `/watch?t=${link.token}`;
          } catch (e) {}
        }
      }
    }

    const stage = ur.unlocked ? 2 : Math.min(2, Math.max(0, Number(ur.stage) || 0));
    const s1 = stageTimer(ur.stage1_at, cfg.stage1_seconds, ur.created_date);
    const s2 = stageTimer(ur.stage2_at, cfg.stage2_seconds, ur.created_date);
    const label = ur.target_label
      || (filePage ? filePage.file_name : (targetType === 'movie' ? 'Movie' : 'File'));

    // Direct play wala link — sirf unlock ke baad dikhta hai
    const directPlayUrl = ur.unlocked && targetType === 'movie' && ur.movie_id
      ? (ur.movie_type === 'tv'
        ? `https://vaplayer.ru/embed/tv?tmdb=${ur.movie_id}&season=1&episode=1`
        : `https://vaplayer.ru/embed/movie?tmdb=${ur.movie_id}`)
      : "";

    return Response.json({
      ok: true,
      target_type: targetType,
      file_name: label,
      movie_type: ur.movie_type || "",
      movie_id: ur.movie_id || "",
      download_url: targetType === 'download' && ur.unlocked ? (ur.download_url || "") : "",
      stream_path: targetType === 'movie' && ur.movie_id
        ? `/stream/${ur.movie_type === 'tv' ? 'tv' : 'movie'}/${ur.movie_id}`
        : "",
      direct_play: !!ur.direct_play,
      direct_play_url: directPlayUrl,
      stage,
      unlocked: !!ur.unlocked,
      delivered: !!ur.delivered,
      expired: new Date(ur.expires_at) < new Date(),
      stage1_links: cfg.stage1_links,
      stage2_links: cfg.stage2_links,
      // User ko sirf front timer dikhta hai (background seconds kabhi nahi bhejte)
      stage1_visible: cfg.stage1_visible,
      stage2_visible: cfg.stage2_visible,
      stage1_visible_remaining: visibleRemaining(ur.stage1_at, cfg.stage1_visible),
      stage2_visible_remaining: visibleRemaining(ur.stage2_at, cfg.stage2_visible),
      stage1_started: s1.started,
      stage2_started: s2.started,
      stage1_confirm: !!ur.stage1_verify_at,
      stage2_confirm: !!ur.stage2_verify_at,
      stage1_clicks: clicksOf(ur.stage1_clicks),
      stage2_clicks: clicksOf(ur.stage2_clicks),
      bot_username: settings.bot_username || "",
      is_video: fileInfo.isVideo,
      play_url: playUrl,
      play_mode: playMode,
      watch_path: watchPath,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
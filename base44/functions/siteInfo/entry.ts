import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getSettings } from '../../shared/telegram.ts';

// Public site ke liye sirf safe info — token kabhi expose nahi hota
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const settings = await getSettings(base44);
    const configPage = await base44.asServiceRole.entities.SiteConfig
      .filter({ singleton: true }, { limit: 1 })
      .catch(() => null);
    const config = configPage?.items?.[0] || null;
    const gtmId = String(config?.gtm_id || '').trim();
    return Response.json({
      ok: true,
      // Admin panel me chuna hua display bot pehle, warna active bot
      bot_username: settings ? settings.display_bot_username || settings.bot_username || "" : "",
      brand: "Bs247",
      tracking_enabled: Boolean(config?.tracking_enabled) && /^GTM-[A-Z0-9]+$/i.test(gtmId),
      gtm_id: gtmId,
      live_badge_enabled: config ? config.live_badge_enabled !== false : true,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
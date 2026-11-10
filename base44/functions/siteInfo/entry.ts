import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getSettings } from '../../shared/telegram.ts';

// Public site ke liye sirf safe info — token kabhi expose nahi hota
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const settings = await getSettings(base44);
    return Response.json({
      ok: true,
      // Admin panel me chuna hua display bot pehle, warna active bot
      bot_username: settings ? settings.display_bot_username || settings.bot_username || "" : "",
      brand: "Bs247",
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getSettings } from '../../shared/telegram.ts';

// Public site ke liye sirf safe info — token kabhi expose nahi hota
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const settings = await getSettings(base44);
    return Response.json({
      ok: true,
      bot_username: settings ? settings.bot_username || "" : "",
      brand: "TeleFilter",
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
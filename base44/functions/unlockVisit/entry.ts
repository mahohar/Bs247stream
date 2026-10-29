import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { clicksOf } from '../../shared/shortlink.ts';

// Stage me ad link kholne par call hota hai — timer usi waqt start hota hai
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const token = String(body.token || "").trim();
    const stage = Number(body.stage);
    const index = Number(body.index);
    if (!token || ![1, 2].includes(stage) || !Number.isInteger(index) || index < 0 || index > 9) {
      return Response.json({ error: 'bad_request' }, { status: 400 });
    }

    const page = await base44.asServiceRole.entities.UnlockRequest.filter({ token }, { limit: 1 });
    const ur = page.items[0];
    if (!ur) return Response.json({ error: 'invalid_token' }, { status: 404 });
    if (new Date(ur.expires_at) < new Date()) return Response.json({ error: 'expired' }, { status: 400 });

    const done = Number(ur.stage) || 0;
    if (stage === 2 && done < 1) return Response.json({ error: 'stage_locked' }, { status: 400 });
    if (stage === 1 && done >= 1) return Response.json({ ok: true, stage: done });

    const field = stage === 1 ? 'stage1_clicks' : 'stage2_clicks';
    const atField = stage === 1 ? 'stage1_at' : 'stage2_at';
    const clicked = clicksOf(ur[field]);
    const patch = {};
    if (!clicked.includes(index)) {
      clicked.push(index);
      patch[field] = clicked;
    }
    if (!ur[atField]) patch[atField] = new Date().toISOString();

    if (Object.keys(patch).length) {
      await base44.asServiceRole.entities.UnlockRequest.update(ur.id, patch);
    }

    return Response.json({ ok: true, stage, clicks: clicked, started: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
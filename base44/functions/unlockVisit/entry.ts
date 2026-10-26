import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    let body = {};
    try { body = await req.json(); } catch (e) {}
    const token = String(body.token || "").trim();
    const index = Number(body.index);
    if (!token || !Number.isInteger(index) || index < 0 || index > 20) {
      return Response.json({ error: 'bad_request' }, { status: 400 });
    }
    const page = await base44.asServiceRole.entities.UnlockRequest.filter({ token }, { limit: 1 });
    const ur = page.items[0];
    if (!ur) return Response.json({ error: 'invalid_token' }, { status: 404 });
    const clicked = Array.isArray(ur.clicked_indexes) ? ur.clicked_indexes.filter((i) => Number.isInteger(i)).slice(0, 50) : [];
    if (!clicked.includes(index)) {
      clicked.push(index);
      await base44.asServiceRole.entities.UnlockRequest.update(ur.id, { clicked_indexes: clicked });
    }
    return Response.json({ ok: true, clicked_indexes: clicked });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
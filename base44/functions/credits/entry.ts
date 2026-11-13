import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { cleanDeviceId, ensureDevice, spendCredit } from '../../shared/identity.ts';

// Unlock credits — browser identity ke credits. Referral system hata diya gaya hai,
// sirf earn offers se credits milte hain (earn function).
export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || 'me');
    const device = await ensureDevice(base44, body.device_id);

    if (action === 'me') {
      return Response.json({
        ok: true,
        device_id: device.device_id,
        credits: Number(device.credits) || 0,
        total_earned: Number(device.total_earned) || 0,
      });
    }

    if (action === 'claim') {
      const token = String(body.token || '').trim();
      if (!token) return Response.json({ error: 'missing_token' }, { status: 400 });

      const page = await base44.asServiceRole.entities.UnlockRequest.filter({ token }, { limit: 1 });
      const ur = page.items[0];
      if (!ur) return Response.json({ error: 'invalid_token' }, { status: 404 });
      if (ur.unlocked) return Response.json({ ok: true, already: true, unlocked: true, credits: Number(device.credits) || 0 });
      if (new Date(ur.expires_at) < new Date()) return Response.json({ error: 'expired' }, { status: 400 });

      const spent = await spendCredit(base44, device, 1);
      if (!spent.ok) return Response.json({ error: 'no_credits', credits: spent.balance }, { status: 400 });

      await base44.asServiceRole.entities.UnlockRequest.update(ur.id, {
        stage: 2,
        unlocked: true,
        telegram_user_id: ur.telegram_user_id || `web:${device.device_id}`,
        stage2_at: ur.stage2_at || new Date().toISOString(),
      });

      return Response.json({ ok: true, unlocked: true, credits: spent.balance });
    }

    return Response.json({ error: 'unknown_action' }, { status: 400 });
  } catch (error: any) {
    return Response.json({ error: error.message || 'Credits failed' }, { status: 500 });
  }
}
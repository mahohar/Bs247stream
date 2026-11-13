import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { cleanDeviceId, ensureDevice } from '../../shared/identity.ts';

// Browser identity: koi email/password nahi. Browser jo id bhejta hai wahi uska account hai.
// Id server banata hai (192-bit random), browser use localStorage me rakhta hai.
export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || 'resolve');
    const asked = cleanDeviceId(body.device_id);

    if (action === 'resolve') {
      // Purani/ghalat id aaye to naya account ban jata hai — user kabhi atka nahi rehta
      const device = await ensureDevice(base44, asked);
      return Response.json({
        ok: true,
        device_id: device.device_id,
        credits: Number(device.credits) || 0,
        total_earned: Number(device.total_earned) || 0,
        restored: Boolean(asked && asked === device.device_id),
      });
    }

    if (action === 'balance') {
      const device = await ensureDevice(base44, asked);
      return Response.json({
        ok: true,
        device_id: device.device_id,
        credits: Number(device.credits) || 0,
        total_earned: Number(device.total_earned) || 0,
      });
    }

    return Response.json({ error: 'unknown_action' }, { status: 400 });
  } catch (error: any) {
    return Response.json({ error: error.message || 'Identity failed' }, { status: 500 });
  }
}
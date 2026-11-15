import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { waitUntil } from 'base44:runtime';
import { cleanDeviceId, ensureDevice, addCredits } from '../../shared/identity.ts';

// Earn page: offers list, offer start (pending click attempt), claim (server side visit check).
// Identity browser ki hai (device_id) — koi login/signup nahi.
// Rules:
//  - Har offer par device ko kam se kam offer.seconds time bitana hota hai (server timestamp se check).
//  - Ek offer ek device ke liye cooldown_minutes (default 60) tak locked rehta hai — dobara claim nahi.
//  - Provider S2S postback bhi chal sakta hai (earnPostback function).
const MAX_STARTS_PER_DAY = 60;
const ATTEMPT_TTL_MS = 3 * 60 * 60 * 1000;
const DEFAULT_COOLDOWN_MINUTES = 60;
const CLICK_MIN_SECONDS = 5;

function dwellSeconds(offer: any) {
  return Math.max(5, Math.min(180, Number(offer.security_seconds ?? offer.seconds) || 30));
}

function cooldownMs(offer: any) {
  const raw = Number(offer.cooldown_minutes);
  const minutes = Number.isFinite(raw) ? raw : DEFAULT_COOLDOWN_MINUTES;
  return Math.max(0, Math.min(24 * 60, minutes)) * 60 * 1000;
}

// Attempt shuru hone ke baad kitna time bacha hai — client isi se countdown chalata hai.
function remainingSeconds(conv: any, offer: any) {
  const elapsed = (Date.now() - new Date(conv.created_date).getTime()) / 1000;
  return Math.max(0, Math.ceil(dwellSeconds(offer) - elapsed));
}

function earnedAt(conv: any) {
  const at = new Date(conv.earned_at || conv.updated_date || conv.created_date).getTime();
  return Number.isFinite(at) ? at : 0;
}

function offerOrigin(offer: any) {
  try {
    const url = new URL(offer.url);
    return url.protocol === 'https:' ? url.origin : '';
  } catch { return ''; }
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || 'list');

    if (action === 'list') {
      const asked = cleanDeviceId(body.device_id);
      const [page, device] = await Promise.all([
        base44.asServiceRole.entities.EarnOffer.filter({ enabled: true }, { sort: 'order', limit: 40 }),
        asked ? ensureDevice(base44, asked) : Promise.resolve(null),
      ]);
      const rawOffers = page.items || [];

      if (!device) {
        return Response.json({
          ok: true,
          device_id: '',
          balance: 0,
          offers: rawOffers.map((o: any) => ({
            id: o.id,
            title: o.title || 'Offer',
            note: o.note || '',
            credits: Math.max(1, Number(o.credits) || 1),
            seconds: dwellSeconds(o),
            cooldown_left: 0,
            connection_origin: offerOrigin(o),
          })),
          history: [],
        });
      }

      const [earnedPage, conv] = await Promise.all([
        base44.asServiceRole.entities.EarnConversion.filter(
          { device_id: device.device_id, status: 'earned' }, { sort: '-earned_at', limit: 100 }
        ),
        base44.asServiceRole.entities.EarnConversion.filter(
          { device_id: device.device_id }, { sort: '-created_date', limit: 25 }
        ),
      ]);
      const lastEarned = new Map<string, number>();
      for (const conv of earnedPage.items || []) {
        const at = earnedAt(conv);
        const prev = lastEarned.get(conv.offer_id) || 0;
        if (at > prev) lastEarned.set(conv.offer_id, at);
      }

      const now = Date.now();
      const offers = rawOffers.map((o: any) => ({
        id: o.id,
        title: o.title || 'Offer',
        note: o.note || '',
        credits: Math.max(1, Number(o.credits) || 1),
        seconds: dwellSeconds(o),
        cooldown_left: Math.max(0, Math.ceil(((lastEarned.get(o.id) || 0) + cooldownMs(o) - now) / 1000)),
        connection_origin: offerOrigin(o),
      }));

      const history = (conv.items || []).map((c: any) => ({
        id: c.id,
        title: c.offer_title || 'Offer',
        credits: Number(c.credits) || 0,
        status: c.status || 'pending',
        date: c.earned_at || c.created_date,
      }));

      return Response.json({
        ok: true,
        device_id: device.device_id,
        balance: Number(device.credits) || 0,
        offers,
        history,
      });
    }

    const deviceId = cleanDeviceId(body.device_id);
    if (!deviceId) return Response.json({ error: 'missing_device' }, { status: 400 });

    if (action === 'start') {
      const offerId = String(body.offer_id || '').trim();
      if (!offerId) return Response.json({ error: 'missing_offer' }, { status: 400 });

      const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const [device, offer, earnedPage, pendingPage, starts] = await Promise.all([
        ensureDevice(base44, deviceId),
        base44.asServiceRole.entities.EarnOffer.get(offerId)
          .catch((e: any) => (e.status === 404 ? null : Promise.reject(e))),
        base44.asServiceRole.entities.EarnConversion.filter(
          { device_id: deviceId, offer_id: offerId, status: 'earned' }, { sort: '-earned_at', limit: 1 }
        ),
        base44.asServiceRole.entities.EarnConversion.filter(
          { device_id: deviceId, offer_id: offerId, status: 'pending' }, { sort: '-created_date', limit: 1 }
        ),
        base44.asServiceRole.entities.EarnConversion.count({ device_id: deviceId, created_date: { $gte: since } }),
      ]);
      if (!offer || offer.enabled === false) return Response.json({ error: 'offer_unavailable' });

      const url = String(offer.url || '');
      if (!/^https?:\/\//i.test(url)) return Response.json({ error: 'offer_unavailable' });

      const bump = async (patch: any) => {
        try {
          await base44.asServiceRole.entities.EarnOffer.update(offerId, patch);
        } catch (e) {
          // counter fail ho jaye to user ka flow na ruke
        }
      };


      const last = (earnedPage.items || [])[0];
      const waitMs = (last ? earnedAt(last) : 0) + cooldownMs(offer) - Date.now();
      if (last && waitMs > 0) {
        return Response.json({ error: 'cooldown', wait: Math.ceil(waitMs / 1000) });
      }


      const pending = (pendingPage.items || [])[0];
      if (pending && Date.now() - new Date(pending.created_date).getTime() < ATTEMPT_TTL_MS) {
        waitUntil(bump({ opens: (Number(offer.opens) || 0) + 1 }));
        return Response.json({
          ok: true,
          url,
          attempt_id: pending.id,
          credits: Math.max(1, Number(pending.credits) || 1),
          seconds: dwellSeconds(offer),
          remaining: remainingSeconds(pending, offer),
          clicked: !!pending.clicked_at,
        });
      }


      if (starts >= MAX_STARTS_PER_DAY) return Response.json({ error: 'rate_limited' });

      const credits = Math.max(1, Number(offer.credits) || 1);
      const attempt = await base44.asServiceRole.entities.EarnConversion.create({
        device_id: device.device_id,
        offer_id: offerId,
        offer_title: offer.title || '',
        credits,
        status: 'pending',
        source: 'click_claim',
      });

      waitUntil(bump({ opens: (Number(offer.opens) || 0) + 1 }));

      return Response.json({
        ok: true,
        url,
        attempt_id: attempt.id,
        credits,
        seconds: dwellSeconds(offer),
        remaining: dwellSeconds(offer),
        clicked: false,
      });
    }

    const device = await ensureDevice(base44, deviceId);

    if (action === 'click') {
      const attemptId = String(body.attempt_id || '').trim();
      if (!attemptId) return Response.json({ error: 'nothing_to_click' });

      const conv = await base44.asServiceRole.entities.EarnConversion
        .get(attemptId)
        .catch((e: any) => (e.status === 404 ? null : Promise.reject(e)));
      if (!conv || conv.device_id !== device.device_id) {
        return Response.json({ error: 'nothing_to_click' });
      }
      if (conv.status !== 'pending') return Response.json({ error: 'already_claimed' });

      // Sponsor page khulne ke turant baad click record nahi hota — thoda wait zaroori hai.
      const minWait = CLICK_MIN_SECONDS * 1000;
      const sinceOpen = Date.now() - new Date(conv.created_date).getTime();
      if (sinceOpen < minWait) {
        return Response.json({ error: 'too_early', wait: Math.ceil((minWait - sinceOpen) / 1000) });
      }

      const clicks = (Number(conv.clicks) || 0) + 1;
      if (clicks <= 20) {
        await base44.asServiceRole.entities.EarnConversion.update(attemptId, {
          clicks,
          clicked_at: conv.clicked_at || new Date().toISOString(),
        });
      }
      return Response.json({ ok: true, clicks });
    }

    if (action === 'claim') {
      const attemptId = String(body.attempt_id || '').trim();
      if (!attemptId) return Response.json({ error: 'nothing_to_claim' });

      const conv = await base44.asServiceRole.entities.EarnConversion
        .get(attemptId)
        .catch((e: any) => (e.status === 404 ? null : Promise.reject(e)));
      if (!conv || conv.device_id !== device.device_id) {
        return Response.json({ error: 'nothing_to_claim' });
      }
      if (conv.status === 'earned') return Response.json({ error: 'already_claimed' });
      if (conv.status !== 'pending') return Response.json({ error: 'nothing_to_claim' });

      const offer = await base44.asServiceRole.entities.EarnOffer
        .get(conv.offer_id)
        .catch((e: any) => (e.status === 404 ? null : Promise.reject(e)));
      if (!offer || offer.enabled === false) return Response.json({ error: 'offer_unavailable' });

      const need = dwellSeconds(offer) * 1000;
      const started = new Date(conv.created_date).getTime();
      const elapsed = Date.now() - started;
      if (!conv.clicked_at) return Response.json({ error: 'click_required' });
      if (elapsed < need) {
        return Response.json({ error: 'too_early', wait: Math.ceil((need - elapsed) / 1000) });
      }
      if (elapsed > ATTEMPT_TTL_MS) return Response.json({ error: 'expired' });

      const earnedPage = await base44.asServiceRole.entities.EarnConversion.filter(
        { device_id: device.device_id, offer_id: conv.offer_id, status: 'earned' },
        { sort: '-earned_at', limit: 1 }
      );
      const last = (earnedPage.items || [])[0];
      const waitMs = (last ? earnedAt(last) : 0) + cooldownMs(offer) - Date.now();
      if (last && waitMs > 0) {
        await base44.asServiceRole.entities.EarnConversion.update(attemptId, { status: 'rejected' });
        return Response.json({ error: 'cooldown', wait: Math.ceil(waitMs / 1000) });
      }

      const credits = Math.max(1, Number(conv.credits) || 1);
      await base44.asServiceRole.entities.EarnConversion.update(attemptId, {
        status: 'earned',
        earned_at: new Date().toISOString(),
        event_id: `click_${attemptId}`,
      });

      await base44.asServiceRole.entities.EarnOffer
        .update(conv.offer_id, { claimed: (Number(offer.claimed) || 0) + 1 })
        .catch(() => {});

      const balance = await addCredits(base44, device, credits);

      return Response.json({
        ok: true,
        credits,
        balance,
        cooldown_seconds: Math.ceil(cooldownMs(offer) / 1000),
      });
    }

    return Response.json({ error: 'unknown_action' }, { status: 400 });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
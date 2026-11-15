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

// Har offer par same do-stage verification:
//  Stage 1 (60s) — user offer page par rehta hai, browser section me countdown dikhta hai.
//  Stage 2 (60s) — background check, user ko sirf warning dikhti hai (countdown nahi).
const STAGE_SECONDS = 60;
const STAGES = 2;
const REQUIRED_SECONDS = STAGE_SECONDS * STAGES;

// Claim ke baad har offer 60 minute tak locked rehta hai.
const COOLDOWN_MINUTES = 60;

function cooldownMs() {
  return COOLDOWN_MINUTES * 60 * 1000;
}

// Timer offer link ke pehle click se shuru hota hai, warna attempt create hone se.
function anchorMs(conv: any) {
  const at = conv.clicked_at ? new Date(conv.clicked_at).getTime() : new Date(conv.created_date).getTime();
  return Number.isFinite(at) ? at : Date.now();
}

function remainingSeconds(conv: any) {
  const elapsed = (Date.now() - anchorMs(conv)) / 1000;
  return Math.max(0, Math.ceil(REQUIRED_SECONDS - elapsed));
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
            seconds: REQUIRED_SECONDS,
            stage_seconds: STAGE_SECONDS,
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
        seconds: REQUIRED_SECONDS,
        stage_seconds: STAGE_SECONDS,
        cooldown_left: Math.max(0, Math.ceil(((lastEarned.get(o.id) || 0) + cooldownMs() - now) / 1000)),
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
      const waitMs = (last ? earnedAt(last) : 0) + cooldownMs() - Date.now();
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
          seconds: REQUIRED_SECONDS,
          stage_seconds: STAGE_SECONDS,
          remaining: remainingSeconds(pending),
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
        seconds: REQUIRED_SECONDS,
        stage_seconds: STAGE_SECONDS,
        remaining: REQUIRED_SECONDS,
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
      if (Date.now() - new Date(conv.created_date).getTime() > ATTEMPT_TTL_MS) {
        return Response.json({ error: 'expired' });
      }

      // Timer pehle click se shuru hota hai. Dobara click karne par timer reset nahi hota —
      // background stage jaisa chalta rehta hai; clicks sirf count ke liye hain.
      const clicks = (Number(conv.clicks) || 0) + 1;
      const clickedAt = conv.clicked_at || new Date().toISOString();
      await base44.asServiceRole.entities.EarnConversion.update(attemptId, { clicks, clicked_at: clickedAt });

      return Response.json({
        ok: true,
        clicks,
        clicked_at: clickedAt,
        stage_seconds: STAGE_SECONDS,
        total_seconds: REQUIRED_SECONDS,
        remaining: remainingSeconds({ ...conv, clicked_at: clickedAt }),
      });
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
      if (!conv.clicked_at || !Number.isFinite(new Date(conv.clicked_at).getTime())) {
        return Response.json({ error: 'not_started', wait: REQUIRED_SECONDS });
      }

      const offer = await base44.asServiceRole.entities.EarnOffer
        .get(conv.offer_id)
        .catch((e: any) => (e.status === 404 ? null : Promise.reject(e)));
      if (!offer || offer.enabled === false) return Response.json({ error: 'offer_unavailable' });

      const need = REQUIRED_SECONDS * 1000;
      const elapsed = Date.now() - new Date(conv.created_date).getTime();
      const waited = Date.now() - anchorMs(conv);
      if (waited < need) {
        return Response.json({ error: 'too_early', wait: Math.ceil((need - waited) / 1000) });
      }
      if (elapsed > ATTEMPT_TTL_MS) return Response.json({ error: 'expired' });

      const earnedPage = await base44.asServiceRole.entities.EarnConversion.filter(
        { device_id: device.device_id, offer_id: conv.offer_id, status: 'earned' },
        { sort: '-earned_at', limit: 1 }
      );
      const last = (earnedPage.items || [])[0];
      const waitMs = (last ? earnedAt(last) : 0) + cooldownMs() - Date.now();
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
        cooldown_seconds: Math.ceil(cooldownMs() / 1000),
      });
    }

    return Response.json({ error: 'unknown_action' }, { status: 400 });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getProfile } from '../../shared/referral.ts';

// Earn page: offers list, offer start (pending click attempt), claim (server side visit check).
// Rules:
//  - Har offer par user ko kam se kam offer.seconds time bitana hota hai (server timestamp se check).
//  - Ek offer ek user ke liye cooldown_minutes (default 60) tak locked rehta hai — dobara claim nahi.
//  - Provider S2S postback bhi chal sakta hai (earnPostback function).
const MAX_STARTS_PER_DAY = 60;
const ATTEMPT_TTL_MS = 3 * 60 * 60 * 1000; // attempt 3 ghante tak valid
const DEFAULT_COOLDOWN_MINUTES = 60;

function dwellSeconds(offer: any) {
  return Math.max(5, Math.min(180, Number(offer.security_seconds ?? offer.seconds) || 30));
}

function cooldownMs(offer: any) {
  const raw = Number(offer.cooldown_minutes);
  const minutes = Number.isFinite(raw) ? raw : DEFAULT_COOLDOWN_MINUTES;
  return Math.max(0, Math.min(24 * 60, minutes)) * 60 * 1000;
}

function earnedAt(conv: any) {
  const at = new Date(conv.earned_at || conv.updated_date || conv.created_date).getTime();
  return Number.isFinite(at) ? at : 0;
}

export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || 'list');
    const user = await base44.auth.me().catch((e: any) => (e.status === 401 ? null : Promise.reject(e)));

    if (action === 'list') {
      const page = await base44.asServiceRole.entities.EarnOffer.filter(
        { enabled: true },
        { sort: 'order', limit: 40 }
      );
      const rawOffers = page.items || [];

      if (!user) {
        return Response.json({ ok: true, logged_in: false, balance: 0, offers: [], history: [] });
      }

      const earnedPage = await base44.asServiceRole.entities.EarnConversion.filter(
        { user_id: user.id, status: 'earned' },
        { sort: '-earned_at', limit: 100 }
      );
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
      }));

      const profile = await getProfile(base44, user);
      const conv = await base44.asServiceRole.entities.EarnConversion.filter(
        { user_id: user.id },
        { sort: '-created_date', limit: 25 }
      );
      const history = (conv.items || []).map((c: any) => ({
        id: c.id,
        title: c.offer_title || 'Offer',
        credits: Number(c.credits) || 0,
        status: c.status || 'pending',
        date: c.earned_at || c.created_date,
      }));

      return Response.json({
        ok: true,
        logged_in: true,
        balance: Number(profile.balance) || 0,
        offers,
        history,
      });
    }

    if (!user) return Response.json({ error: 'login_required' }, { status: 401 });

    if (action === 'start') {
      const offerId = String(body.offer_id || '').trim();
      if (!offerId) return Response.json({ error: 'missing_offer' }, { status: 400 });

      const offer = await base44.asServiceRole.entities.EarnOffer
        .get(offerId)
        .catch((e: any) => (e.status === 404 ? null : Promise.reject(e)));
      if (!offer || offer.enabled === false) return Response.json({ error: 'offer_unavailable' }, { status: 404 });

      const url = String(offer.url || '');
      if (!/^https?:\/\//i.test(url)) return Response.json({ error: 'offer_unavailable' }, { status: 404 });

      // Link open counter — admin panel me har offer ke saamne dikhta hai
      const bump = async (patch: any) => {
        try {
          await base44.asServiceRole.entities.EarnOffer.update(offerId, patch);
        } catch (e) {
          // counter fail ho jaye to user ka flow na ruke
        }
      };

      // Ek offer ek user ke liye cooldown ke andar dobara nahi khulta.
      const earnedPage = await base44.asServiceRole.entities.EarnConversion.filter(
        { user_id: user.id, offer_id: offerId, status: 'earned' },
        { sort: '-earned_at', limit: 1 }
      );
      const last = (earnedPage.items || [])[0];
      const waitMs = (last ? earnedAt(last) : 0) + cooldownMs(offer) - Date.now();
      if (last && waitMs > 0) {
        return Response.json({ error: 'cooldown', wait: Math.ceil(waitMs / 1000) }, { status: 429 });
      }

      // Pehle se khula hua valid attempt ho to wahi wapas do (valid traffic, extra click nahi).
      const pendingPage = await base44.asServiceRole.entities.EarnConversion.filter(
        { user_id: user.id, offer_id: offerId, status: 'pending' },
        { sort: '-created_date', limit: 1 }
      );
      const pending = (pendingPage.items || [])[0];
      if (pending && Date.now() - new Date(pending.created_date).getTime() < ATTEMPT_TTL_MS) {
        await bump({ opens: (Number(offer.opens) || 0) + 1 });
        return Response.json({
          ok: true,
          url,
          attempt_id: pending.id,
          credits: Math.max(1, Number(pending.credits) || 1),
          seconds: dwellSeconds(offer),
        });
      }

      const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const starts = await base44.asServiceRole.entities.EarnConversion.count({
        user_id: user.id,
        created_date: { $gte: since },
      });
      if (starts >= MAX_STARTS_PER_DAY) return Response.json({ error: 'rate_limited' }, { status: 429 });

      const credits = Math.max(1, Number(offer.credits) || 1);
      const attempt = await base44.asServiceRole.entities.EarnConversion.create({
        user_id: user.id,
        user_email: user.email || '',
        offer_id: offerId,
        offer_title: offer.title || '',
        credits,
        status: 'pending',
        source: 'click_claim',
      });

      await bump({ opens: (Number(offer.opens) || 0) + 1 });

      return Response.json({
        ok: true,
        url,
        attempt_id: attempt.id,
        credits,
        seconds: dwellSeconds(offer),
      });
    }

    if (action === 'click') {
      // Offer ke andar actual click (naya tab) — yahi click count hota hai.
      const attemptId = String(body.attempt_id || '').trim();
      if (!attemptId) return Response.json({ error: 'nothing_to_click' }, { status: 400 });

      const conv = await base44.asServiceRole.entities.EarnConversion
        .get(attemptId)
        .catch((e: any) => (e.status === 404 ? null : Promise.reject(e)));
      if (!conv || conv.user_id !== user.id) return Response.json({ error: 'nothing_to_click' }, { status: 404 });
      if (conv.status !== 'pending') return Response.json({ error: 'already_claimed' }, { status: 409 });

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
      if (!attemptId) return Response.json({ error: 'nothing_to_claim' }, { status: 400 });

      const conv = await base44.asServiceRole.entities.EarnConversion
        .get(attemptId)
        .catch((e: any) => (e.status === 404 ? null : Promise.reject(e)));
      if (!conv || conv.user_id !== user.id) return Response.json({ error: 'nothing_to_claim' }, { status: 404 });
      if (conv.status === 'earned') return Response.json({ error: 'already_claimed' }, { status: 409 });
      if (conv.status !== 'pending') return Response.json({ error: 'nothing_to_claim' }, { status: 409 });

      const offer = await base44.asServiceRole.entities.EarnOffer
        .get(conv.offer_id)
        .catch((e: any) => (e.status === 404 ? null : Promise.reject(e)));
      if (!offer || offer.enabled === false) return Response.json({ error: 'offer_unavailable' }, { status: 404 });

      const need = dwellSeconds(offer) * 1000;
      const started = new Date(conv.created_date).getTime();
      const elapsed = Date.now() - started;
      if (elapsed < need) {
        return Response.json(
          { error: 'too_early', wait: Math.ceil((need - elapsed) / 1000) },
          { status: 400 }
        );
      }
      if (elapsed > ATTEMPT_TTL_MS) return Response.json({ error: 'expired' }, { status: 400 });

      // Step 2: offer ke upar kam se kam ek click record hona chahiye.
      if (!conv.clicked_at) return Response.json({ error: 'click_required' }, { status: 400 });

      // Cooldown: is offer ka credit pehle hi mil chuka ho to dobara nahi.
      const earnedPage = await base44.asServiceRole.entities.EarnConversion.filter(
        { user_id: user.id, offer_id: conv.offer_id, status: 'earned' },
        { sort: '-earned_at', limit: 1 }
      );
      const last = (earnedPage.items || [])[0];
      const waitMs = (last ? earnedAt(last) : 0) + cooldownMs(offer) - Date.now();
      if (last && waitMs > 0) {
        await base44.asServiceRole.entities.EarnConversion.update(attemptId, { status: 'rejected' });
        return Response.json({ error: 'cooldown', wait: Math.ceil(waitMs / 1000) }, { status: 429 });
      }

      const credits = Math.max(1, Number(conv.credits) || 1);
      const now = new Date().toISOString();
      await base44.asServiceRole.entities.EarnConversion.update(attemptId, {
        status: 'earned',
        earned_at: now,
        event_id: `click_${attemptId}`,
      });

      await base44.asServiceRole.entities.EarnOffer
        .update(conv.offer_id, { claimed: (Number(offer.claimed) || 0) + 1 })
        .catch(() => {});

      const profile = await getProfile(base44, user);
      const balance = (Number(profile.balance) || 0) + credits;
      await base44.asServiceRole.entities.ReferralProfile.update(profile.id, {
        balance,
        total_earned: (Number(profile.total_earned) || 0) + credits,
      });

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
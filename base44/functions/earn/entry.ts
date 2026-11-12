import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getProfile } from '../../shared/referral.ts';

// Earn page: offers list, offer start (pending click attempt), claim (timer + server check).
// Credit do tarah se milta hai:
//  1) click-claim: user link kholta hai, offer.seconds server par wait hota hai, phir claim.
//  2) provider postback (agar provider S2S support kare) — earnPostback function.
const MAX_STARTS_PER_DAY = 40;
const ATTEMPT_TTL_MS = 3 * 60 * 60 * 1000; // attempt 3 ghante tak valid

function dwellSeconds(offer: any) {
  return Math.max(5, Math.min(180, Number(offer.security_seconds ?? offer.seconds) || 30));
}

export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || 'list');

    if (action === 'list') {
      const page = await base44.asServiceRole.entities.EarnOffer.filter(
        { enabled: true },
        { sort: 'order', limit: 40 }
      );
      const offers = (page.items || []).map((o: any) => ({
        id: o.id,
        title: o.title || 'Offer',
        note: o.note || '',
        credits: Math.max(1, Number(o.credits) || 1),
        seconds: dwellSeconds(o),
      }));

      const user = await base44.auth.me().catch((e: any) => (e.status === 401 ? null : Promise.reject(e)));
      if (!user) {
        return Response.json({ ok: true, logged_in: false, balance: 0, offers, history: [] });
      }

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

    const user = await base44.auth.me().catch((e: any) => (e.status === 401 ? null : Promise.reject(e)));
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

      return Response.json({
        ok: true,
        url,
        attempt_id: attempt.id,
        credits,
        seconds: dwellSeconds(offer),
      });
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

      const credits = Math.max(1, Number(conv.credits) || 1);
      const now = new Date().toISOString();
      await base44.asServiceRole.entities.EarnConversion.update(attemptId, {
        status: 'earned',
        earned_at: now,
        event_id: `click_${attemptId}`,
      });

      const profile = await getProfile(base44, user);
      const balance = (Number(profile.balance) || 0) + credits;
      await base44.asServiceRole.entities.ReferralProfile.update(profile.id, {
        balance,
        total_earned: (Number(profile.total_earned) || 0) + credits,
      });

      return Response.json({ ok: true, credits, balance });
    }

    return Response.json({ error: 'unknown_action' }, { status: 400 });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
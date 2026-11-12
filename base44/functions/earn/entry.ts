import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getProfile } from '../../shared/referral.ts';

// Earn page: offers list, offer start (pending attempt), balance + history.
// Credit sirf provider ke postback se milta hai — click ya timer se nahi.
const MAX_STARTS_PER_DAY = 40;
const MAX_PENDING_PER_OFFER = 2;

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
        seconds: Math.max(5, Number(o.seconds) || 30),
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

      const pending = await base44.asServiceRole.entities.EarnConversion.count({
        user_id: user.id,
        offer_id: offerId,
        status: 'pending',
      });
      if (pending < MAX_PENDING_PER_OFFER) {
        await base44.asServiceRole.entities.EarnConversion.create({
          user_id: user.id,
          user_email: user.email || '',
          offer_id: offerId,
          offer_title: offer.title || '',
          credits: Math.max(1, Number(offer.credits) || 1),
          status: 'pending',
          source: 'earn_page',
        });
      }

      return Response.json({ ok: true, url, credits: Math.max(1, Number(offer.credits) || 1) });
    }

    return Response.json({ error: 'unknown_action' }, { status: 400 });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
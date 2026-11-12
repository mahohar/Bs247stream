import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getProfile } from '../../shared/referral.ts';

// Ad provider ka server-to-server postback — credit sirf yahan se milta hai.
// URL: /functions/earnPostback?offer=<offerId>&user=<userId>&key=<postbackKey>&event=<uniqueId>
export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const url = new URL(req.url);
    const body = await req.json().catch(() => ({}));

    const pick = (...keys: string[]) => {
      for (const k of keys) {
        const fromQuery = url.searchParams.get(k);
        const fromBody = body ? body[k] : '';
        const value = fromQuery != null && fromQuery !== '' ? fromQuery : fromBody;
        if (value != null && String(value).trim() !== '') return String(value).trim();
      }
      return '';
    };

    const offerId = pick('offer', 'offer_id');
    const userId = pick('user', 'user_id', 'sub', 'subid');
    const key = pick('key', 'secret');
    const eventId = pick('event', 'event_id', 'txn', 'txn_id', 'click', 'click_id');
    const status = pick('status').toLowerCase();

    if (!offerId || !userId || !key) return new Response('MISSING PARAMS', { status: 400 });
    if (!eventId) return new Response('MISSING EVENT', { status: 400 });

    const offer = await base44.asServiceRole.entities.EarnOffer
      .get(offerId)
      .catch((e: any) => (e.status === 404 ? null : Promise.reject(e)));
    if (!offer || offer.enabled === false) return new Response('UNKNOWN OFFER', { status: 404 });

    const expected = String(offer.postback_key || '');
    if (!expected || expected !== key) return new Response('BAD KEY', { status: 403 });

    const target = await base44.asServiceRole.entities.User
      .get(userId)
      .catch((e: any) => (e.status === 404 ? null : Promise.reject(e)));
    if (!target) return new Response('UNKNOWN USER', { status: 404 });

    // Idempotent — ek hi event id dobara aaye to dobara credit nahi
    const duplicate = await base44.asServiceRole.entities.EarnConversion.filter(
      { offer_id: offerId, event_id: eventId },
      { limit: 1 }
    );
    if ((duplicate.items || []).length) return new Response('OK', { status: 200 });

    const pending = await base44.asServiceRole.entities.EarnConversion.filter(
      { user_id: userId, offer_id: offerId, status: 'pending' },
      { sort: '-created_date', limit: 1 }
    );
    const pendingRecord = (pending.items || [])[0] || null;

    // Reversal / rejection — credit nahi, attempt reject ho jata hai
    if (['0', 'rejected', 'reject', 'reverse', 'reversed', 'chargeback', 'declined'].includes(status)) {
      if (pendingRecord) {
        await base44.asServiceRole.entities.EarnConversion.update(pendingRecord.id, {
          status: 'rejected',
          event_id: eventId,
          source: 'postback',
        });
      }
      return new Response('OK', { status: 200 });
    }

    const credits = Math.max(1, Math.min(50, Number(offer.credits) || 1));
    const record = {
      user_id: userId,
      user_email: target.email || '',
      offer_id: offerId,
      offer_title: offer.title || '',
      credits,
      status: 'earned',
      event_id: eventId,
      source: 'postback',
      earned_at: new Date().toISOString(),
    };

    if (pendingRecord) {
      await base44.asServiceRole.entities.EarnConversion.update(pendingRecord.id, record);
    } else {
      await base44.asServiceRole.entities.EarnConversion.create(record);
    }

    const profile = await getProfile(base44, target);
    await base44.asServiceRole.entities.ReferralProfile.update(profile.id, {
      balance: (Number(profile.balance) || 0) + credits,
      total_earned: (Number(profile.total_earned) || 0) + credits,
    });

    return new Response('OK', { status: 200 });
  } catch (error: any) {
    return new Response('ERROR ' + error.message, { status: 500 });
  }
}
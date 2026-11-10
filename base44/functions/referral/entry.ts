import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getProfile, joinReferral, referralSettings, aliasFor } from '../../shared/referral.ts';

// Referral: apna code/stats, referral join, aur free-unlock credit se unlock
export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e: any) => (e.status === 401 ? null : Promise.reject(e)));
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || 'me');
    const settings = await referralSettings(base44);

    if (action === 'me') {
      if (!user) {
        return Response.json({
          logged_in: false,
          enabled: settings.enabled,
          reward_amount: settings.amount,
          app_url: settings.appUrl,
        });
      }
      const profile = await getProfile(base44, user);
      const [asReferrer, asReferred] = await Promise.all([
        base44.asServiceRole.entities.AppReferral.filter(
          { referrer_user_id: user.id },
          { sort: '-created_date', limit: 20 }
        ),
        base44.asServiceRole.entities.AppReferral.filter({ referred_user_id: user.id }, { limit: 1 }),
      ]);
      const referred = (asReferred.items || [])[0];
      return Response.json({
        logged_in: true,
        enabled: settings.enabled,
        reward_amount: settings.amount,
        app_url: settings.appUrl,
        code: profile.code,
        balance: profile.balance || 0,
        completed: profile.completed || 0,
        invited: profile.invited || 0,
        total_earned: profile.total_earned || 0,
        referred_by_status: referred ? referred.status : '',
        referrals: (asReferrer.items || []).map((r: any) => ({ status: r.status, date: r.created_date })),
      });
    }

    if (action === 'join') {
      if (!user) return Response.json({ error: 'login_required' }, { status: 401 });
      const result = await joinReferral(base44, user, body.code);
      return Response.json(result);
    }

    if (action === 'claim') {
      if (!user) return Response.json({ error: 'login_required' }, { status: 401 });
      const token = String(body.token || '').trim();
      if (!token) return Response.json({ error: 'missing_token' }, { status: 400 });

      const page = await base44.asServiceRole.entities.UnlockRequest.filter({ token }, { limit: 1 });
      const ur = page.items[0];
      if (!ur) return Response.json({ error: 'invalid_token' }, { status: 404 });
      if (ur.unlocked) return Response.json({ ok: true, already: true, unlocked: true });
      if (new Date(ur.expires_at) < new Date()) return Response.json({ error: 'expired' }, { status: 400 });

      const profile = await getProfile(base44, user);
      if ((profile.balance || 0) < 1) return Response.json({ error: 'no_credits' }, { status: 400 });

      const balance = (profile.balance || 0) - 1;
      await base44.asServiceRole.entities.ReferralProfile.update(profile.id, { balance });
      await base44.asServiceRole.entities.UnlockRequest.update(ur.id, {
        stage: 2,
        unlocked: true,
        stage2_at: ur.stage2_at || new Date().toISOString(),
      });
      return Response.json({ ok: true, unlocked: true, balance });
    }

    if (action === 'activity') {
      if (!user) return Response.json({ error: 'login_required' }, { status: 401 });
      const profile = await getProfile(base44, user);
      const page = await base44.asServiceRole.entities.AppReferral.filter(
        { referrer_user_id: user.id, status: 'completed' },
        { sort: '-completed_at', limit: 50 }
      );
      const items = (page.items || []).map((r: any) => ({
        id: r.id,
        alias: aliasFor(r.id),
        amount: Number(r.reward_amount) || settings.amount,
        date: r.completed_at || r.updated_date || r.created_date,
      }));
      return Response.json({
        ok: true,
        completed: profile.completed || 0,
        balance: profile.balance || 0,
        items,
      });
    }

    return Response.json({ error: 'unknown_action' }, { status: 400 });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getSettings, getSettingsById } from '../../shared/telegram.ts';
import { getShortlinkConfig, stageTimer, clicksOf } from '../../shared/shortlink.ts';
import { completeReferral } from '../../shared/referral.ts';

// Stage complete karta hai — server hi timer aur clicks verify karta hai
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json().catch(() => ({}));
    const token = String(body.token || "").trim();
    if (!token) return Response.json({ error: 'missing_token' }, { status: 400 });

    const page = await base44.asServiceRole.entities.UnlockRequest.filter({ token }, { limit: 1 });
    const ur = page.items[0];
    if (!ur) return Response.json({ error: 'invalid_token' }, { status: 404 });

    const settings = ur.settings_id ? await getSettingsById(base44, ur.settings_id) : await getSettings(base44);
    if (!settings) return Response.json({ error: 'not_configured' }, { status: 400 });

    if (ur.unlocked) {
      return Response.json({ ok: true, already: true, stage: 2, unlocked: true, bot_username: settings.bot_username || "" });
    }
    if (new Date(ur.expires_at) < new Date()) {
      return Response.json({ error: 'expired' }, { status: 400 });
    }

    const cfg = await getShortlinkConfig(base44, settings);
    const done = Math.min(2, Math.max(0, Number(ur.stage) || 0));
    const requested = body.stage == null ? done + 1 : Number(body.stage);
    if (![1, 2].includes(requested) || requested !== done + 1) {
      return Response.json({ error: 'wrong_stage', expected_stage: done + 1 }, { status: 400 });
    }

    const links = requested === 1 ? cfg.stage1_links : cfg.stage2_links;
    const seconds = requested === 1 ? cfg.stage1_seconds : cfg.stage2_seconds;
    const startedAt = requested === 1 ? ur.stage1_at : ur.stage2_at;
    const verifyAt = requested === 1 ? ur.stage1_verify_at : ur.stage2_verify_at;
    const clicked = clicksOf(requested === 1 ? ur.stage1_clicks : ur.stage2_clicks);

    if (links.length) {
      if (!startedAt) {
        return Response.json({ error: 'open_ad' }, { status: 400 });
      }
      const missing = links.map((_, i) => i).filter((i) => !clicked.includes(i));
      if (missing.length) {
        return Response.json({ error: 'links_pending', missing, remaining_seconds: 0 }, { status: 400 });
      }
    }

    // Confirm (doosri) visit ke baad hi background timer shuru hota hai
    if (links.length && !verifyAt) {
      return Response.json({ error: 'confirm_pending' }, { status: 400 });
    }

    const timer = stageTimer(verifyAt || startedAt, seconds, ur.created_date);
    if (timer.remaining > 0) {
      // Background verify abhi chal raha hai — remaining seconds client ko nahi bhejte
      return Response.json({ error: 'wait' }, { status: 400 });
    }

    if (requested === 1) {
      await base44.asServiceRole.entities.UnlockRequest.update(ur.id, {
        stage: 1,
        stage1_at: startedAt || new Date().toISOString(),
      });
      return Response.json({ ok: true, stage: 1, next_stage: 2, unlocked: false });
    }

    await base44.asServiceRole.entities.UnlockRequest.update(ur.id, {
      stage: 2,
      unlocked: true,
      stage2_at: startedAt || new Date().toISOString(),
    });

    // Referral reward — pehla unlock complete hone par referrer ko credit (ek hi baar)
    let referralReward = 0;
    try {
      const me = await base44.auth.me().catch(() => null);
      const reward = await completeReferral(base44, me, token);
      if (reward.completed) referralReward = reward.amount || 0;
    } catch (e) {}

    return Response.json({
      ok: true,
      stage: 2,
      unlocked: true,
      bot_username: settings.bot_username || "",
      referral_reward: referralReward,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
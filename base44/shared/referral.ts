// Referral program — reward sirf tab milta hai jab referred user apna pehla unlock complete kare.

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function normalizeCode(value: unknown) {
  return String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
}

// Referred friends ko anonymous label — asli naam/email kabhi expose nahi hota
const ALIAS_ONE = ['Quick', 'Silent', 'Bright', 'Clever', 'Swift', 'Brave', 'Lucky', 'Calm', 'Bold', 'Misty'];
const ALIAS_TWO = ['Falcon', 'Otter', 'Panda', 'Tiger', 'Comet', 'Willow', 'Raven', 'Koala', 'Fox', 'Heron'];

export function aliasFor(seed: unknown) {
  const text = String(seed || '');
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  const one = ALIAS_ONE[hash % ALIAS_ONE.length];
  const two = ALIAS_TWO[(hash >>> 4) % ALIAS_TWO.length];
  const num = ((hash >>> 8) % 900) + 100;
  return `${one} ${two} ${num}`;
}

function makeCode() {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let out = '';
  for (const b of bytes) out += CODE_ALPHABET[b % CODE_ALPHABET.length];
  return out;
}

export async function referralSettings(base44: any) {
  let cfg: any = null;
  try {
    const page = await base44.asServiceRole.entities.ShortlinkConfig.filter({ singleton: true }, { limit: 1 });
    cfg = page.items[0] || null;
  } catch {
    cfg = null;
  }
  const rawUrl = String((cfg && cfg.android_app_url) || '').trim();
  const appUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : '';
  return {
    enabled: !cfg || cfg.referral_enabled !== false,
    amount: Math.max(1, Math.min(20, Number(cfg && cfg.referral_rewards) || 1)),
    type: 'free_unlock',
    appUrl,
  };
}

export async function getProfile(base44: any, user: any) {
  const page = await base44.asServiceRole.entities.ReferralProfile.filter({ user_id: user.id }, { limit: 1 });
  const found = page.items[0];
  if (found) return found;

  for (let attempt = 0; attempt < 4; attempt++) {
    const code = makeCode();
    const taken = await base44.asServiceRole.entities.ReferralProfile.filter({ code }, { limit: 1 });
    if (taken.items.length) continue;
    return base44.asServiceRole.entities.ReferralProfile.create({
      user_id: user.id,
      email: user.email || '',
      code,
      invited: 0,
      completed: 0,
      balance: 0,
      total_earned: 0,
    });
  }
  return base44.asServiceRole.entities.ReferralProfile.create({
    user_id: user.id,
    email: user.email || '',
    code: makeCode() + makeCode().slice(0, 3),
    invited: 0,
    completed: 0,
    balance: 0,
    total_earned: 0,
  });
}

export async function joinReferral(base44: any, user: any, rawCode: unknown) {
  const code = normalizeCode(rawCode);
  if (code.length < 4) return { status: 'invalid' };

  const settings = await referralSettings(base44);
  if (!settings.enabled) return { status: 'disabled' };

  const page = await base44.asServiceRole.entities.ReferralProfile.filter({ code }, { limit: 1 });
  const referrer = page.items[0];
  if (!referrer) return { status: 'invalid' };
  if (referrer.user_id === user.id) return { status: 'self' };

  const existing = await base44.asServiceRole.entities.AppReferral.filter(
    { referred_user_id: user.id },
    { limit: 1 }
  );
  if (existing.items.length) return { status: 'already' };

  await base44.asServiceRole.entities.AppReferral.create({
    referrer_user_id: referrer.user_id,
    referrer_code: referrer.code,
    referrer_email: referrer.email || '',
    referred_user_id: user.id,
    referred_email: user.email || '',
    status: 'pending',
    reward_type: settings.type,
    reward_amount: settings.amount,
  });
  await base44.asServiceRole.entities.ReferralProfile.update(referrer.id, {
    invited: (referrer.invited || 0) + 1,
  });
  return { status: 'joined' };
}

// Pehla unlock complete hone par hi referrer ko credit milta hai — ek hi baar
export async function completeReferral(base44: any, user: any, unlockToken = '') {
  if (!user || !user.id) return { completed: false };
  const page = await base44.asServiceRole.entities.AppReferral.filter(
    { referred_user_id: user.id, status: 'pending' },
    { limit: 1 }
  );
  const ref = page.items[0];
  if (!ref) return { completed: false };

  const settings = await referralSettings(base44);
  const amount = Math.max(1, Math.min(20, Number(ref.reward_amount) || settings.amount));

  await base44.asServiceRole.entities.AppReferral.update(ref.id, {
    status: 'completed',
    completed_at: new Date().toISOString(),
    reward_amount: amount,
    unlock_token: unlockToken || '',
  });

  const referrerPage = await base44.asServiceRole.entities.ReferralProfile.filter(
    { user_id: ref.referrer_user_id },
    { limit: 1 }
  );
  const profile = referrerPage.items[0];
  if (profile) {
    await base44.asServiceRole.entities.ReferralProfile.update(profile.id, {
      balance: (profile.balance || 0) + amount,
      completed: (profile.completed || 0) + 1,
      total_earned: (profile.total_earned || 0) + amount,
    });
  }
  return { completed: true, amount };
}
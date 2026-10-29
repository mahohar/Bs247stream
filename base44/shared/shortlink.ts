// Unlock ke do stage ki links + timers (admin panel se configure hoti hain)

// Background timer ka minimum — ad khulne ke baad itne second tak unlock nahi hoga
export const UNLOCK_MIN_SECONDS = 40;
// Front (screen par dikhne wala) timer — pura hone par "verify nahi hua" message
export const FRONT_VERIFY_SECONDS = 15;
// Ad link kholne ke baad itne second tak ad page par rukna hai
export const AD_PROMPT_SECONDS = 20;

export function parseLinks(raw) {
  const list = Array.isArray(raw) ? raw : [];
  return list
    .map((l, i) => {
      if (typeof l === "string") {
        const idx = l.indexOf("::");
        const url = (idx === -1 ? l : l.slice(idx + 2)).trim();
        const label = idx === -1 ? "" : l.slice(0, idx).trim();
        return { label: label || `Sponsor link ${i + 1}`, url };
      }
      if (l && typeof l === "object") {
        return {
          label: String(l.label || `Sponsor link ${i + 1}`).trim(),
          url: String(l.url || "").trim(),
        };
      }
      return null;
    })
    .filter((l) => l && /^https?:\/\//i.test(l.url))
    .slice(0, 10);
}

export async function getShortlinkConfig(base44, settings) {
  let cfg = null;
  try {
    const page = await base44.asServiceRole.entities.ShortlinkConfig.filter({ singleton: true }, { limit: 1 });
    cfg = page.items[0] || null;
  } catch (e) {
    cfg = null;
  }

  let stage1 = parseLinks(cfg && cfg.stage1_links);
  let stage2 = parseLinks(cfg && cfg.stage2_links);

  // Purani single-list setting fallback: pehli link stage 1, dusri stage 2
  const legacy = parseLinks(settings && settings.ad_links);
  if (!stage1.length && !stage2.length && legacy.length) {
    stage1 = [legacy[0]];
    stage2 = [legacy[1] || legacy[0]];
  }

  const baseSeconds = settings && settings.unlock_seconds != null ? Number(settings.unlock_seconds) : 60;
  const num = (v, fallback) => (v == null || isNaN(Number(v)) ? fallback : Math.max(0, Math.min(600, Number(v))));

  const s1 = cfg && cfg.stage1_seconds != null ? num(cfg.stage1_seconds, baseSeconds) : num(baseSeconds, 60);
  const s2 = cfg && cfg.stage2_seconds != null ? num(cfg.stage2_seconds, baseSeconds) : num(baseSeconds, 60);

  return {
    stage1_links: stage1,
    stage2_links: stage2,
    // Background verify timer — isse pehle unlock kabhi nahi hota
    stage1_seconds: Math.max(UNLOCK_MIN_SECONDS, s1),
    stage2_seconds: Math.max(UNLOCK_MIN_SECONDS, s2),
  };
}

// Stage timer: ad kholne ke baad hi start hota hai
export function stageTimer(startedAt, seconds, fallbackStart) {
  const total = Math.max(0, Number(seconds) || 0);
  const start = startedAt || fallbackStart;
  if (!start) return { started: false, remaining: total };
  const elapsed = Math.floor((Date.now() - new Date(start).getTime()) / 1000);
  return { started: !!startedAt, remaining: Math.max(0, total - elapsed) };
}

export function clicksOf(value) {
  return Array.isArray(value) ? value.filter((i) => Number.isInteger(i)).slice(0, 50) : [];
}
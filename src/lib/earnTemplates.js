// Admin panel ke offer templates — ek tap se form bhar jata hai, phir bas Adsterra link paste karna hai.
export const EARN_TEMPLATES = [
  {
    id: "quick",
    label: "Quick click",
    hint: "1 credit · 30s visit · 1h lock",
    values: {
      title: "Quick click offer",
      note: "Open the link, click the ad inside it, then claim your credit.",
      credits: 1,
      seconds: 30,
      cooldown_minutes: 60,
    },
  },
  {
    id: "standard",
    label: "Standard 60s",
    hint: "1 credit · 60s visit · 1h lock",
    values: {
      title: "Open the sponsor link",
      note: "Open the link, click the ad inside it, keep it open, then claim.",
      credits: 1,
      seconds: 60,
      cooldown_minutes: 60,
    },
  },
  {
    id: "double",
    label: "High value",
    hint: "2 credits · 90s visit · 2h lock",
    values: {
      title: "Watch the sponsor page",
      note: "Higher reward — read the sponsor page fully and click once inside it.",
      credits: 2,
      seconds: 90,
      cooldown_minutes: 120,
    },
  },
  {
    id: "install",
    label: "App install",
    hint: "3 credits · 120s visit · 24h lock",
    values: {
      title: "Install & open the app",
      note: "Install the app from the link, open it once, then come back and claim.",
      credits: 3,
      seconds: 120,
      cooldown_minutes: 1440,
    },
  },
  {
    id: "survey",
    label: "Survey / CPA",
    hint: "2 credits · 90s visit · 24h lock",
    values: {
      title: "Complete the sponsor offer",
      note: "Fill the short sponsor form on the opened page, then claim.",
      credits: 2,
      seconds: 90,
      cooldown_minutes: 1440,
    },
  },
  {
    id: "daily",
    label: "Daily bonus",
    hint: "3 credits · 120s visit · 12h lock",
    values: {
      title: "Daily sponsor bonus",
      note: "One bonus claim per offer — open the page, click inside it, then claim.",
      credits: 3,
      seconds: 120,
      cooldown_minutes: 720,
    },
  },
];

export const DEFAULT_TEMPLATE_ID = "standard";
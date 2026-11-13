// API keys ka ek hi jagah se read — pehle server env (Secrets page), warna
// admin panel se saved AppSecret record. Isse key badalne par redeploy nahi karna padta.
export async function storedSecret(base44: any, name: string): Promise<string> {
  if (!name) return '';
  try {
    const page = await base44.asServiceRole.entities.AppSecret.filter({ name }, { limit: 1 });
    const value = page?.items?.[0]?.value;
    return typeof value === 'string' ? value.trim() : '';
  } catch (e) {
    return '';
  }
}
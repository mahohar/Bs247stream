import { createClient } from '@base44/sdk';
import { appParams } from '@/lib/app-params';

const { appId, token, functionsVersion, appBaseUrl } = appParams;

export const base44 = createClient({
  appId,
  token,
  functionsVersion,
  // Same-origin SDK and auth requests: Base44 serves /api in preview;
  // vercel.json forwards /api to the published backend on Vercel.
  serverUrl: '',
  appBaseUrl
});
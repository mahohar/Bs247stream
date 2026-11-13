import { getAccessToken } from '@base44/sdk';

const isNode = typeof window === 'undefined';

// Vercel par build karte waqt env variables na ho to bhi site chale —
// ye dono values public identifiers hain (browser bundle me already hoti hain),
// koi secret nahi. Env variable milta hai to wahi use hota hai.
const DEFAULT_APP_ID = '6adcf6f9060335d3af83a6b6';
const DEFAULT_APP_BASE_URL = 'https://telefilter.base44.app';
const DEFAULT_FUNCTIONS_VERSION = 'prod';

const isClearAccessTokenRequested = () =>
	!isNode && new URLSearchParams(window.location.search).get("clear_access_token") === 'true';

const clearStoredAccessToken = () => {
	window.localStorage.removeItem('base44_access_token');
	window.localStorage.removeItem('token');
}

const pick = (value, fallback) => {
  const v = typeof value === 'string' ? value.trim() : '';
  return v || fallback;
};

const getAppParams = () => {
	if (isClearAccessTokenRequested()) {
		clearStoredAccessToken();
	}
	return {
		appId: pick(import.meta.env.VITE_BASE44_APP_ID, DEFAULT_APP_ID),
		token: getAccessToken(),
		functionsVersion: (!isNode && new URLSearchParams(window.location.search).get("functions_version")?.trim()) || pick(import.meta.env.VITE_BASE44_FUNCTIONS_VERSION, DEFAULT_FUNCTIONS_VERSION),
		appBaseUrl: pick(import.meta.env.VITE_BASE44_APP_BASE_URL, DEFAULT_APP_BASE_URL),
		// Admin > Deployment tab me dikhane ke liye — env se aaya ya built-in default
		fromEnv: {
			appId: !!pick(import.meta.env.VITE_BASE44_APP_ID, ''),
			appBaseUrl: !!pick(import.meta.env.VITE_BASE44_APP_BASE_URL, ''),
		},
	}
}


export const appParams = {
	...getAppParams()
}
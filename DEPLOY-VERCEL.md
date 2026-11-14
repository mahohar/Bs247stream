# Deploy Bs247 on Vercel without environment variables

This repository serves the React website on Vercel and keeps the **existing Base44 backend** for data, authentication, Telegram, credits and search. It is not a standalone backend migration.

## Deploy

1. Make sure the latest changes are in [the connected repository](https://github.com/mahohar/Bs247stream).
2. For an existing Vercel project, deploy the latest commit of that repository. For a new project, [Deploy to Vercel](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fmahohar%2FBs247stream&project-name=bs247stream&repository-name=bs247stream).
3. Use the repository root. Keep the configured Vite build (`npm run build`) and output (`dist`).
4. **Leave Vercel environment variables empty.** No GitHub Actions secrets or new API-key entry is required.

The deploy button still requires signing in to Vercel and approving the repository import. A private repository requires GitHub access. It does not embed credentials.

## What was corrected

The SDK intentionally uses same-origin `/api` requests. The previous Vercel configuration sent those requests to `index.html`, so the website received HTML or a 404 instead of backend data. Setting only an app base URL did not fix that.

The routing configuration now handles these paths in order:

| Request | Destination |
| --- | --- |
| `/api/:path*` | `https://telefilter.base44.app/api/:path*` |
| `/functions/:path*` | `https://telefilter.base44.app/functions/:path*` |
| Website routes such as `/files`, `/earn` and `/admin` | The React application |

Query parameters and request methods pass through to the backend. API responses are marked non-cacheable. Static assets, robots and sitemap remain static files. HTML clean-URL conversion is not enabled, so the SPA fallback can use `index.html` directly.

## Credentials and data

- Public app ID: `6adcf6f9060335d3af83a6b6`. This is an identifier, not a secret.
- Published backend: `https://telefilter.base44.app`.
- The existing `TMDB_API_KEY` stays in Base44's server-side Secrets. The browser only receives movie data, never the key.
- Existing bot and bridge configuration stays on the backend. No copying or re-entry is required solely to host the frontend on Vercel.
- The custom API Keys panel and its database-secret lookup are removed from the active flow. Existing stored records are not deleted.
- Do not commit API keys, bot tokens, passwords or `.env` files. GitHub Actions secrets are separate from repository files and are not automatically available to a direct Vercel import.

Keep the Base44 backend published and available. Telegram webhooks and workflows stay there; Vercel does not run the code under `base44/functions` as Vercel functions. Backend changes must be published using the **Publish button at the top of the Base44 editor**.

## Admin access

Open `/admin` on the Vercel website and sign in using an existing app administrator account. Regular visitors remain anonymous. The same database and permissions apply on both hosts.

## Troubleshooting

- API requests return HTML: the deployed commit is missing the API rewrites, or Vercel's project root does not contain `vercel.json`.
- A website deep link returns 404: deploy the latest routing configuration rather than only uploading the build folder.
- A specific API returns an error after routing is fixed: inspect that backend operation; adding frontend secrets is not a fix.
- A private repository cannot be imported with the deploy link: import it through the existing connected GitHub account.

A successful local build checks the frontend bundle. It does not prove that every upstream streaming source is available or that a Vercel deployment not yet updated is healthy.

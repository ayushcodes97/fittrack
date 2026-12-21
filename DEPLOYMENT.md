# FITTRACK Deployment Guide

## Architecture

- **Frontend:** React 19 + Vite 8 SPA, built to `dist/`. Deployed on Vercel.
- **Backend:** Express 4 API in `server/`.
  - On Vercel, `api/index.js` runs the same Express app as a serverless function, and `/api/*` is rewritten to it. The frontend calls `/api/*` same-origin, so no `VITE_API_URL` is needed for the default deployment.
  - `server/index.js` still runs as a normal Node server locally and can be hosted separately (Render blueprint included in `render.yaml`).
- **Database:** No runtime database is required. User data persists in browser `localStorage` under `fittrack-database-v2`.
- **Auth:** Local-only profile; no account or login is required. The Supabase client in `src/services/supabase.ts` and SQL migration are optional scaffolding and are not used at runtime.
- **Secrets:** `GEMINI_API_KEY` is server-side only. Set it in Vercel (or the separate Node host), never in a `VITE_*` variable or Git.

## 1. Deploy on Vercel (frontend + API)

1. Import `ayushcodes97/fittrack` into Vercel.
2. Framework preset: **Vite**.
   - Install command: `npm install && npm --prefix server install` (installs the API dependencies too)
   - Build command: `npm run build`
   - Output directory: `dist`
   - Root directory: repository root
3. Production environment variables:
   - `GEMINI_API_KEY` — Gemini API key used by the serverless API for photo/name scanning. Without it, barcode lookup and local food search still work.
   - `CORS_ORIGIN` — comma-separated allowed origins, e.g. `https://fittrack-seven-ecru.vercel.app,https://fittrack-ashh-5ee0.vercel.app,https://fittrack-git-master-ashh-5ee0.vercel.app`. When empty, the API allows any origin (convenient for previews/local development).
   - `VITE_API_URL` — leave unset when the API is served from the same Vercel project (relative `/api/*` calls). Set it only if the API is deployed on another host.
4. `vercel.json` defines:
   - `/api/*` rewrite to `api/index.js`, preserving the request path for Express.
   - `api/index.js` function with `maxDuration: 60` seconds.
   - SPA fallback rewrites for `/diary`, `/scan`, `/water`, `/profile`, etc.
   - Cache headers for `/assets` (immutable), `/sw.js` and `/registerSW.js` (no-cache), `/manifest.webmanifest` (no-cache), `/index.html` (no-cache), and `/api/*` (`no-store`).
5. Deploy and verify:
   - `GET https://<your-app>.vercel.app/api/scan/status` returns `{"ok":true,"aiConfigured":true}` when `GEMINI_API_KEY` is set.
   - `GET https://<your-app>.vercel.app/api/barcode/3017620422003` returns Nutella nutrition data.
   - `POST https://<your-app>.vercel.app/api/scan` with `{"name":"paneer"}` returns a verified food result.

> Vercel Functions have a request body limit (about 4.5 MB) and a 60-second execution limit here. Very large photos may need to be resized or the API hosted on a separate Node host. Never put the Gemini key in the frontend.

## 2. Optional: deploy the API separately (Render)

Use this if you want the API on a host without Vercel's request body limit.

1. In Render: **New → Blueprint**, connect the repo, and apply `render.yaml` (service `fittrack-api`, root directory `server`).
   - Or create a Web Service manually: root directory `server`, build command `npm install`, start command `npm start`, health check `/health`.
2. Set Render environment variables:
   - `GEMINI_API_KEY` — server-side Gemini key.
   - `CORS_ORIGIN` — comma-separated allowed frontend origins (e.g. `https://fittrack-seven-ecru.vercel.app`).
   - `NODE_VERSION=22` (already set by the blueprint).
3. Verify `https://<your-api>.onrender.com/health` returns `{"ok":true,...}` and `/api/scan/status` returns `aiConfigured: true`.
4. Set `VITE_API_URL=https://<your-api>.onrender.com` (no trailing slash) in Vercel for Production/Preview/Development and redeploy the frontend.

> Render free services sleep after inactivity; the first request after sleep may take a few seconds. Core diary/workout tracking works without the API.

## 3. Local development

```bash
npm install
npm --prefix server install
cp .env.example .env                 # optional: leave VITE_API_URL empty
cp server/.env.example server/.env   # then set GEMINI_API_KEY in server/.env
npm --prefix server start            # API on http://localhost:3001
npm run dev                          # Vite proxies /api to localhost:3001
```

Barcode lookup and local food search work without `GEMINI_API_KEY`; AI photo/name scanning stays unavailable until the key is set.

## 4. Install as a PWA on Android

1. Open the deployed HTTPS Vercel URL in Chrome on Android.
2. Wait for the page to finish loading, then use Chrome menu **Add to Home screen / Install app**.
3. Launch from the home screen; it opens in standalone mode as **FITTRACK** using the existing logo icons.
4. Requirements already configured via `vite-plugin-pwa` in `vite.config.ts`: generated `manifest.webmanifest` with FITTRACK branding, icons, `display: standalone`, `start_url: /`, `scope: /`; generated `sw.js` registered from `src/main.tsx`; precached app shell and static assets; SPA navigation fallback to `/index.html` (API requests excluded); automatic cache cleanup and update reload on new deployments. API responses, auth tokens, and user data are never cached by the service worker.
5. Local production check: run `npm run build` and `npm run preview`, then open the preview URL and verify the service worker is active in DevTools → Application → Service Workers. Take the network offline and reload to confirm the installed app still opens the FITTRACK shell.

## 5. GitHub push workflow

```bash
git status --short
git diff --check
git add <changed and new files>
git commit -m "Describe the fix"
git push origin master
```

Never commit `.env`, `server/.env`, `.vercel/`, `.env.local`, `node_modules/`, `dist/`, or unrelated local folders. Only `.env.example` and `server/.env.example` belong in Git.

## 6. Environment variables

| Location | Variable | Required | Purpose |
| :--- | :--- | :--- | :--- |
| Vercel (Production) | `GEMINI_API_KEY` | Required for AI scanning | Server-side Gemini key for `api/index.js` |
| Vercel (Production) | `CORS_ORIGIN` | Recommended | Comma-separated allowed browser origins |
| Vercel (frontend) | `VITE_API_URL` | Optional | Only for a separately hosted API; leave empty for same-project `/api` |
| Vercel (frontend) | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Optional | Future Supabase scaffolding; not used at runtime |
| Render (API) | `GEMINI_API_KEY` | Required for AI scanning | Server-side Gemini key |
| Render (API) | `CORS_ORIGIN` | Recommended | Comma-separated allowed frontend origins |
| Render (API) | `PORT` | Provided by host | API listening port |
| Local API (`server/.env`) | `GEMINI_API_KEY`, `CORS_ORIGIN`, `PORT` | Optional | Local Express server configuration |

# FITTRACK Deployment Guide

## Architecture

- **Frontend:** React 19 + Vite 8 SPA, built to `dist/`. Deploys to Vercel.
- **Backend:** Optional Express 4 API in `server/`. Deploys separately (Render blueprint included in `render.yaml`).
- **Database:** No runtime database is required. User data persists in browser `localStorage` under `fittrack-database-v2`.
- **Auth:** Local-only profile; no account or login is required. The Supabase client in `src/services/supabase.ts` and SQL migration are optional scaffolding and are not used at runtime.
- **Secrets:** `GEMINI_API_KEY` belongs only in the API host environment (never in a `VITE_*` variable or Git).

## 1. Deploy the API (Render)

The Express server cannot run as-is on Vercel static hosting; it needs a Node host. Render's free web service works for this API.

1. Push the repository to GitHub.
2. In Render: **New → Blueprint**, connect the repo, and apply `render.yaml` (service `fittrack-api`, root directory `server`).
   - Or create a Web Service manually: root directory `server`, build command `npm install`, start command `npm start`, health check `/health`.
3. Set environment variables in Render:
   - `GEMINI_API_KEY` — your Gemini API key (required for photo/name scanning; barcode and local food search work without it).
   - `CORS_ORIGIN` — your Vercel production URL, e.g. `https://your-app.vercel.app` (comma-separate preview URLs if needed).
   - `NODE_VERSION=22` (already set by the blueprint).
4. Deploy and verify:
   - `https://<your-api>.onrender.com/health` returns `{"ok":true,...}`
   - `https://<your-api>.onrender.com/api/scan/status` returns `aiConfigured: true` when the key is set.

> Render free services sleep after inactivity; the first request after sleep may take a few seconds. Core diary/workout tracking works without the API, even if it is sleeping or unavailable.

## 2. Deploy the Frontend (Vercel)

1. In Vercel: **Add New → Project**, import `ayushcodes97/fittrack`.
2. Framework preset: **Vite**. Confirm:
   - Install command: `npm install`
   - Build command: `npm run build`
   - Output directory: `dist`
   - Root directory: repository root
3. Add environment variable (Production, Preview, and Development as needed):
   - `VITE_API_URL` = `https://<your-api>.onrender.com` (no trailing slash)
4. Deploy. `vercel.json` configures SPA rewrites for routes such as `/diary`, `/scan`, `/workout`, `/progress`, and `/settings`, plus cache headers for `/assets`, `/sw.js`, and `/manifest.webmanifest`.
5. Verify:
   - Open `https://your-app.vercel.app` and refresh a deep route such as `/settings/appearance`.
   - Check `/manifest.webmanifest` and `/sw.js` return 200.
   - On the Barcode page, look up `3017620422003` to confirm the frontend can reach the API.

## 3. Install as a PWA on Android

1. Open the deployed **HTTPS** Vercel URL in Chrome on Android.
2. Wait for the page to finish loading, then use Chrome menu **Add to Home screen / Install app** (or the install icon in the address bar).
3. Launch from the home screen; it opens in standalone mode as **FITTRACK** using the existing logo icons.
4. Requirements already configured: `manifest.webmanifest`, 192×192 and 512×512 icons, 512×512 maskable icon, `display: standalone`, `start_url: /`, `scope: /`, service worker registration in production, and an offline fallback page.

## 4. GitHub Upload Steps (when approved)

```bash
git status --short
git diff --check
git add <changed and new deployment files>
git commit -m "Prepare FITTRACK for Vercel deployment and PWA install"
git push origin master
```

Do not add `.env`, `server/.env`, `.vercel/`, `node_modules/`, `dist/`, or unrelated local folders. Only `.env.example` and `server/.env.example` belong in Git.

## 5. Required Environment Variables

| Location | Variable | Required | Purpose |
| :--- | :--- | :--- | :--- |
| Vercel (frontend) | `VITE_API_URL` | Required for scan/barcode API | Base URL of the deployed Express API |
| Vercel (frontend) | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Optional | Future Supabase scaffolding; not used at runtime |
| Render (API) | `GEMINI_API_KEY` | Optional (required for AI photo/name scanning) | Server-side Gemini key |
| Render (API) | `CORS_ORIGIN` | Recommended in production | Comma-separated allowed frontend origins |
| Render (API) | `PORT` | Provided by host | API listening port |
| Local frontend | `VITE_API_URL` | Optional | Leave empty to use the Vite `/api` proxy on port 3001 |
| Local API (`server/.env`) | `GEMINI_API_KEY`, `CORS_ORIGIN`, `PORT` | Optional | Local API configuration |

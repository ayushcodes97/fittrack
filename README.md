<p align="center">
  <img src="./docs/fittrack-banner.svg" alt="FitTrack — Train with intent. Fuel with clarity." width="100%" />
</p>

<p align="center">
  <a href="https://github.com/ayushcodes97/fittrack/stargazers"><img src="https://img.shields.io/github/stars/ayushcodes97/fittrack?style=social" alt="GitHub stars" /></a>
  <a href="https://github.com/ayushcodes97/fittrack/network/members"><img src="https://img.shields.io/github/forks/ayushcodes97/fittrack?style=social" alt="GitHub forks" /></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=20232A" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=3178C6" alt="TypeScript 7" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=646CFF" alt="Vite 8" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=06B6D4" alt="Tailwind CSS 4" />
  <img src="https://img.shields.io/badge/React_Router-7-CA4245?logo=reactrouter&logoColor=CA4245" alt="React Router 7" />
  <img src="https://img.shields.io/badge/Capacitor-8-4788F6?logo=capacitor&logoColor=4788F6" alt="Capacitor 8" />
</p>

<p align="center">
  <a href="#highlights">Highlights</a> •
  <a href="#interface">Interface</a> •
  <a href="#technology">Technology</a> •
  <a href="#getting-started">Getting Started</a> •
  <a href="#project-structure">Project Structure</a>
</p>

---

## Overview

**FitTrack** is a responsive fitness and nutrition tracker built for people who want one calm place to manage food, hydration, workouts, body measurements, and progress. It pairs an Instagram-inspired dark interface with a local-first data model, so the core experience works without creating an account.

The application is built with React and TypeScript, runs as a modern web app, and is ready to package with Capacitor for Android.

> **Optional AI/barcode setup:** copy `server/.env.example` to `server/.env`, set `GEMINI_API_KEY`, and run `cd server && npm start`. Keys stay server-side; core tracking works without the API server.

> **Train with intent. Fuel with clarity.**

## Highlights

| Nutrition | Training | Insights |
| :---: | :---: | :---: |
| **Smart food diary** with breakfast, lunch, dinner, and snacks | **Push / Pull / Legs workout builder** with an organized exercise picker | **Live dashboard rings** for calories, macros, water, and activity |
| Search **600+ curated foods** with serving and gram-based portions | Set tracking, rest timer, personal targets, and workout templates | Weight, calorie, macro, activity, and personal-record trends |
| Optional **AI food scanning** and **barcode lookup** using Gemini and Open Food Facts | Body measurements, quick-add activity, and repeat-last-workout support | Detailed statistics, comparison views, and personalized targets |
| Fully functional add, edit, delete, and serving controls | Responsive desktop, tablet, and mobile navigation | Light and dark themes with customizable accents |

### Built for everyday use

- **Local-first privacy** — food logs, workouts, hydration, measurements, and preferences persist in `localStorage`.
- **Purposeful nutrition** — macros are calculated from serving sizes, not decorative placeholder values.
- **Fast workout flow** — exercises are grouped into Push Day, Pull Day, Leg Day, and Core & Cardio.
- **Useful feedback** — progress rings, trends, comparisons, and actionable targets stay visible without clutter.
- **Mobile ready** — Capacitor integration supports native Android packaging, haptics, and notifications.
- **Accessible by default** — semantic controls, labeled dialogs, keyboard-friendly inputs, and responsive layouts.

## Interface

<p align="center">
  <img src="./docs/screenshots/dashboard-dark.png" alt="FitTrack dark dashboard showing calorie and water progress rings, macros, meals, activity, and weekly calories" width="100%" />
</p>
<p align="center"><sub><strong>Dashboard</strong> — daily progress rings, macro targets, hydration, meals, activity, and the weekly calorie trend</sub></p>

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/progress-dark.png" alt="Progress page showing average calories, personal records, weekly calories, protein intake, macro distribution, weight trend, and daily target comparison" width="100%" />
    </td>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/workout-picker.png" alt="Add Exercise modal with Push Day, Pull Day, Leg Day, and Core and Cardio split tabs" width="100%" />
    </td>
  </tr>
  <tr>
    <td align="center" valign="top"><sub><strong>Progress</strong> — weekly trends, macro split, personal records, and weigh-ins</sub></td>
    <td align="center" valign="top"><sub><strong>Workout builder</strong> — exercises organized by Push, Pull, Legs, and Core &amp; Cardio</sub></td>
  </tr>
</table>

## Technology

| Layer | Tools |
| :--- | :--- |
| **Frontend** | React 19, TypeScript 7, React Router 7, Recharts, Lucide React |
| **Styling** | Tailwind CSS 4, custom design tokens, responsive glass surfaces |
| **Build** | Vite 8, TypeScript project references, Oxlint |
| **State & storage** | React Context, typed application state, browser `localStorage` |
| **Mobile** | Capacitor 8, Android project, native haptics and notifications |
| **Optional services** | Express API, Gemini food recognition, Open Food Facts barcode lookup |
| **Data model** | Typed nutrition, meal, hydration, workout, recipe, profile, and measurement records |

## Getting Started

### Prerequisites

- **Node.js 22.12+** or a current LTS release
- **npm 10+**

### Install and run

```bash
git clone https://github.com/ayushcodes97/fittrack.git
cd fittrack
npm install
npm run dev
```

Open the URL printed by Vite, usually:

```text
http://localhost:5173
```

### Useful commands

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check and create a production build |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run Oxlint across the project |

### Optional API server

The core app works independently. Photo scanning, AI name lookup, and barcode search use the included Express API server, which keeps the Gemini key server-side and resolves nutrition from verified sources (the local IFCT/NIN catalogue and Open Food Facts).

```bash
cd server
npm install
cp .env.example .env   # then set GEMINI_API_KEY in server/.env
npm run dev
```

The API starts on `http://localhost:3001` (proxied by Vite at `/api`). Without `GEMINI_API_KEY`, food search and manual barcode lookup still use verified nutrition data; AI photo/name identification and the UI show a setup hint instead.

| Endpoint | Purpose |
| :--- | :--- |
| `GET /api/scan/status` | Report whether server-side AI identification is configured |
| `POST /api/scan` | Identify a food photo (`imageBase64`, `mimeType`) or typed dish name (`name`) with Gemini, then resolve verified per-100 g nutrition |
| `GET /api/barcode/:barcode` | Look up a packaged product's name, brand, and verified per-100 g nutrition on Open Food Facts |
| `POST /api/macros`, `GET /api/foods`, `GET /health` | Legacy macro lookup, local food search, and health check |

The scanner never asks the AI model for calories or macros. Missing nutrition values stay `null` and incomplete items cannot be logged or saved. API errors use a consistent `{ error, code }` shape.

### Android build

```bash
npm run build
npx cap sync android
npx cap open android
```

## Application Routes

| Area | Routes |
| :--- | :--- |
| **Nutrition** | `/`, `/diary`, `/search`, `/scan`, `/barcode`, `/recipes`, `/diets` |
| **Training** | `/workout`, `/activity`, `/measurements` |
| **Progress** | `/progress`, `/stats`, `/weight`, `/water` |
| **Account** | `/profile`, `/settings`, `/settings/notifications`, `/settings/appearance`, `/settings/privacy`, `/settings/about` |

## Project Structure

```text
fittrack/
├── android/                    # Capacitor Android project
├── docs/                       # README banner and product screenshots
├── public/                     # Brand assets and static resources
├── scripts/                    # Utility scripts
├── server/                     # Optional Express API
├── src/
│   ├── components/             # Navigation, UI kit, charts, and shared components
│   ├── data/                   # Curated foods, exercises, and static reference data
│   ├── pages/                  # Feature pages and routed experiences
│   ├── services/               # Supabase and external service adapters
│   ├── store/                  # Typed application context and persistence
│   ├── utils/                  # Nutrition, statistics, date, theme, and device helpers
│   ├── App.tsx                 # Application routes
│   ├── index.css               # Design tokens and global styling
│   └── types.ts                # Shared domain types
├── supabase/                   # Database schema and migrations
└── vite.config.ts              # Vite and development proxy configuration
```

## Data & Privacy

FitTrack is designed to work without a mandatory account. Core records are stored locally in the browser under the `fittrack-database-v2` key. AI food scanning and barcode lookup are optional: when used, the app sends the photo (or typed dish name) to the FITTRACK API server, which calls Gemini only for identification/portion estimation and resolves nutrition from verified food databases (IFCT/NIN and Open Food Facts). Gemini and other API keys live in server environment variables (`server/.env`) and are never sent to or stored in the browser.

The included Supabase migration and Express API provide foundations for a future cloud-backed or large-catalog implementation without changing the current local-first experience.

## Roadmap

- Indexed search across a multi-million-product food catalog
- Cloud sync with optional user accounts
- Expanded workout history and chart drill-downs
- More diet and recipe integrations
- Release-ready Android distribution

## Contributing

Contributions are welcome. Please keep changes focused, typed, accessible, and consistent with the existing local-first architecture.

```bash
git checkout -b feature/your-feature
npm run lint
npm run build
```

## Author

Created and maintained by **[Ayush](https://github.com/ayushcodes97)**.

<p align="center">
  <a href="https://github.com/ayushcodes97/fittrack">View repository</a> •
  <a href="https://github.com/ayushcodes97">View GitHub profile</a>
</p>

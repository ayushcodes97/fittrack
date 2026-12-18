<p align="center">
  <img src="./docs/fittrack-banner.svg" alt="FitTrack — Train with intent. Fuel with clarity." width="100%" />
</p>

<p align="center">
  <a href="https://github.com/ayushcodes97/fittrack/stargazers"><img src="https://img.shields.io/github/stars/ayushcodes97/fittrack?style=social" alt="GitHub stars" /></a>
  <a href="https://github.com/ayushcodes97/fittrack/network/members"><img src="https://img.shields.io/github/forks/ayushcodes97/fittrack?style=social" alt="GitHub forks" /></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19.3-61DAFB?style=flat-square&logo=react&logoColor=20232A" alt="React 19.3" />
  <img src="https://img.shields.io/badge/TypeScript-7.0-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 7.0" />
  <img src="https://img.shields.io/badge/Vite-8.3-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 8.3" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4.3" />
  <img src="https://img.shields.io/badge/React_Router-7.18-CA4245?style=flat-square&logo=reactrouter&logoColor=white" alt="React Router 7.18" />
  <img src="https://img.shields.io/badge/Capacitor-8.6-4788F6?style=flat-square&logo=capacitor&logoColor=white" alt="Capacitor 8.6" />
  <img src="https://img.shields.io/badge/Express-4.22-000000?style=flat-square&logo=express&logoColor=white" alt="Express 4.22" />
</p>

<p align="center">
  <a href="#features">Features</a> •
  <a href="#interface">Interface</a> •
  <a href="#technology">Technology</a> •
  <a href="#getting-started">Getting Started</a> •
  <a href="#project-structure">Project Structure</a>
</p>

---

## Overview

**FITTRACK** is a responsive, local-first fitness and nutrition tracker for food, hydration, workouts, body measurements, and progress. It pairs a clean dark interface (with light mode and accent colors) with browser storage, so the core app works without an account.

Built with React, TypeScript, and Vite, it runs as a modern web app and includes a Capacitor project for Android packaging. Optional food scanning and barcode lookup are handled by the bundled Express API.

## Features

### Nutrition

- **Food diary** for breakfast, lunch, dinner, and snacks, with serving and gram-based portions plus edit and delete controls.
- **480+ curated foods** with per-100 g nutrition applied consistently across servings and weights.
- **Optional scanning** — look up packaged foods by barcode, or identify a dish from a photo or typed name, then adjust quantity and serving size before logging. Incomplete scan results cannot be logged or saved.
- **Recipe builder** and **curated diet plans** with macro rings and a personal match score against your targets.

### Training

- **Workout builder** organized into Push, Pull, Legs, and Core & Cardio splits, with an exercise picker, set tracking, rest timer, and repeat-last-workout.
- **Personal records** calculated from completed sets.
- **Activity logging** with estimated calories burned, step tracking, and body measurements.

### Insights & experience

- **Dashboard** with a daily calorie ring, macro progress, hydration, meals, and activity.
- **Progress and stats** — weekly calories vs. target, protein intake, macro distribution, weight trend, calories in vs. out, and personal-record trends.
- **Personalization** — profile goals, light/dark/system theme, custom accent color, and measurement units.
- **Local-first** — records persist in `localStorage` under `fittrack-database-v2`; no account is required.
- **Mobile ready** — Capacitor Android project with native haptics and local notifications.
- **Responsive and accessible** — desktop, tablet, and mobile layouts with labeled controls, visible focus states, and reduced-motion support.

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
  <tr>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/food-scanner.png" alt="Food scanner showing a banana photo preview, estimated portion, confidence and verified nutrition badges, macros, and log or save actions" width="100%" />
    </td>
    <td width="50%" valign="top">
      <img src="./docs/screenshots/barcode-scanner.png" alt="Barcode scanner showing a Nutella product result with barcode, quantity and serving controls, verified nutrition, macros, and log or save actions" width="100%" />
    </td>
  </tr>
  <tr>
    <td align="center" valign="top"><sub><strong>Food scanner</strong> — photo identification with estimated portion, nutrition, and log or save actions</sub></td>
    <td align="center" valign="top"><sub><strong>Barcode lookup</strong> — packaged product details, serving controls, and verified nutrition</sub></td>
  </tr>
</table>

## Technology

| Layer | Tools |
| :--- | :--- |
| **Frontend** | React 19.3, TypeScript 7.0, React Router 7.18, Recharts 3.10, Lucide React |
| **Styling** | Tailwind CSS 4.3, custom design tokens, responsive glass surfaces |
| **Build & lint** | Vite 8.3, TypeScript project references, Oxlint |
| **State & storage** | React Context, typed application state, browser `localStorage` |
| **Mobile** | Capacitor 8.6, Android project, native haptics and local notifications |
| **Optional API** | Express 4.22, Gemini API for food identification, Open Food Facts lookup, ZXing barcode scanning |
| **Data model** | Typed nutrition, meal, hydration, workout, recipe, profile, and measurement records |

## Getting Started

### Prerequisites

- **Node.js 22.12+** (Capacitor 8 requires Node 22+)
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

The core app works independently. Photo/name identification and barcode lookup use the included Express API server, which keeps the Gemini key server-side and resolves nutrition from verified reference catalogues and Open Food Facts.

```bash
cd server
npm install
cp .env.example .env   # then set GEMINI_API_KEY in server/.env
npm run dev
```

The API starts on `http://localhost:3001` and is proxied by Vite at `/api`. Barcode lookup and local food search work without `GEMINI_API_KEY`; AI photo/name identification stays unavailable until a key is configured.

| Endpoint | Purpose |
| :--- | :--- |
| `GET /api/scan/status` | Report whether server-side AI identification is configured |
| `POST /api/scan` | Identify a food photo (`imageBase64`, `mimeType`) or typed name (`name`), then resolve per-100 g nutrition |
| `GET /api/barcode/:barcode` | Look up a packaged product's name, brand, and per-100 g nutrition |
| `POST /api/macros`, `GET /api/foods`, `GET /health` | Legacy macro lookup, local food search, and health check |

The AI model is used only for identification and portion estimation — never for calories or macros. Missing nutrition values stay `null`, and API errors use a consistent `{ error, code }` shape.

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
├── scripts/                    # Data export and image utility scripts
├── server/                     # Optional Express API (scanning and barcode lookup)
├── src/
│   ├── components/             # Navigation, UI kit, charts, and shared components
│   ├── data/                   # Curated foods, exercises, diets, and static data
│   ├── pages/                  # Feature pages and routed experiences
│   ├── services/               # Optional Supabase client scaffold
│   ├── store/                  # Typed application context and persistence
│   ├── utils/                  # Nutrition, statistics, date, theme, and device helpers
│   ├── App.tsx                 # Application routes
│   ├── index.css               # Design tokens and global styling
│   └── types.ts                # Shared domain types
├── supabase/                   # Optional Supabase schema migration
└── vite.config.ts              # Vite and /api development proxy
```

## Data & Privacy

FITTRACK works without an account. Core records are stored locally in the browser under the `fittrack-database-v2` key; no cloud backend is required.

AI scanning and barcode lookup are optional. When used, the app sends the photo (or typed dish name) to the FITTRACK API server, which calls Gemini only to identify the food and estimate the portion, then resolves nutrition from verified reference catalogues (local IFCT/NIN data and Open Food Facts). API keys live in `server/.env` and are never sent to or stored in the browser.

The included Supabase migration and client module are scaffolding for future cloud sync; the current app does not require or use them at runtime.

## Roadmap

- Indexed search across a larger packaged-food catalog
- Optional cloud sync and user accounts
- Expanded workout history and chart drill-downs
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

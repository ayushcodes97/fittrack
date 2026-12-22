import { lazy, Suspense, useEffect, type ComponentType } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import { recoverFromStaleBuild } from './utils/staleBuild'

type PageModule = { default: ComponentType }

/**
 * Lazy route loader that self-heals when a tab was left open across a new
 * deployment and its old chunk file has been replaced.
 */
function lazyPage(load: () => Promise<PageModule>) {
  return lazy(async () => {
    try {
      const page = await load()
      // Guard against a swallowed preload error resolving with no module.
      if (!page?.default) throw new Error('Failed to load page module')
      return page
    } catch (error) {
      if (await recoverFromStaleBuild()) {
        // Keep the Suspense fallback on screen while the page reloads.
        return new Promise<PageModule>(() => {})
      }
      throw error
    }
  })
}

const Dashboard = lazyPage(() => import('./pages/Dashboard'))
const Diary = lazyPage(() => import('./pages/Diary'))
const Diets = lazyPage(() => import('./pages/Diets'))
const FoodSearch = lazyPage(() => import('./pages/FoodSearch'))
const Scan = lazyPage(() => import('./pages/Scan'))
const Progress = lazyPage(() => import('./pages/Progress'))
const Stats = lazyPage(() => import('./pages/Stats'))
const Water = lazyPage(() => import('./pages/Water'))
const Activity = lazyPage(() => import('./pages/Activity'))
const Weight = lazyPage(() => import('./pages/Weight'))
const Profile = lazyPage(() => import('./pages/Profile'))
const Settings = lazyPage(() => import('./pages/Settings'))
const SettingsNotifications = lazyPage(() => import('./pages/SettingsNotifications'))
const SettingsAppearance = lazyPage(() => import('./pages/SettingsAppearance'))
const Workout = lazyPage(() => import('./pages/Workout'))
const Barcode = lazyPage(() => import('./pages/Barcode'))
const BodyMeasurements = lazyPage(() => import('./pages/BodyMeasurements'))
const Recipes = lazyPage(() => import('./pages/Recipes'))
import { applyTheme, getThemeMode, onThemeChange } from './utils/theme'

/**
 * Applies the saved theme mode (light / dark / system) to <html>.
 * Runs app-wide so the preference set in Settings > Appearance persists
 * across every page, SPA navigation and reload.
 */
function ThemeSync() {
  useEffect(() => {
    // FITTRACK is English-only - drop any legacy language preference so
    // English stays the permanent default.
    try {
      localStorage.removeItem('fittrack-language')
    } catch {
      // storage unavailable - nothing to clean up
    }

    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => applyTheme(getThemeMode())
    apply()
    media.addEventListener('change', apply)
    const unsubscribe = onThemeChange(apply)
    return () => {
      media.removeEventListener('change', apply)
      unsubscribe()
    }
  }, [])
  return null
}

export default function App() {
  return (
    <>
      <ThemeSync />
      <Suspense
        fallback={
          <div role="status" className="flex min-h-screen items-center justify-center text-sm text-muted">
            Loading…
          </div>
        }
      >
        <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/diary" element={<Diary />} />
          <Route path="/search" element={<FoodSearch />} />
          <Route path="/scan" element={<Scan />} />
          <Route path="/barcode" element={<Barcode />} />
          <Route path="/workout" element={<Workout />} />
          <Route path="/programs" element={<Navigate to="/workout" replace />} />
          <Route path="/measurements" element={<BodyMeasurements />} />
          <Route path="/recipes" element={<Recipes />} />
          <Route path="/diets" element={<Diets />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="/stats" element={<Stats />} />
          <Route path="/water" element={<Water />} />
          <Route path="/activity" element={<Activity />} />
          <Route path="/weight" element={<Weight />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/settings/notifications" element={<SettingsNotifications />} />
          <Route path="/settings/appearance" element={<SettingsAppearance />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
        </Routes>
      </Suspense>
    </>
  )
}
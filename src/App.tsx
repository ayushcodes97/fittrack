import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'

const Dashboard = lazy(() => import('./pages/Dashboard'))
const Diary = lazy(() => import('./pages/Diary'))
const Diets = lazy(() => import('./pages/Diets'))
const FoodSearch = lazy(() => import('./pages/FoodSearch'))
const Scan = lazy(() => import('./pages/Scan'))
const Progress = lazy(() => import('./pages/Progress'))
const Stats = lazy(() => import('./pages/Stats'))
const Water = lazy(() => import('./pages/Water'))
const Activity = lazy(() => import('./pages/Activity'))
const Weight = lazy(() => import('./pages/Weight'))
const Profile = lazy(() => import('./pages/Profile'))
const Settings = lazy(() => import('./pages/Settings'))
const SettingsNotifications = lazy(() => import('./pages/SettingsNotifications'))
const SettingsAppearance = lazy(() => import('./pages/SettingsAppearance'))
const Workout = lazy(() => import('./pages/Workout'))
const Barcode = lazy(() => import('./pages/Barcode'))
const BodyMeasurements = lazy(() => import('./pages/BodyMeasurements'))
const Recipes = lazy(() => import('./pages/Recipes'))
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
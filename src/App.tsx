import { useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Diary from './pages/Diary'
import Diets from './pages/Diets'
import FoodSearch from './pages/FoodSearch'
import Scan from './pages/Scan'
import Progress from './pages/Progress'
import Stats from './pages/Stats'
import Water from './pages/Water'
import Activity from './pages/Activity'
import Weight from './pages/Weight'
import Profile from './pages/Profile'
import Settings from './pages/Settings'
import SettingsNotifications from './pages/SettingsNotifications'
import SettingsAppearance from './pages/SettingsAppearance'
import SettingsPrivacy from './pages/SettingsPrivacy'
import SettingsAbout from './pages/SettingsAbout'
import Workout from './pages/Workout'
import Barcode from './pages/Barcode'
import BodyMeasurements from './pages/BodyMeasurements'
import Recipes from './pages/Recipes'
import MealPlanner from './pages/MealPlanner'
import { useApp } from './store/AppContext'
import { applyTheme, getThemeMode, onThemeChange } from './utils/theme'

function hexToRgba(hex: string, alpha: number): string {
  const match = /^#?([0-9a-f]{6})$/i.exec((hex ?? '').trim())
  if (!match) return `rgba(53, 198, 160, ${alpha})` // safe teal-accent fallback
  const h = match[1]
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

/**
 * The light theme's stock accent. While the user hasn't picked a custom
 * accent, we leave `--color-accent` alone so each theme can use its own
 * token (light = forest green, dark = teal). Any explicitly picked accent
 * overrides both themes.
 */
const STOCK_ACCENT = '#17795c'

function AccentSync() {
  const { profile } = useApp()
  useEffect(() => {
    const root = document.documentElement
    const accent = (profile.accent ?? '').trim().toLowerCase()
    if (!accent || accent === STOCK_ACCENT) {
      // Theme default — let the active theme's own accent token apply.
      root.style.removeProperty('--color-accent')
      root.style.removeProperty('--color-accent-dim')
      return
    }
    root.style.setProperty('--color-accent', profile.accent)
    root.style.setProperty('--color-accent-dim', hexToRgba(profile.accent, 0.1))
  }, [profile.accent])
  return null
}

/**
 * Applies the saved theme mode (light / dark / system) to <html>.
 * Runs app-wide so the preference set in Settings > Appearance persists
 * across every page, SPA navigation and reload.
 */
function ThemeSync() {
  useEffect(() => {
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
      <AccentSync />
      <ThemeSync />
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
        <Route path="/meal-planner" element={<MealPlanner />} />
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
        <Route path="/settings/privacy" element={<SettingsPrivacy />} />
        <Route path="/settings/about" element={<SettingsAbout />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
      </Routes>
    </>
  )
}
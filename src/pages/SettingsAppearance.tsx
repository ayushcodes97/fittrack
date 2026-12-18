import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, Monitor, Moon, Palette, Ruler, Sun } from 'lucide-react'
import { useApp } from '../store/AppContext'
import { Card } from '../components/ui'
import { tapSoft } from '../utils/haptics'
import { getThemeMode, setThemeMode, type ThemeMode } from '../utils/theme'

const THEME_MODES: Array<{ key: ThemeMode; label: string; desc: string; icon: React.ComponentType<{ size?: number }> }> = [
  { key: 'light', label: 'Light Mode', desc: 'Always use light theme', icon: Sun },
  { key: 'dark', label: 'Dark Mode', desc: 'Always use dark theme', icon: Moon },
  { key: 'system', label: 'System Default', desc: 'Match your device setting', icon: Monitor },
]

export default function SettingsAppearance() {
  const { profile, updateProfile } = useApp()
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => getThemeMode())

  // The <html>.dark class is applied by the shared theme helper and kept in
  // sync app-wide by <ThemeSync /> in App.tsx
  const handleThemeChange = (mode: ThemeMode) => {
    setThemeModeState(mode)
    setThemeMode(mode)
    tapSoft()
  }

  return (
    <div>
      <div className="mb-6 flex items-center gap-4">
        <Link to="/settings" onClick={() => tapSoft()} className="press flex h-10 w-10 items-center justify-center rounded-xl bg-tile text-text hover:bg-tile-hover">
          <ChevronLeft size={20} />
        </Link>
        <div>
          <h1 className="font-sans text-[28px] font-extrabold leading-tight tracking-tight text-text sm:text-4xl">Appearance</h1>
          <p className="mt-1 text-sm text-muted">Customize how FITTRACK looks and feels</p>
        </div>
      </div>

      {/* Theme Mode */}
      <Card className="mb-5">
        <h3 className="mb-4 flex items-center gap-2 font-bold text-text">
          <Monitor size={17} className="text-accent" /> Theme Mode
        </h3>
        <div className="grid gap-3 sm:grid-cols-3">
          {THEME_MODES.map((mode) => (
            <button
              key={mode.key}
              onClick={() => handleThemeChange(mode.key)}
              className={`press relative flex flex-col items-center gap-2 rounded-2xl border p-5 text-center transition-all ${
                themeMode === mode.key
                  ? 'border-accent bg-accent-dim text-accent'
                  : 'border-border bg-tile text-text hover:border-accent/50'
              }`}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-tile">
                <mode.icon size={22} />
              </div>
              <p className="font-semibold">{mode.label}</p>
              <p className="text-xs text-muted">{mode.desc}</p>
              {themeMode === mode.key && (
                <div className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-accent-ink">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </div>
              )}
            </button>
          ))}
        </div>
      </Card>

      {/* Accent follows the active theme; there are no custom presets. */}
      <Card className="mb-5">
        <h3 className="mb-4 flex items-center gap-2 font-bold text-text">
          <Palette size={17} className="text-accent" /> Accent Color
        </h3>
        <p className="mb-4 text-sm text-muted">
          The accent follows the active theme automatically — mint/teal in light mode and lime in dark mode.
        </p>
        <div className="flex items-center gap-3 rounded-xl border border-border bg-tile p-3">
          <span
            aria-hidden="true"
            className="h-10 w-10 shrink-0 rounded-full border border-border"
            style={{ backgroundColor: 'var(--color-accent)' }}
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-text">Active theme accent</p>
            <p className="text-xs text-muted">System Default switches with your device theme.</p>
          </div>
        </div>
      </Card>

      {/* Units */}
      <Card className="mb-5">
        <h3 className="mb-4 flex items-center gap-2 font-bold text-text">
          <Ruler size={17} className="text-accent" /> Measurement Units
        </h3>
        <div className="grid grid-cols-2 gap-3">
          {(['metric', 'imperial'] as const).map((key) => (
            <button
              key={key}
              onClick={() => {
                updateProfile({ units: key })
                tapSoft()
              }}
              className={`press flex flex-col items-center gap-2 rounded-2xl border p-5 text-center transition-all ${
                profile.units === key
                  ? 'border-accent bg-accent-dim text-accent'
                  : 'border-border bg-tile text-text hover:border-accent/50'
              }`}
            >
              <div className="text-2xl font-bold">{key === 'metric' ? '📏' : '⚖️'}</div>
              <p className="font-semibold">{key === 'metric' ? 'Metric' : 'Imperial'}</p>
              <p className="text-xs text-muted">
                {key === 'metric' ? 'kg, cm, ml' : 'lb, ft, oz'}
              </p>
              {profile.units === key && (
                <div className="mt-2 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-accent-ink">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </div>
              )}
            </button>
          ))}
        </div>
      </Card>
    </div>
  )
}
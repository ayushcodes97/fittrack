import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, Monitor, Moon, Sun, Palette, Ruler, Globe } from 'lucide-react'
import { useApp } from '../store/AppContext'
import { Card } from '../components/ui'
import { tapSoft } from '../utils/haptics'
import { getThemeMode, setThemeMode, type ThemeMode } from '../utils/theme'

const ACCENTS = [
  { name: 'Teal', value: '#35C6A0' },
  { name: 'Forest', value: '#17795c' },
  { name: 'Mint', value: '#2fa37a' },
  { name: 'Ocean', value: '#2a9d8f' },
  { name: 'Sky', value: '#4a90c2' },
  { name: 'Indigo', value: '#5b6cc4' },
  { name: 'Plum', value: '#8a63c9' },
  { name: 'Clay', value: '#d97757' },
  { name: 'Amber', value: '#d99a3e' },
]

const THEME_MODES: Array<{ key: ThemeMode; label: string; desc: string; icon: React.ComponentType<{ size?: number }> }> = [
  { key: 'light', label: 'Light Mode', desc: 'Always use light theme', icon: Sun },
  { key: 'dark', label: 'Dark Mode', desc: 'Always use dark theme', icon: Moon },
  { key: 'system', label: 'System Default', desc: 'Match your device setting', icon: Monitor },
]

const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'hi', name: 'हिन्दी (Hindi)' },
  { code: 'es', name: 'Español' },
  { code: 'fr', name: 'Français' },
  { code: 'de', name: 'Deutsch' },
]

export default function SettingsAppearance() {
  const { profile, updateProfile } = useApp()
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => getThemeMode())
  const [language, setLanguage] = useState(() => localStorage.getItem('fittrack-language') ?? 'en')

  // The <html>.dark class is applied by the shared theme helper and kept in
  // sync app-wide by <ThemeSync /> in App.tsx
  const handleThemeChange = (mode: ThemeMode) => {
    setThemeModeState(mode)
    setThemeMode(mode)
    tapSoft()
  }

  const handleLanguageChange = (code: string) => {
    setLanguage(code)
    localStorage.setItem('fittrack-language', code)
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
                <div className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-white">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </div>
              )}
            </button>
          ))}
        </div>
      </Card>

      {/* Accent Color */}
      <Card className="mb-5">
        <h3 className="mb-4 flex items-center gap-2 font-bold text-text">
          <Palette size={17} className="text-accent" /> Accent Color
        </h3>
        <p className="mb-4 text-sm text-muted">This color is used for buttons, highlights, and active states throughout the app.</p>
        <div className="flex gap-3 flex-wrap">
          {ACCENTS.map((a) => (
            <button
              key={a.value}
              onClick={() => {
                updateProfile({ accent: a.value })
                tapSoft()
              }}
              aria-label={`Accent ${a.name}`}
              className={`press flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border-2 transition-all ${
                profile.accent === a.value ? 'scale-110 border-white/80 shadow-lg' : 'border-transparent hover:scale-105'
              }`}
              style={{ backgroundColor: a.value }}
            >
              {profile.accent === a.value && (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              )}
            </button>
          ))}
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
                <div className="mt-2 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-white">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </div>
              )}
            </button>
          ))}
        </div>
      </Card>

      {/* Language */}
      <Card className="mb-5">
        <h3 className="mb-4 flex items-center gap-2 font-bold text-text">
          <Globe size={17} className="text-accent" /> Language
        </h3>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              onClick={() => handleLanguageChange(lang.code)}
              className={`press flex items-center gap-3 rounded-xl border px-4 py-3 transition-all ${
                language === lang.code
                  ? 'border-accent bg-accent-dim text-accent'
                  : 'border-border bg-tile text-text hover:border-accent/50'
              }`}
            >
              <span className="text-xl">{lang.code === 'en' ? '🇺🇸' : lang.code === 'hi' ? '🇮🇳' : lang.code === 'es' ? '🇪🇸' : lang.code === 'fr' ? '🇫🇷' : '🇩🇪'}</span>
              <span className="font-medium">{lang.name}</span>
              {language === lang.code && (
                <span className="ml-auto flex h-5 w-5 items-center justify-center rounded-full bg-accent text-white">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </span>
              )}
            </button>
          ))}
        </div>
      </Card>
    </div>
  )
}
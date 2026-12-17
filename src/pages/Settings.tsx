import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Bell,
  ChevronRight,
  Flame,
  Info,
  LogOut,
  Palette,
  Shield,
  Smartphone,
  Sparkles,
  User,
  Watch,
  HeartPulse,
  Ruler,
} from 'lucide-react'
import { Capacitor } from '@capacitor/core'
import { useApp } from '../store/AppContext'
import { Card, PageHeader, Modal, Toggle } from '../components/ui'
import { tapSoft } from '../utils/haptics'
import { ensureNotificationPermission } from '../utils/notifications'
import { getGeminiKey, setGeminiKey } from '../utils/scanFood'
import { connectHealthDevice, deviceStepsAvailable } from '../utils/steps'

const ACCENTS = [
  { name: 'Forest', value: '#17795c' },
  { name: 'Mint', value: '#2fa37a' },
  { name: 'Teal', value: '#2a9d8f' },
  { name: 'Sky', value: '#4a90c2' },
  { name: 'Indigo', value: '#5b6cc4' },
  { name: 'Plum', value: '#8a63c9' },
  { name: 'Clay', value: '#d97757' },
  { name: 'Amber', value: '#d99a3e' },
]

interface SettingItem {
  icon: React.ComponentType<{ size?: number }>
  title: string
  subtitle: string
  to?: string
  isLogout?: boolean
  onClick?: () => void
}

const SETTINGS: SettingItem[] = [
  {
    icon: User,
    title: 'Edit Profile',
    subtitle: 'Personal details and fitness goals',
    to: '/profile',
  },
  {
    icon: Flame,
    title: 'Daily Targets',
    subtitle: 'Calories, protein and water',
    to: '/profile#targets',
  },
  {
    icon: Bell,
    title: 'Notifications',
    subtitle: 'Meal and water reminders',
    to: '/settings#notifications',
  },
  {
    icon: Palette,
    title: 'Appearance',
    subtitle: 'Theme and measurement units',
    to: '/settings#appearance',
  },
  {
    icon: Smartphone,
    title: 'Devices',
    subtitle: 'Health sync and smartwatch',
    to: '/settings#devices',
  },
  {
    icon: Sparkles,
    title: 'AI Food Scanner',
    subtitle: 'Gemini API key for photo scanning',
    to: '/settings#ai-scanner',
  },
  {
    icon: Shield,
    title: 'Privacy & Security',
    subtitle: 'Password and account management',
    to: '/settings#privacy',
  },
  {
    icon: Info,
    title: 'About FITTRACK',
    subtitle: 'Version and support',
    to: '/settings#about',
  },
]

export default function Settings() {
  const { profile, updateProfile, resetAllData, notifications } = useApp()
  const profileNotifications = notifications ?? { meals: false, water: false, weekly: false }
  const navigate = useNavigate()
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)

  /* ---- Notifications state ---- */
  const isNativeApp = Capacitor.isNativePlatform()
  const [notifBlocked, setNotifBlocked] = useState(false)

  /* ---- AI food scanner state ---- */
  const [aiKey, setAiKey] = useState('')
  const [hasAiKey, setHasAiKey] = useState(() => getGeminiKey().length > 0)
  const [aiKeySaved, setAiKeySaved] = useState(false)

  /* ---- Devices state ---- */
  const [deviceMsg, setDeviceMsg] = useState(false)
  const healthNative = deviceStepsAvailable()

  const handleLogout = () => {
    tapSoft()
    setShowLogoutConfirm(true)
  }

  const confirmLogout = () => {
    tapSoft()
    resetAllData()
    setShowLogoutConfirm(false)
    navigate('/')
  }

  const saveAiKey = () => {
    const key = aiKey.trim()
    if (!key) return
    setGeminiKey(key)
    setHasAiKey(true)
    setAiKey('')
    setAiKeySaved(true)
    setTimeout(() => setAiKeySaved(false), 1800)
  }

  const removeAiKey = () => {
    setGeminiKey('')
    setHasAiKey(false)
    setAiKey('')
  }

  const handleNotificationToggle = (key: 'meals' | 'water' | 'weekly', v: boolean) => {
    if (v) {
      void ensureNotificationPermission().then((granted) => {
        setNotifBlocked(!granted)
        if (granted) {
          updateProfile({ notifications: { ...profileNotifications, [key]: true } })
        }
      })
    } else {
      updateProfile({ notifications: { ...profileNotifications, [key]: false } })
    }
  }

  return (
    <div>
      <PageHeader title="Settings" subtitle="Manage your preferences and account" />

      {/* Quick navigation list */}
      <Card className="overflow-hidden mb-5">
        <div className="divide-y divide-border">
          {SETTINGS.map((item) => (
            <Link
              key={item.title}
              to={item.to}
              onClick={() => tapSoft()}
              className="flex items-center gap-4 px-4 py-4 transition-colors hover:bg-tile/50"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-dim text-accent">
                <item.icon size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-text truncate">{item.title}</p>
                <p className="text-xs text-muted truncate">{item.subtitle}</p>
              </div>
              <ChevronRight size={18} className="shrink-0 text-muted" />
            </Link>
          ))}
        </div>
      </Card>

      {/* Notifications Section */}
      <section id="notifications" className="mb-6">
        <Card>
          <h3 className="mb-4 flex items-center gap-2 font-bold text-text">
            <Bell size={17} className="text-accent" /> Notifications
          </h3>
          <div className="space-y-4">
            {[
              { key: 'meals', label: 'Meal reminders', desc: 'Nudges at breakfast, lunch and dinner' },
              { key: 'water', label: 'Water reminders', desc: 'Hourly hydration reminders' },
              { key: 'weekly', label: 'Weekly progress report', desc: 'Sunday evening summary' },
            ].map(({ key, label, desc }) => (
              <div key={key} className="flex items-center justify-between gap-4 rounded-xl bg-tile px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-text">{label}</p>
                  <p className="text-xs text-muted">{desc}</p>
                </div>
                <Toggle
                  checked={profileNotifications[key]}
                  onChange={(v) => handleNotificationToggle(key, v)}
                  label={label}
                />
              </div>
            ))}
            {notifBlocked && (
              <p className="rounded-xl bg-danger/5 px-3.5 py-2.5 text-xs leading-relaxed text-danger">
                {isNativeApp
                  ? "Notifications are turned off for FITTRACK. Allow them in your phone's app settings, then switch a reminder on again."
                  : 'Notifications are blocked by this browser. Allow them from the lock icon in the address bar, then switch a reminder on again.'}
              </p>
            )}
          </div>
        </Card>
      </section>

      {/* Appearance Section */}
      <section id="appearance" className="mb-6">
        <Card>
          <h3 className="mb-4 flex items-center gap-2 font-bold text-text">
            <Ruler size={17} className="text-accent" /> Units
          </h3>
          <div className="mb-6 grid grid-cols-2 gap-2">
            {(['metric', 'imperial'] as const).map((key) => (
              <button
                key={key}
                onClick={() => updateProfile({ units: key })}
                className={`press cursor-pointer rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all ${
                  profile.units === key ? 'border-accent bg-accent-dim text-accent' : 'border-border bg-tile text-muted hover:text-text'
                }`}
              >
                {key === 'metric' ? 'Metric (kg, ml)' : 'Imperial (lb, oz)'}
              </button>
            ))}
          </div>

          <h3 className="mb-4 flex items-center gap-2 font-bold text-text">
            <Palette size={17} className="text-accent" /> Theme Accent
          </h3>
          <div className="flex gap-3 flex-wrap">
            {ACCENTS.map((a) => (
              <button
                key={a.value}
                onClick={() => updateProfile({ accent: a.value })}
                aria-label={`Accent ${a.name}`}
                className={`press flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border-2 transition-all ${
                  profile.accent === a.value ? 'scale-110 border-white/80' : 'border-transparent hover:scale-105'
                }`}
                style={{ backgroundColor: a.value }}
              >
                {profile.accent === a.value && (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                )}
              </button>
            ))}
          </div>
        </Card>
      </section>

      {/* Devices Section */}
      <section id="devices" className="mb-6">
        <Card>
          <h3 className="mb-4 flex items-center gap-2 font-bold text-text">
            <Watch size={17} className="text-accent" /> Devices &amp; Health Sync
          </h3>
          <p className="mb-4 text-xs text-muted">
            Smartwatch steps and workouts flow in through your phone&apos;s health app.
          </p>
          <div className="space-y-2">
            {[
              { icon: HeartPulse, name: 'Google Fit / Health Connect', desc: 'Android — steps, workouts, heart rate', platform: 'Android' },
              { icon: Watch, name: 'Apple Health / Apple Watch', desc: 'iPhone & Watch — steps, workouts, rings', platform: 'iPhone' },
              { icon: Smartphone, name: 'This device (manual)', desc: 'Log steps and workouts by hand right now', platform: 'Active' },
            ].map((d) => {
              const Icon = d.icon
              const isManual = d.platform === 'Active'
              return (
                <div key={d.name} className="flex flex-wrap items-center gap-3 rounded-xl bg-tile px-3.5 py-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-card text-accent">
                    <Icon size={16} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-text">{d.name}</p>
                    <p className="truncate text-xs text-muted">{d.desc}</p>
                  </div>
                  {isManual ? (
                    <span className="shrink-0 rounded-full bg-accent-dim px-2.5 py-1 text-[10px] font-bold text-accent">Active</span>
                  ) : (
                    <button
                      onClick={async () => {
                        if (!healthNative) {
                          setDeviceMsg(true)
                          return
                        }
                        await connectHealthDevice()
                        setDeviceMsg(true)
                      }}
                      className="shrink-0 cursor-pointer rounded-full border border-border bg-card px-3 py-1.5 text-[11px] font-bold text-text transition-colors hover:border-accent/50 hover:text-accent"
                    >
                      Connect
                    </button>
                  )}
                </div>
              )
            })}
          </div>
          {deviceMsg && (
            <p className="mt-3 rounded-xl bg-accent-dim px-3.5 py-2.5 text-xs leading-relaxed text-accent">
              {healthNative
                ? 'Health connection requested — smartwatch data will sync automatically once the phone health app allows it.'
                : 'Available in the FITTRACK mobile app (APK). Once installed, the app connects to Health Connect / Apple Health, and your smartwatch steps, workouts and heart rate sync automatically.'}
            </p>
          )}
        </Card>
      </section>

      {/* AI Food Scanner Section */}
      <section id="ai-scanner" className="mb-6">
        <Card>
          <h3 className="mb-4 flex items-center gap-2 font-bold text-text">
            <Sparkles size={17} className="text-accent" /> AI Food Scanner
          </h3>
          <p className="mb-4 text-xs leading-relaxed text-muted">
            Powers photo scanning and &ldquo;look up any dish&rdquo; in Food Search. Get a free key from{' '}
            <a
              href="https://aistudio.google.com/app/apikey"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-accent underline decoration-accent/30 underline-offset-2"
            >
              Google AI Studio
            </a>
            . It is stored only on this device.
          </p>

          <div className="flex items-center gap-2.5 rounded-xl bg-tile px-4 py-3">
            <span className={`h-2 w-2 shrink-0 rounded-full ${hasAiKey ? 'bg-accent' : 'bg-muted/40'}`} aria-hidden="true" />
            <p className="min-w-0 flex-1 text-sm font-semibold text-text">
              {hasAiKey ? 'Key saved — AI features active' : 'No key added yet'}
            </p>
            {hasAiKey && (
              <button type="button" onClick={removeAiKey} className="press shrink-0 cursor-pointer text-xs font-semibold text-danger hover:underline">
                Remove
              </button>
            )}
          </div>

          <div className="mt-3 flex items-center gap-2">
            <input
              type="password"
              value={aiKey}
              onChange={(e) => setAiKey(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') saveAiKey()
              }}
              placeholder="Paste your Gemini API key"
              autoComplete="off"
              spellCheck={false}
              aria-label="Gemini API key"
              className="h-11 w-full rounded-xl border border-border bg-tile px-3.5 text-sm text-text outline-none transition-colors focus:border-accent/60 flex-1"
            />
            <button
              onClick={saveAiKey}
              disabled={!aiKey.trim()}
              className="press shrink-0 rounded-xl bg-accent text-white px-4 py-2.5 text-sm font-semibold hover:brightness-105 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {aiKeySaved ? (
                <>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                  Saved
                </>
              ) : (
                'Save'
              )}
            </button>
          </div>
        </Card>
      </section>

      {/* Privacy & Security placeholder */}
      <section id="privacy" className="mb-6">
        <Card>
          <h3 className="mb-4 flex items-center gap-2 font-bold text-text">
            <Shield size={17} className="text-accent" /> Privacy &amp; Security
          </h3>
          <p className="text-sm text-muted">Password and account management features coming soon.</p>
          <div className="mt-4 space-y-3">
            <button className="w-full text-left press px-4 py-3 rounded-xl border border-border bg-tile text-sm font-medium text-text hover:bg-tile-hover flex items-center gap-3">
              <Shield size={18} className="text-accent" />
              <span>Change password</span>
              <ChevronRight size={18} className="ml-auto text-muted" />
            </button>
            <button className="w-full text-left press px-4 py-3 rounded-xl border border-border bg-tile text-sm font-medium text-text hover:bg-tile-hover flex items-center gap-3">
              <User size={18} className="text-accent" />
              <span>Delete account</span>
              <ChevronRight size={18} className="ml-auto text-muted" />
            </button>
          </div>
        </Card>
      </section>

      {/* About placeholder */}
      <section id="about" className="mb-6">
        <Card>
          <h3 className="mb-4 flex items-center gap-2 font-bold text-text">
            <Info size={17} className="text-accent" /> About FITTRACK
          </h3>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between text-muted">
              <span>Version</span>
              <span className="text-text font-medium">1.0.0</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>Platform</span>
              <span className="text-text font-medium">{Capacitor.isNativePlatform() ? 'Mobile App' : 'Web'}</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>Data storage</span>
              <span className="text-text font-medium">Local (localStorage)</span>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-border space-y-2 text-xs text-muted">
            <p>FITTRACK — Premium gym &amp; nutrition platform</p>
            <p>Indian-first food database • Hevy-style workout tracking • Gemini AI food scanning</p>
            <p className="text-accent">Built with React 19 + TypeScript + Vite + Tailwind + Capacitor</p>
          </div>
        </Card>
      </section>

      {/* Log Out — separate action at bottom */}
      <div className="mt-5">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-4 rounded-xl border border-danger/30 bg-danger/5 px-4 py-3.5 text-left transition-colors hover:bg-danger/10 press"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-danger/10 text-danger">
            <LogOut size={18} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-danger">Log Out</p>
            <p className="text-xs text-muted">Sign out and clear all local data</p>
          </div>
          <ChevronRight size={18} className="shrink-0 text-danger" />
        </button>
      </div>

      {/* Logout confirmation modal */}
      <Modal
        open={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        title="Log out?"
        subtitle="This will clear all your local data (meals, workouts, weight, measurements, etc.). You can always start fresh."
      >
        <div className="mt-6 flex gap-3 justify-end">
          <button onClick={() => setShowLogoutConfirm(false)} className="press px-4 py-2 rounded-xl border border-border text-sm font-semibold text-text hover:bg-tile">
            Cancel
          </button>
          <button onClick={confirmLogout} className="press px-4 py-2 rounded-xl bg-danger text-white text-sm font-semibold hover:brightness-105">
            Log out
          </button>
        </div>
      </Modal>
    </div>
  )
}
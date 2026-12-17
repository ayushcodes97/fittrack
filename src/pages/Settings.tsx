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
  User,
} from 'lucide-react'
import { useApp } from '../store/AppContext'
import { Card, PageHeader, Modal } from '../components/ui'
import { tapSoft } from '../utils/haptics'

interface SettingItem {
  icon: React.ComponentType<{ size?: number }>
  title: string
  subtitle: string
}

interface SettingLink extends SettingItem {
  to: string
  isLogout?: false
}

interface SettingAction extends SettingItem {
  isLogout: true
}

type SettingsEntry = SettingLink | SettingAction

const SETTINGS: SettingsEntry[] = [
  {
    icon: User,
    title: 'Edit Profile',
    subtitle: 'Personal details and fitness goals',
    to: '/profile',
  },
  {
    icon: Flame,
    title: 'Daily Targets',
    subtitle: 'Calories, protein and water targets',
    to: '/profile#targets',
  },
  {
    icon: Bell,
    title: 'Notifications',
    subtitle: 'Meal and water reminders',
    to: '/settings/notifications',
  },
  {
    icon: Palette,
    title: 'Appearance',
    subtitle: 'Theme and measurement units',
    to: '/settings/appearance',
  },
  {
    icon: Shield,
    title: 'Privacy & Security',
    subtitle: 'Password and account management',
    to: '/settings/privacy',
  },
  {
    icon: Info,
    title: 'About FITTRACK',
    subtitle: 'App version and support',
    to: '/settings/about',
  },
  {
    icon: LogOut,
    title: 'Log Out',
    subtitle: 'Sign out of your account',
    isLogout: true,
  },
]

export default function Settings() {
  const { resetAllData } = useApp()
  const navigate = useNavigate()
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)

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

  return (
    <div>
      <PageHeader title="Settings" subtitle="Manage your preferences and account" />

      <Card className="overflow-hidden">
        <div className="divide-y divide-border">
          {SETTINGS.map((item) => {
            const Row = (
              <>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-dim text-accent">
                  <item.icon size={18} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-text truncate">{item.title}</p>
                  <p className="text-xs text-muted truncate">{item.subtitle}</p>
                </div>
                <ChevronRight size={18} className="shrink-0 text-muted" />
              </>
            )
            if (item.isLogout) {
              return (
                <button
                  key={item.title}
                  onClick={handleLogout}
                  className="flex w-full items-center gap-4 px-4 py-4 text-left transition-colors hover:bg-danger/5"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-danger/10 text-danger">
                    <item.icon size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-danger truncate">{item.title}</p>
                    <p className="text-xs text-muted truncate">{item.subtitle}</p>
                  </div>
                  <ChevronRight size={18} className="shrink-0 text-danger" />
                </button>
              )
            }
            return (
              <Link
                key={item.title}
                to={item.to}
                onClick={() => tapSoft()}
                className="flex items-center gap-4 px-4 py-4 transition-colors hover:bg-tile/50"
              >
                {Row}
              </Link>
            )
          })}
        </div>
      </Card>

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
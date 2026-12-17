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
    to: '/profile#notifications',
  },
  {
    icon: Palette,
    title: 'Appearance',
    subtitle: 'Theme and measurement units',
    to: '/profile#appearance',
  },
  {
    icon: Shield,
    title: 'Privacy & Security',
    subtitle: 'Password and account management',
    to: '/profile#privacy',
  },
  {
    icon: Info,
    title: 'About FITTRACK',
    subtitle: 'Version and support',
    to: '/profile#about',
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
          {SETTINGS.map((item, idx) => (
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
          <button
            onClick={() => setShowLogoutConfirm(false)}
            className="press px-4 py-2 rounded-xl border border-border text-sm font-semibold text-text hover:bg-tile"
          >
            Cancel
          </button>
          <button
            onClick={confirmLogout}
            className="press px-4 py-2 rounded-xl bg-danger text-white text-sm font-semibold hover:brightness-105"
          >
            Log out
          </button>
        </div>
      </Modal>
    </div>
  )
}
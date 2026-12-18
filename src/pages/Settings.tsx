import { Link } from 'react-router-dom'
import {
  Bell,
  ChevronRight,
  Flame,
  Palette,
  User,
} from 'lucide-react'
import { Card, PageHeader } from '../components/ui'
import { tapSoft } from '../utils/haptics'

interface SettingItem {
  icon: React.ComponentType<{ size?: number }>
  title: string
  subtitle: string
  to: string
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
]

export default function Settings() {
  return (
    <div>
      <PageHeader title="Settings" subtitle="Manage your preferences and account" />

      <Card className="overflow-hidden">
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
    </div>
  )
}

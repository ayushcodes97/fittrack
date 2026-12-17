import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, ChevronLeft, Sun, Dumbbell, Flame, Check, CheckCircle2 } from 'lucide-react'
import { Capacitor } from '@capacitor/core'
import { useApp } from '../store/AppContext'
import { Card, Toggle, Input } from '../components/ui'
import { tapSoft } from '../utils/haptics'
import { ensureNotificationPermission } from '../utils/notifications'
import type { Notifications } from '../types'

interface ReminderTime {
  hour: number
  minute: number
}

type NotificationKey = keyof Notifications
type ReminderTimeKey =
  | 'breakfast'
  | 'lunch'
  | 'dinner'
  | 'water'
  | 'calorieGoal'
  | 'proteinGoal'
  | 'workout'
  | 'weekly'

interface NotificationItem {
  key: NotificationKey
  label: string
  desc: string
  timeKeys: ReminderTimeKey[]
  icon: typeof Bell
}

interface NotificationGroup {
  title: string
  items: NotificationItem[]
}

export default function SettingsNotifications() {
  const { profile, updateProfile } = useApp()
  const profileNotifications = profile.notifications
  const isNativeApp = Capacitor.isNativePlatform()
  const [notifBlocked, setNotifBlocked] = useState(false)
  const [customTimes, setCustomTimes] = useState<Record<ReminderTimeKey, ReminderTime>>({
    breakfast: { hour: 8, minute: 0 },
    lunch: { hour: 13, minute: 0 },
    dinner: { hour: 19, minute: 0 },
    water: { hour: 9, minute: 0 },
    calorieGoal: { hour: 20, minute: 0 },
    proteinGoal: { hour: 14, minute: 0 },
    workout: { hour: 18, minute: 0 },
    weekly: { hour: 18, minute: 0 },
  })

  const handleNotificationToggle = (key: NotificationKey, v: boolean) => {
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

  const handleTimeChange = (key: ReminderTimeKey, field: 'hour' | 'minute', value: string) => {
    const num = parseInt(value, 10)
    if (isNaN(num)) return
    const max = field === 'hour' ? 23 : 59
    const clamped = Math.max(0, Math.min(max, num))
    setCustomTimes((prev) => ({
      ...prev,
      [key]: { ...prev[key], [field]: clamped },
    }))
  }

  const notificationGroups: NotificationGroup[] = [
    {
      title: 'Nutrition Reminders',
      items: [
        { key: 'meals', label: 'Meal Reminders', desc: 'Breakfast, lunch, and dinner nudges', timeKeys: ['breakfast', 'lunch', 'dinner'], icon: Sun },
        { key: 'water', label: 'Water Reminders', desc: 'Hourly hydration reminders', timeKeys: ['water'], icon: Check },
        { key: 'calorieGoal', label: 'Calorie Goal Reminder', desc: 'End-of-day calorie check', timeKeys: ['calorieGoal'], icon: Flame },
        { key: 'proteinGoal', label: 'Protein Goal Reminder', desc: 'Midday protein check', timeKeys: ['proteinGoal'], icon: Dumbbell },
      ],
    },
    {
      title: 'Activity & Progress',
      items: [
        { key: 'workout', label: 'Workout Reminders', desc: 'Scheduled workout notifications', timeKeys: ['workout'], icon: Dumbbell },
        { key: 'weekly', label: 'Weekly Progress Report', desc: 'Sunday evening summary', timeKeys: ['weekly'], icon: CheckCircle2 },
      ],
    },
  ]

  return (
    <div>
      <div className="mb-6 flex items-center gap-4">
        <Link to="/settings" onClick={() => tapSoft()} className="press flex h-10 w-10 items-center justify-center rounded-xl bg-tile text-text hover:bg-tile-hover">
          <ChevronLeft size={20} />
        </Link>
        <div>
          <h1 className="font-sans text-[28px] font-extrabold leading-tight tracking-tight text-text sm:text-4xl">Notifications</h1>
          <p className="mt-1 text-sm text-muted">Manage meal, water, and progress reminders</p>
        </div>
      </div>

      {notifBlocked && (
        <div className="mb-5 rounded-xl bg-danger/5 px-4 py-3 text-sm leading-relaxed text-danger">
          {isNativeApp
            ? "Notifications are turned off for FITTRACK. Allow them in your phone's app settings, then switch a reminder on again."
            : 'Notifications are blocked by this browser. Allow them from the lock icon in the address bar, then switch a reminder on again.'}
        </div>
      )}

      {notificationGroups.map((group) => (
        <Card key={group.title} className="mb-5">
          <h3 className="mb-4 flex items-center gap-2 font-bold text-text">
            <Bell size={17} className="text-accent" /> {group.title}
          </h3>
          <div className="space-y-4">
            {group.items.map((item) => (
              <div key={item.key} className="space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-dim text-accent">
                      <item.icon size={18} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-text truncate">{item.label}</p>
                      <p className="text-xs text-muted truncate">{item.desc}</p>
                    </div>
                  </div>
                  <Toggle
                    checked={profileNotifications[item.key] ?? false}
                    onChange={(v) => handleNotificationToggle(item.key, v)}
                    label={item.label}
                  />
                </div>
                {(profileNotifications[item.key] ?? false) && (
                  <div className="ml-12 flex flex-wrap items-center gap-3 pl-4 border-l border-border/50 pt-3">
                    {item.timeKeys.map((timeKey) => (
                      <div key={timeKey} className="flex items-center gap-2">
                        <label className="text-xs text-muted">{timeKey.charAt(0).toUpperCase() + timeKey.slice(1)}</label>
                        <div className="flex items-center gap-1">
                          <Input
                            type="number"
                            min={0}
                            max={23}
                            value={customTimes[timeKey]?.hour.toString().padStart(2, '0') ?? ''}
                            onChange={(e) => handleTimeChange(timeKey, 'hour', e.target.value)}
                            className="w-16 text-center"
                            inputMode="numeric"
                          />
                          <span className="text-muted">:</span>
                          <Input
                            type="number"
                            min={0}
                            max={59}
                            value={customTimes[timeKey]?.minute.toString().padStart(2, '0') ?? ''}
                            onChange={(e) => handleTimeChange(timeKey, 'minute', e.target.value)}
                            className="w-16 text-center"
                            inputMode="numeric"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>
      ))}

      <Card>
        <h3 className="mb-4 flex items-center gap-2 font-bold text-text">
          <Bell size={17} className="text-accent" /> Permission Status
        </h3>
        <p className="text-sm text-muted">
          {isNativeApp ? 'Native app permissions are managed in your device settings.' : 'Browser notifications require permission from the address bar.'}
        </p>
      </Card>
    </div>
  )
}
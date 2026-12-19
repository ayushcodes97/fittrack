import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import {
  BarChart3,
  Cog,
  Dumbbell,
  GlassWater,
  Home,
  Salad,
  Scale,
  ScanLine,
  Search,
  TrendingUp,
  User,
  UtensilsCrossed,
  type LucideIcon,
  Layout as LayoutIcon,
  Scale as ScaleIcon,
  BookOpen,
} from 'lucide-react'
import { useApp } from '../store/AppContext'
import { tapSoft } from '../utils/haptics'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: Home, end: true },
  { to: '/diary', label: 'Food Diary', icon: UtensilsCrossed },
  { to: '/search', label: 'Food Search', icon: Search },
  { to: '/scan', label: 'Scan Food', icon: ScanLine },
  { to: '/barcode', label: 'Barcode', icon: LayoutIcon },
  { to: '/workout', label: 'Workout', icon: Dumbbell },
  { to: '/measurements', label: 'Measurements', icon: ScaleIcon },
  { to: '/recipes', label: 'Recipes', icon: BookOpen },
  { to: '/diets', label: 'Diets', icon: Salad },
  { to: '/progress', label: 'Progress', icon: TrendingUp },
  { to: '/stats', label: 'Stats & Charts', icon: BarChart3 },
  { to: '/water', label: 'Water', icon: GlassWater },
  { to: '/activity', label: 'Activity', icon: Dumbbell },
  { to: '/weight', label: 'Weight', icon: Scale },
  { to: '/profile', label: 'Profile', icon: User },
]

const MOBILE_NAV: NavItem[] = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/diary', label: 'Diary', icon: UtensilsCrossed },
  { to: '/diets', label: 'Diets', icon: Salad },
  { to: '/activity', label: 'Activity', icon: Dumbbell },
  { to: '/profile', label: 'Profile', icon: User },
]

function Logo() {
  return (
    <span className="font-sans text-lg font-medium tracking-tight text-text">
      FITTRACK
    </span>
  )
}

function SidebarProfile() {
  const { profile } = useApp()
  const firstName = profile.name.trim().split(' ')[0]
  const initials = profile.name
    .trim()
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
  return (
    <NavLink
      to="/profile"
      className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-3 transition-colors hover:bg-tile"
    >
      {profile.avatar ? (
        <img
          src={profile.avatar}
          alt="Profile photo"
          className="h-10 w-10 shrink-0 rounded-full object-cover"
        />
      ) : (
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-dim text-sm font-bold text-accent">
          {initials || <User size={17} />}
        </div>
      )}
      <div className="min-w-0">
        <p className={`truncate text-sm font-semibold ${firstName ? 'text-text' : 'text-muted'}`}>
          {firstName || 'Set up your profile'}
        </p>
        <p className="truncate text-xs capitalize text-muted">{profile.goal} weight</p>
      </div>
    </NavLink>
  )
}

export default function Layout() {
  const location = useLocation()

  useEffect(() => {
    if (location.hash) {
      const target = document.getElementById(decodeURIComponent(location.hash.slice(1)))
      if (target) {
        target.scrollIntoView({ block: 'start' })
        return
      }
    }
    window.scrollTo({ top: 0 })
  }, [location.pathname, location.hash])

  return (
    <div className="relative min-h-dvh bg-bg text-text">
      <div aria-hidden="true" className="app-ambient" />

      {/* ---------- Desktop sidebar ---------- */}
      <aside className="glass-strong fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-border p-5 lg:flex">
        <div className="px-1 py-2">
          <Logo />
        </div>
        <nav className="mt-8 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto pr-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => void tapSoft()}
              className={({ isActive }) =>
                `press flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors duration-150 ${
                  isActive
                    ? 'bg-accent-dim text-accent'
                    : 'text-muted hover:bg-tile hover:text-text'
                }`
              }
            >
              <Icon size={18} className="shrink-0" />
              <span className="min-w-0 flex-1 truncate">{label}</span>
            </NavLink>
          ))}
        </nav>
        <NavLink
          to="/settings"
          onClick={() => void tapSoft()}
          className={({ isActive }) =>
            `press mb-3 flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors duration-150 ${
              isActive
                ? 'bg-accent-dim text-accent'
                : 'text-muted hover:bg-tile hover:text-text'
            }`
          }
        >
          <Cog size={18} />
          Settings
        </NavLink>
        <SidebarProfile />
      </aside>

      {/* ---------- Mobile top bar ---------- */}
      <header className="glass-strong chrome-edge sticky top-0 z-40 flex items-center justify-between border-b px-4 pb-3 pt-[calc(0.75rem+var(--safe-top))] lg:hidden">
        <Logo />
        <NavLink
          to="/settings"
          onClick={() => void tapSoft()}
          className={({ isActive }) =>
            `press flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${
              isActive
                ? 'border-accent/50 bg-accent-dim text-accent'
                : 'border-border bg-tile text-text hover:border-accent/40'
            }`
          }
          aria-label="Open settings"
        >
          <Cog size={17} />
          Settings
        </NavLink>
      </header>

      {/* ---------- Main content ---------- */}
      <main className="relative z-10 w-full pb-[calc(6.5rem+var(--safe-bottom))] lg:pb-10 lg:pl-64">
        <div className="mx-auto w-full max-w-6xl px-4 pt-5 sm:px-6 lg:px-8 lg:pt-8">
          <div key={location.pathname} className="animate-rise">
            <Outlet />
          </div>
        </div>
      </main>

      {/* ---------- Mobile floating glass tab bar ---------- */}
      <nav className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[calc(0.65rem+var(--safe-bottom))] lg:hidden">
        {/* Solid theme-colored system gesture area so content never peeks
            through and no accent/green tint is applied by the page. */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0"
          style={{ height: 'var(--safe-bottom)', backgroundColor: 'var(--color-bg)' }}
        />
        <div className="nav-glass pointer-events-auto flex w-full max-w-md items-stretch gap-1 rounded-[24px] border p-1.5">
          {MOBILE_NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => void tapSoft()}
              className={({ isActive }) =>
                `press relative flex flex-1 flex-col items-center justify-center gap-1 rounded-[19px] px-1 py-2 text-[10px] font-semibold transition-colors duration-200 ${
                  isActive ? 'text-accent' : 'text-muted active:text-text'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && <span className="liquid-pill" aria-hidden="true" />}
                  <Icon size={20} strokeWidth={isActive ? 2.3 : 1.85} className="relative" />
                  <span className="relative leading-none">{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
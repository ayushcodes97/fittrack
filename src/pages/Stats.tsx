import { useMemo, useState, type ReactNode } from 'react'
import { Link, Link as RouterLink } from 'react-router-dom'
import {
  BarChart3,
  CalendarCheck,
  ChartPie,
  ClipboardList,
  Droplets,
  Dumbbell,
  Flame,
  Footprints,
  GlassWater,
  ListFilter,
  Ruler,
  Scale,
  Target,
  TrendingDown,
  TrendingUp,
  Trophy,
  UtensilsCrossed,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Button, Card, EmptyState, PageHeader, StatCard } from '../components/ui'
import { MacroRing } from '../components/MacroRing'
import { axisTick, chartTooltipStyle, gridStroke } from '../components/chartTheme'
import { useApp } from '../store/AppContext'
import { fmtDateLabel } from '../utils/date'
import { fmtNum, macroTargets } from '../utils/nutrition'
import {
  activitySummary,
  buildDailyStats,
  collectRecords,
  computePRs,
  exerciseVolumes,
  mealTypeShares,
  RECORD_KIND_META,
  topFoods,
  type RecordKind,
  type StatsDay,
  type StatsSource,
} from '../utils/stats'
import type { BodyMeasurement } from '../types'

/* ------------------------------------------------------------------ */
/*  Constants & helpers                                                */
/* ------------------------------------------------------------------ */

const RANGES = [
  { key: '7', label: '7D' },
  { key: '30', label: '30D' },
  { key: '90', label: '90D' },
  { key: 'all', label: 'All' },
] as const
type RangeKey = (typeof RANGES)[number]['key']

type TabKey = 'overview' | 'nutrition' | 'body' | 'activity' | 'workouts' | 'records'

const TABS: { key: TabKey; label: string; icon: LucideIcon }[] = [
  { key: 'overview', label: 'Overview', icon: BarChart3 },
  { key: 'nutrition', label: 'Nutrition', icon: UtensilsCrossed },
  { key: 'body', label: 'Body', icon: Scale },
  { key: 'activity', label: 'Activity', icon: Zap },
  { key: 'workouts', label: 'Workouts', icon: Dumbbell },
  { key: 'records', label: 'All Records', icon: ClipboardList },
]

const PIE_COLORS = [
  'var(--color-accent)',
  'var(--color-protein)',
  'var(--color-carbs)',
  'var(--color-fat)',
  'var(--color-water)',
]

const MEASUREMENT_LINES: {
  key: keyof Omit<BodyMeasurement, 'id' | 'date'>
  label: string
  color: string
}[] = [
  { key: 'chestCm', label: 'Chest', color: 'var(--color-accent)' },
  { key: 'waistCm', label: 'Waist', color: 'var(--color-protein)' },
  { key: 'hipsCm', label: 'Hips', color: 'var(--color-carbs)' },
  { key: 'bicepsCm', label: 'Biceps', color: 'var(--color-fat)' },
  { key: 'thighsCm', label: 'Thighs', color: 'var(--color-water)' },
  { key: 'neckCm', label: 'Neck', color: 'var(--color-muted)' },
]

function ChartCard({
  title,
  subtitle,
  right,
  children,
}: {
  title: string
  subtitle?: string
  right?: ReactNode
  children: ReactNode
}) {
  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-bold text-text">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
        </div>
        {right}
      </div>
      {children}
    </Card>
  )
}

function ChartEmpty({
  icon,
  title,
  desc,
  to,
  cta,
}: {
  icon: ReactNode
  title: string
  desc: string
  to?: string
  cta?: string
}) {
  return (
    <div className="flex h-64 items-center justify-center">
      <EmptyState
        icon={icon}
        title={title}
        desc={desc}
        action={
          to && cta ? (
            <RouterLink to={to}>
              <Button size="sm" variant="outline">
                {cta}
              </Button>
            </RouterLink>
          ) : undefined
        }
      />
    </div>
  )
}

function signed(n: number, digits = 1): string {
  if (Math.abs(n) < 0.05) return '0'
  return `${n > 0 ? '+' : '−'}${fmtNum(Math.abs(n), digits)}`
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export default function Stats() {
  const {
    profile,
    mealEntries,
    waterEntries,
    exercises,
    weights,
    workoutSessions,
    recipes,
    customFoods,
    steps,
    measurements,
  } = useApp()

  const [range, setRange] = useState<RangeKey>('30')
  const [tab, setTab] = useState<TabKey>('overview')

  const src = useMemo<StatsSource>(
    () => ({
      mealEntries,
      waterEntries,
      exercises,
      weights,
      workouts: workoutSessions,
      steps,
      customFoods,
    }),
    [mealEntries, waterEntries, exercises, weights, workoutSessions, steps, customFoods],
  )

  const days = useMemo<StatsDay[]>(
    () => buildDailyStats(range === 'all' ? 'all' : Number(range), src),
    [range, src],
  )

  const dateSet = useMemo(() => new Set(days.map((d) => d.date)), [days])
  const targets = useMemo(() => macroTargets(profile), [profile])
  const calorieAxisMax = Math.ceil(Math.max(1, targets.calories, ...days.map((d) => d.calories)) * 1.1)

  /* ---------- aggregates for the selected range ---------- */
  const summary = useMemo(() => {
    const sum = (fn: (d: StatsDay) => number) => days.reduce((acc, d) => acc + fn(d), 0)
    const calDays = days.filter((d) => d.calories > 0)
    const waterDays = days.filter((d) => d.water > 0)
    const stepDays = days.filter((d) => d.steps > 0)
    const avgCalories = calDays.length > 0 ? sum((d) => d.calories) / calDays.length : 0
    const avgProtein = calDays.length > 0 ? sum((d) => d.protein) / calDays.length : 0
    const avgCarbs = calDays.length > 0 ? sum((d) => d.carbs) / calDays.length : 0
    const avgFat = calDays.length > 0 ? sum((d) => d.fat) / calDays.length : 0
    const totalWater = sum((d) => d.water)
    const totalBurned = sum((d) => d.burned)
    const totalMinutes = sum((d) => d.activityMinutes)
    const totalSteps = sum((d) => d.steps)
    const totalVolume = sum((d) => d.workoutVolume)
    const totalSets = sum((d) => d.workoutSets)
    const daysWithinTarget =
      targets.calories > 0
        ? calDays.filter((d) => Math.abs(d.calories - targets.calories) <= targets.calories * 0.1).length
        : 0
    const waterGoalDays =
      profile.waterTarget > 0 ? waterDays.filter((d) => d.water >= profile.waterTarget).length : 0
    const bestStepDay = stepDays.reduce<StatsDay | null>(
      (best, d) => (!best || d.steps > best.steps ? d : best),
      null,
    )
    return {
      calDays: calDays.length,
      waterDays: waterDays.length,
      stepDays: stepDays.length,
      avgCalories,
      avgProtein,
      avgCarbs,
      avgFat,
      totalWater,
      avgWater: waterDays.length > 0 ? totalWater / waterDays.length : 0,
      waterGoalDays,
      totalBurned,
      totalMinutes,
      totalSteps,
      avgSteps: stepDays.length > 0 ? totalSteps / stepDays.length : 0,
      bestStepDay,
      totalVolume,
      totalSets,
      daysWithinTarget,
      sessions: days.reduce((acc, d) => acc + d.workoutCount, 0),
      mealsLogged: mealEntries.filter((e) => dateSet.has(e.date)).length,
      firstDate: days[0]?.date,
      lastDate: days[days.length - 1]?.date,
    }
  }, [days, targets.calories, profile.waterTarget, mealEntries, dateSet])

  /* ---------- in-range raw collections ---------- */
  const mealsInRange = useMemo(
    () => mealEntries.filter((e) => dateSet.has(e.date)),
    [mealEntries, dateSet],
  )
  const weightsSorted = useMemo(
    () => [...weights].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)),
    [weights],
  )
  const weightsInRange = useMemo(
    () => weightsSorted.filter((w) => dateSet.has(w.date)),
    [weightsSorted, dateSet],
  )
  const measurementsSorted = useMemo(
    () => [...measurements].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)),
    [measurements],
  )
  const measurementsInRange = useMemo(
    () => measurementsSorted.filter((m) => dateSet.has(m.date)),
    [measurementsSorted, dateSet],
  )
  const workoutsInRange = useMemo(
    () => workoutSessions.filter((w) => dateSet.has(w.date)),
    [workoutSessions, dateSet],
  )
  const activityInRange = useMemo(
    () => exercises.filter((e) => dateSet.has(e.date)),
    [exercises, dateSet],
  )

  /* ---------- per-tab derived data ---------- */
  const mealPie = useMemo(() => {
    const rows = mealTypeShares(mealsInRange, customFoods).filter((r) => r.calories > 0)
    const total = rows.reduce((acc, r) => acc + r.calories, 0)
    return {
      rows,
      total,
      chart: rows.map((r) => ({ ...r, pct: total > 0 ? Math.round((r.calories / total) * 100) : 0 })),
    }
  }, [mealsInRange, customFoods])

  const topFoodItems = useMemo(() => topFoods(mealsInRange, customFoods, 8), [mealsInRange, customFoods])

  const macroTotals = useMemo(() => {
    const pk = summary.avgProtein * 4
    const ck = summary.avgCarbs * 4
    const fk = summary.avgFat * 9
    const total = pk + ck + fk
    return {
      total,
      pPct: total > 0 ? Math.round((pk / total) * 100) : 0,
      cPct: total > 0 ? Math.round((ck / total) * 100) : 0,
      fPct: total > 0 ? Math.round((fk / total) * 100) : 0,
    }
  }, [summary.avgProtein, summary.avgCarbs, summary.avgFat])

  const weightChart = useMemo(
    () =>
      weightsInRange.map((w) => ({
        label: w.date.slice(5),
        fullDate: w.date,
        kg: w.kg,
      })),
    [weightsInRange],
  )
  const weightFirst = weightsInRange[0]?.kg
  const weightLatest = weightsInRange[weightsInRange.length - 1]?.kg
  const weightChange =
    weightFirst != null && weightLatest != null ? weightLatest - weightFirst : null

  const measurementChart = useMemo(
    () =>
      measurementsInRange.map((m) => ({
        label: fmtDateLabel(m.date),
        ...Object.fromEntries(MEASUREMENT_LINES.map((f) => [f.key, m[f.key] ?? null])),
      })),
    [measurementsInRange],
  )
  const activeMeasurementLines = MEASUREMENT_LINES.filter((f) =>
    measurementsInRange.some((m) => (m[f.key] ?? 0) > 0),
  )
  const latestMeasurement = measurementsInRange[measurementsInRange.length - 1]

  const activityRows = useMemo(() => activitySummary(activityInRange), [activityInRange])
  const exerciseVols = useMemo(() => exerciseVolumes(workoutsInRange), [workoutsInRange])
  const maxExerciseVolume = exerciseVols[0]?.volume ?? 0

  const prs = useMemo(() => computePRs(workoutSessions), [workoutSessions])

  const sessionChart = useMemo(() => {
    const sorted = [...workoutsInRange].sort((a, b) => (a.date < b.date ? -1 : 1))
    return sorted.map((s, i) => {
      let volume = 0
      let sets = 0
      for (const ex of s.exercises ?? []) {
        for (const set of ex.sets ?? []) {
          if (!set.completed) continue
          sets += 1
          volume += (Number.isFinite(set.weightKg) ? set.weightKg : 0) * (Number.isFinite(set.reps) ? set.reps : 0)
        }
      }
      return {
        id: s.id || `${s.date}-${i}`,
        label: s.date.slice(5),
        date: s.date,
        name: s.name || 'Workout',
        volume: Math.round(volume),
        sets,
        exercises: s.exercises?.length ?? 0,
        minutes: s.durationMinutes || 0,
      }
    })
  }, [workoutsInRange])

  const records = useMemo(
    () => collectRecords({ ...src, measurements }),
    [src, measurements],
  )
  const [recordKind, setRecordKind] = useState<'all' | RecordKind>('all')
  const [recordQuery, setRecordQuery] = useState('')
  const [recordLimit, setRecordLimit] = useState(60)

  const kindCounts = useMemo(() => {
    const counts: Partial<Record<RecordKind, number>> = {}
    for (const r of records) counts[r.kind] = (counts[r.kind] ?? 0) + 1
    return counts
  }, [records])

  const filteredRecords = useMemo(() => {
    const q = recordQuery.trim().toLowerCase()
    return records.filter((r) => {
      if (recordKind !== 'all' && r.kind !== recordKind) return false
      if (!q) return true
      return (
        r.title.toLowerCase().includes(q) ||
        r.detail.toLowerCase().includes(q) ||
        r.value.toLowerCase().includes(q) ||
        r.date.includes(q)
      )
    })
  }, [records, recordKind, recordQuery])

  const visibleRecords = filteredRecords.slice(0, recordLimit)

  const hasAnyMeals = mealEntries.length > 0
  const hasAnyWater = waterEntries.length > 0
  const hasAnyActivity = exercises.length > 0
  const hasAnySteps = Object.values(steps).some((v) => v > 0)

  const rangeLabel = RANGES.find((r) => r.key === range)?.label ?? '30D'

  return (
    <div>
      <PageHeader
        title="Stats & Charts"
        subtitle="All your records in one visual dashboard — nutrition, water, weight, measurements and workouts"
        right={
          <div className="flex rounded-xl border border-border bg-tile p-1">
            {RANGES.map((r) => (
              <button
                key={r.key}
                onClick={() => setRange(r.key)}
                className={`press cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  range === r.key ? 'bg-accent text-white' : 'text-muted hover:text-text'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        }
      />

      {/* Tabs */}
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {TABS.map((t) => {
          const Icon = t.icon
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`press inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold transition-all duration-150 ${
                tab === t.key
                  ? 'border-accent bg-accent-dim text-accent'
                  : 'border-border bg-tile text-muted hover:text-text'
              }`}
            >
              <Icon size={14} />
              {t.label}
            </button>
          )
        })}
      </div>

      {/* ============================ OVERVIEW ============================ */}
      {tab === 'overview' && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              icon={<Flame size={20} />}
              label="Avg daily calories"
              value={summary.calDays > 0 ? `${fmtNum(Math.round(summary.avgCalories))} kcal` : '—'}
              sub={
                targets.calories > 0
                  ? `Target ${fmtNum(targets.calories)} kcal · ${summary.daysWithinTarget} days on target`
                  : summary.calDays > 0
                    ? `${summary.calDays} days logged`
                    : 'No meals logged in this range'
              }
            />
            <StatCard
              icon={<CalendarCheck size={20} />}
              label="Days tracked"
              value={`${summary.calDays} / ${days.length}`}
              sub={`${summary.mealsLogged} meals logged · ${summary.calDays} days with food`}
            />
            <StatCard
              icon={<TrendingUp size={20} />}
              label="Avg protein"
              value={summary.calDays > 0 ? `${fmtNum(Math.round(summary.avgProtein))} g` : '—'}
              sub={
                targets.protein > 0
                  ? `Goal ${fmtNum(targets.protein)} g per day`
                  : 'No protein goal set'
              }
            />
            <StatCard
              icon={<Droplets size={20} />}
              label="Avg water"
              value={summary.waterDays > 0 ? `${fmtNum(Math.round(summary.avgWater))} ml` : '—'}
              sub={
                profile.waterTarget > 0
                  ? `Goal ${fmtNum(profile.waterTarget)} ml · met on ${summary.waterGoalDays} days`
                  : 'No water goal set'
              }
            />
            <StatCard
              icon={<Dumbbell size={20} />}
              label="Workouts"
              value={`${summary.sessions}`}
              sub={`${fmtNum(summary.totalVolume)} kg lifted · ${summary.totalSets} sets`}
            />
            <StatCard
              icon={<Zap size={20} />}
              label="Activity"
              value={`${fmtNum(summary.totalMinutes)} min`}
              sub={`${fmtNum(summary.totalBurned)} kcal burned`}
            />
            <StatCard
              icon={<Scale size={20} />}
              label="Weight change"
              value={weightChange == null ? '—' : `${signed(weightChange)} kg`}
              sub={
                weightLatest != null
                  ? `Now ${fmtNum(weightLatest, 1)} kg · start ${fmtNum(weightFirst ?? weightLatest, 1)} kg`
                  : 'No weigh-ins in this range'
              }
            />
            <StatCard
              icon={<Footprints size={20} />}
              label="Steps"
              value={summary.stepDays > 0 ? fmtNum(summary.totalSteps) : '—'}
              sub={
                summary.stepDays > 0
                  ? `Avg ${fmtNum(Math.round(summary.avgSteps))} / day`
                  : 'No steps logged in this range'
              }
            />
          </div>

          {/* Energy balance */}
          <ChartCard
            title="Calories In vs Out"
            subtitle="Food eaten compared with activity calories burned each day"
          >
            {!hasAnyMeals && !hasAnyActivity ? (
              <ChartEmpty
                icon={<Flame size={22} />}
                title="Nothing logged yet"
                desc="Log meals and activities to see your daily energy balance."
                to="/diary"
                cta="Open diary"
              />
            ) : (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={days} margin={{ top: 8, right: 4, left: -14, bottom: 0 }} barGap={2}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} minTickGap={24} />
                    <YAxis tick={axisTick} axisLine={false} tickLine={false} />
                    <Tooltip
                      cursor={{ fill: 'rgba(53, 198, 160, 0.08)' }}
                      contentStyle={chartTooltipStyle}
                      formatter={(value, name) => [
                        `${fmtNum(Number(value))} kcal`,
                        name === 'calories' ? 'Consumed' : 'Burned',
                      ]}
                    />
                    <Bar dataKey="calories" fill="var(--color-accent)" radius={[6, 6, 0, 0]} maxBarSize={22} />
                    <Bar dataKey="burned" fill="var(--color-fat)" radius={[6, 6, 0, 0]} maxBarSize={22} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-accent" /> Consumed
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[var(--color-fat)]" /> Burned
              </span>
              <span className="ml-auto">
                Net average:{' '}
                <span className="font-semibold text-text">
                  {summary.calDays > 0
                    ? `${fmtNum(Math.round(summary.avgCalories - summary.totalBurned / days.length))} kcal / day`
                    : '—'}
                </span>
              </span>
            </div>
          </ChartCard>

          {/* All-time records overview */}
          <Card>
            <h3 className="mb-1 font-bold text-text">All-time Records</h3>
            <p className="mb-4 text-xs text-muted">
              Total entries saved in every tracker — tap a tracker to see or add more.
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: 'Meals logged', value: mealEntries.length, icon: <UtensilsCrossed size={18} />, to: '/diary' },
                { label: 'Water logs', value: waterEntries.length, icon: <GlassWater size={18} />, to: '/water' },
                { label: 'Weigh-ins', value: weights.length, icon: <Scale size={18} />, to: '/weight' },
                { label: 'Measurements', value: measurements.length, icon: <Ruler size={18} />, to: '/measurements' },
                { label: 'Workouts', value: workoutSessions.length, icon: <Dumbbell size={18} />, to: '/workout' },
                { label: 'Activities', value: exercises.length, icon: <Zap size={18} />, to: '/activity' },
                {
                  label: 'Days with steps',
                  value: Object.values(steps).filter((v) => v > 0).length,
                  icon: <Footprints size={18} />,
                  to: '/activity',
                },
                { label: 'Recipes saved', value: recipes.length, icon: <ClipboardList size={18} />, to: '/recipes' },
              ].map((item) => (
                <Link
                  key={item.label}
                  to={item.to}
                  className="press flex items-center gap-3 rounded-2xl border border-border bg-tile p-3.5 transition-colors hover:bg-tile-hover"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-dim text-accent">
                    {item.icon}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-lg font-extrabold leading-tight text-text">
                      {fmtNum(item.value)}
                    </span>
                    <span className="block truncate text-xs text-muted">{item.label}</span>
                  </span>
                </Link>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* ============================ NUTRITION ============================ */}
      {tab === 'nutrition' && (
        <div className="space-y-5">
          {!hasAnyMeals ? (
            <Card>
              <EmptyState
                icon={<UtensilsCrossed size={22} />}
                title="No meals logged yet"
                desc="Log foods in your diary to see calorie trends, macro splits and your most-eaten foods here."
                action={
                  <Link to="/diary">
                    <Button size="sm">Open diary</Button>
                  </Link>
                }
              />
            </Card>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  icon={<Flame size={20} />}
                  label={`Avg calories (${rangeLabel})`}
                  value={summary.calDays > 0 ? `${fmtNum(Math.round(summary.avgCalories))} kcal` : '—'}
                  sub={targets.calories > 0 ? `Target ${fmtNum(targets.calories)} kcal` : 'No target set'}
                />
                <StatCard
                  icon={<TrendingUp size={20} />}
                  label="Avg protein"
                  value={summary.calDays > 0 ? `${fmtNum(Math.round(summary.avgProtein))} g` : '—'}
                  sub={targets.protein > 0 ? `Goal ${fmtNum(targets.protein)} g` : 'No protein goal'}
                />
                <StatCard
                  icon={<ChartPie size={20} />}
                  label="Avg carbs / fats"
                  value={
                    summary.calDays > 0
                      ? `${fmtNum(Math.round(summary.avgCarbs))} g / ${fmtNum(Math.round(summary.avgFat))} g`
                      : '—'
                  }
                  sub="Daily average grams"
                />
                <StatCard
                  icon={<CalendarCheck size={20} />}
                  label="Days on target"
                  value={targets.calories > 0 ? `${summary.daysWithinTarget} days` : '—'}
                  sub={
                    targets.calories > 0
                      ? 'Within ±10% of calorie goal'
                      : 'Set a calorie goal in Profile'
                  }
                />
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <ChartCard
                  title="Daily Calories"
                  subtitle="Each bar is one day — the dashed line is your target"
                >
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={days} margin={{ top: 8, right: 4, left: -14, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                        <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} minTickGap={24} />
                        <YAxis tick={axisTick} axisLine={false} tickLine={false} domain={[0, calorieAxisMax]} />
                        <Tooltip
                          cursor={{ fill: 'rgba(53, 198, 160, 0.08)' }}
                          contentStyle={chartTooltipStyle}
                          formatter={(value) => [`${fmtNum(Number(value))} kcal`, 'Consumed']}
                        />
                        {targets.calories > 0 && (
                          <ReferenceLine
                            y={targets.calories}
                            stroke="var(--color-protein)"
                            strokeDasharray="6 4"
                            label={{ value: 'Target', position: 'insideTopRight', fill: 'var(--color-protein)', fontSize: 11 }}
                          />
                        )}
                        <Bar dataKey="calories" radius={[6, 6, 0, 0]} maxBarSize={26}>
                          {days.map((d) => (
                            <Cell
                              key={d.date}
                              fill={
                                targets.calories > 0 && d.calories > targets.calories
                                  ? 'var(--color-fat)'
                                  : 'var(--color-accent)'
                              }
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </ChartCard>

                <ChartCard
                  title="Macros Over Time"
                  subtitle="Protein, carbs and fat (grams) each day"
                >
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={days} margin={{ top: 8, right: 4, left: -14, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                        <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} minTickGap={24} />
                        <YAxis tick={axisTick} axisLine={false} tickLine={false} />
                        <Tooltip
                          contentStyle={chartTooltipStyle}
                          formatter={(value, name) => [`${fmtNum(Number(value))} g`, String(name)]}
                        />
                        <Line type="monotone" dataKey="protein" name="Protein" stroke="var(--color-protein)" strokeWidth={2.5} dot={false} />
                        <Line type="monotone" dataKey="carbs" name="Carbs" stroke="var(--color-carbs)" strokeWidth={2.5} dot={false} />
                        <Line type="monotone" dataKey="fat" name="Fat" stroke="var(--color-fat)" strokeWidth={2.5} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-protein" /> Protein
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-carbs" /> Carbs
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-fat" /> Fat
                    </span>
                  </div>
                </ChartCard>

                <ChartCard
                  title="Macro Distribution"
                  subtitle="Share of your average daily calories from each macro"
                >
                  {macroTotals.total > 0 ? (
                    <div className="flex h-64 flex-col items-center justify-center gap-5 sm:flex-row sm:gap-8">
                      <MacroRing
                        p={macroTotals.pPct}
                        c={macroTotals.cPct}
                        f={macroTotals.fPct}
                        size={140}
                        stroke={14}
                      >
                        <span className="text-lg font-extrabold text-text">
                          {fmtNum(Math.round(summary.avgCalories))}
                        </span>
                        <span className="text-[10px] font-medium text-muted">kcal / day avg</span>
                      </MacroRing>
                      <div className="w-full max-w-[220px] space-y-2.5">
                        {[
                          { name: 'Protein', grams: summary.avgProtein, pct: macroTotals.pPct, dot: 'bg-protein' },
                          { name: 'Carbs', grams: summary.avgCarbs, pct: macroTotals.cPct, dot: 'bg-carbs' },
                          { name: 'Fats', grams: summary.avgFat, pct: macroTotals.fPct, dot: 'bg-fat' },
                        ].map((m) => (
                          <div
                            key={m.name}
                            className="flex items-center justify-between gap-3 rounded-xl bg-tile px-3 py-2 text-sm"
                          >
                            <span className="flex items-center gap-2 text-muted">
                              <span className={`h-2.5 w-2.5 rounded-full ${m.dot}`} />
                              {m.name}
                            </span>
                            <span className="font-bold text-text">
                              {fmtNum(m.grams)}g · {m.pct}%
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <ChartEmpty
                      icon={<ChartPie size={22} />}
                      title="No macro data in this range"
                      desc="Log meals in the diary to see your macro split."
                      to="/diary"
                      cta="Open diary"
                    />
                  )}
                </ChartCard>

                <ChartCard
                  title="Calories by Meal"
                  subtitle="Which meal contributes most to your daily calories"
                >
                  {mealPie.chart.length > 0 ? (
                    <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center sm:gap-8">
                      <div className="h-56 w-full max-w-[240px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={mealPie.chart}
                              dataKey="calories"
                              nameKey="label"
                              innerRadius={52}
                              outerRadius={84}
                              paddingAngle={2}
                              stroke="none"
                            >
                              {mealPie.chart.map((m, i) => (
                                <Cell key={m.mealType} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip
                              contentStyle={chartTooltipStyle}
                              formatter={(value, name) => [`${fmtNum(Number(value))} kcal`, String(name)]}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="w-full max-w-[220px] space-y-2.5">
                        {mealPie.chart.map((m, i) => (
                          <div
                            key={m.mealType}
                            className="flex items-center justify-between gap-3 rounded-xl bg-tile px-3 py-2 text-sm"
                          >
                            <span className="flex items-center gap-2 text-muted">
                              <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}
                              />
                              {m.label}
                            </span>
                            <span className="font-bold text-text">
                              {fmtNum(m.calories)} kcal{' '}
                              <span className="text-xs font-semibold text-muted">· {m.pct}%</span>
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <ChartEmpty
                      icon={<ChartPie size={22} />}
                      title="No meals in this range"
                      desc="Try a wider time range or log a meal."
                      to="/diary"
                      cta="Open diary"
                    />
                  )}
                </ChartCard>
              </div>

              <Card>
                <h3 className="mb-1 font-bold text-text">Most Logged Foods</h3>
                <p className="mb-4 text-xs text-muted">Top foods by total calories in the selected range</p>
                {topFoodItems.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted">No foods logged in this range.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-border text-xs uppercase tracking-wider text-muted">
                          <th className="pb-3 pr-4 font-semibold">Food</th>
                          <th className="pb-3 pr-4 font-semibold">Servings</th>
                          <th className="pb-3 pr-4 font-semibold">Calories</th>
                          <th className="pb-3 pr-4 font-semibold">Protein</th>
                          <th className="pb-3 pr-4 font-semibold">Carbs</th>
                          <th className="pb-3 font-semibold">Fat</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/50">
                        {topFoodItems.map((f) => (
                          <tr key={f.foodId} className="hover:bg-tile/60">
                            <td className="py-3 pr-4 font-medium text-text">{f.name}</td>
                            <td className="py-3 pr-4 text-muted">
                              {fmtNum(f.servings, 1)}× <span className="text-xs">({f.count} logs)</span>
                            </td>
                            <td className="py-3 pr-4 font-bold text-text">{fmtNum(f.calories)} kcal</td>
                            <td className="py-3 pr-4 text-protein">{fmtNum(f.protein)} g</td>
                            <td className="py-3 pr-4 text-carbs">{fmtNum(f.carbs)} g</td>
                            <td className="py-3 text-fat-ink">{fmtNum(f.fat)} g</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            </>
          )}
        </div>
      )}

      {/* ============================ BODY ============================ */}
      {tab === 'body' && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              icon={<Scale size={20} />}
              label="Current weight"
              value={weightLatest != null ? `${fmtNum(weightLatest, 1)} kg` : '—'}
              sub={weightLatest != null ? `Last logged ${fmtDateLabel(weightsInRange[weightsInRange.length - 1].date)}` : 'No weigh-ins in this range'}
            />
            <StatCard
              icon={<Target size={20} />}
              label="Target weight"
              value={profile.targetWeightKg > 0 ? `${fmtNum(profile.targetWeightKg, 1)} kg` : '—'}
              sub={
                profile.targetWeightKg > 0 && weightLatest != null
                  ? `${fmtNum(Math.abs(weightLatest - profile.targetWeightKg), 1)} kg to go`
                  : 'Set a target in Profile'
              }
            />
            <StatCard
              icon={
                weightChange != null && weightChange < 0 ? (
                  <TrendingDown size={20} />
                ) : weightChange != null && weightChange > 0 ? (
                  <TrendingUp size={20} />
                ) : (
                  <Scale size={20} />
                )
              }
              label="Weight change"
              value={weightChange == null ? '—' : `${signed(weightChange)} kg`}
              sub={
                weightFirst != null && weightLatest != null
                  ? `Start ${fmtNum(weightFirst, 1)} → ${fmtNum(weightLatest, 1)} kg`
                  : 'Needs at least one weigh-in'
              }
            />
            <StatCard
              icon={<Ruler size={20} />}
              label="Measurement records"
              value={`${measurementsInRange.length}`}
              sub={
                latestMeasurement
                  ? `Latest ${fmtDateLabel(latestMeasurement.date)}`
                  : 'No measurements in this range'
              }
            />
          </div>

          <ChartCard
            title="Weight Trend"
            subtitle="Every weigh-in in the selected range — dashed line is your target"
          >
            {weightChart.length === 0 ? (
              <ChartEmpty
                icon={<Scale size={22} />}
                title="No weigh-ins in this range"
                desc={
                  weightsSorted.length > 0
                    ? 'Switch to a wider range (e.g. All) or log a new weigh-in.'
                    : 'Log your first weigh-in to see your weight trend here.'
                }
                to="/weight"
                cta="Log weight"
              />
            ) : (
              <>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={weightChart} margin={{ top: 10, right: 6, left: -14, bottom: 0 }}>
                      <defs>
                        <linearGradient id="statsWeightFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--color-accent-alt)" stopOpacity={0.4} />
                          <stop offset="100%" stopColor="var(--color-accent-alt)" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                      <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} minTickGap={24} />
                      <YAxis tick={axisTick} axisLine={false} tickLine={false} domain={['dataMin - 1', 'dataMax + 1']} />
                      <Tooltip
                        contentStyle={chartTooltipStyle}
                        labelFormatter={(_, payload) =>
                          payload && payload[0] ? `${payload[0].payload.fullDate}` : ''
                        }
                        formatter={(value) => [`${fmtNum(Number(value), 1)} kg`, 'Weight']}
                      />
                      {profile.targetWeightKg > 0 && (
                        <ReferenceLine
                          y={profile.targetWeightKg}
                          stroke="var(--color-water)"
                          strokeDasharray="6 4"
                          label={{ value: 'Target', position: 'insideTopRight', fill: 'var(--color-water)', fontSize: 11 }}
                        />
                      )}
                      <Area
                        type="monotone"
                        dataKey="kg"
                        stroke="var(--color-accent-alt)"
                        strokeWidth={2.5}
                        fill="url(#statsWeightFill)"
                        dot={{ r: 3.5, fill: 'var(--color-accent-alt)', strokeWidth: 0 }}
                        activeDot={{ r: 5.5 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                  <span>{weightsInRange.length} weigh-in{weightsInRange.length === 1 ? '' : 's'}</span>
                  {weightFirst != null && weightLatest != null && (
                    <span>
                      First {fmtNum(weightFirst, 1)} kg → latest {fmtNum(weightLatest, 1)} kg
                    </span>
                  )}
                </div>
              </>
            )}
          </ChartCard>

          <ChartCard
            title="Body Measurements"
            subtitle="Chest, waist, hips, biceps, thighs and neck over time (cm)"
          >
            {measurementsInRange.length === 0 || activeMeasurementLines.length === 0 ? (
              <ChartEmpty
                icon={<Ruler size={22} />}
                title="No measurements in this range"
                desc={
                  measurementsSorted.length > 0
                    ? 'Switch to a wider range or log new measurements.'
                    : 'Log your chest, waist, hips, biceps and thighs to see the trend chart.'
                }
                to="/measurements"
                cta="Log measurements"
              />
            ) : (
              <>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={measurementChart} margin={{ top: 10, right: 8, left: -14, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                      <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} minTickGap={24} />
                      <YAxis tick={axisTick} axisLine={false} tickLine={false} domain={['dataMin - 2', 'dataMax + 2']} />
                      <Tooltip
                        contentStyle={chartTooltipStyle}
                        formatter={(value, name) => {
                          const field = MEASUREMENT_LINES.find((f) => f.key === name)
                          return value == null
                            ? ['—', field?.label ?? String(name)]
                            : [`${fmtNum(Number(value), 1)} cm`, field?.label ?? String(name)]
                        }}
                      />
                      {activeMeasurementLines.map((f) => (
                        <Line
                          key={f.key}
                          type="monotone"
                          dataKey={f.key}
                          name={f.key}
                          stroke={f.color}
                          strokeWidth={2.5}
                          dot={{ r: 3, fill: f.color, strokeWidth: 0 }}
                          activeDot={{ r: 5 }}
                          connectNulls
                        />
                      ))}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
                  {activeMeasurementLines.map((f) => (
                    <span key={f.key} className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: f.color }} />
                      {f.label}
                    </span>
                  ))}
                </div>
              </>
            )}
          </ChartCard>

          {latestMeasurement && (
            <Card>
              <h3 className="mb-1 font-bold text-text">Latest Measurements</h3>
              <p className="mb-4 text-xs text-muted">
                Logged {fmtDateLabel(latestMeasurement.date)} — values in cm
              </p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {MEASUREMENT_LINES.map((f) => {
                  const value = latestMeasurement[f.key]
                  return (
                    <div key={f.key} className="rounded-xl border border-border bg-tile px-4 py-3">
                      <p className="text-xs font-medium text-muted">{f.label}</p>
                      <p className="mt-0.5 text-lg font-extrabold text-text">
                        {value != null ? `${fmtNum(value, 1)} cm` : '—'}
                      </p>
                    </div>
                  )
                })}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* ============================ ACTIVITY ============================ */}
      {tab === 'activity' && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              icon={<Zap size={20} />}
              label="Active minutes"
              value={`${fmtNum(summary.totalMinutes)} min`}
              sub={`${activityInRange.length} activitie${activityInRange.length === 1 ? '' : 's'} logged`}
            />
            <StatCard
              icon={<Flame size={20} />}
              label="Calories burned"
              value={`${fmtNum(summary.totalBurned)} kcal`}
              sub={`${fmtNum(summary.totalMinutes > 0 ? Math.round(summary.totalBurned / days.length) : 0)} kcal avg / day`}
            />
            <StatCard
              icon={<Footprints size={20} />}
              label="Total steps"
              value={summary.stepDays > 0 ? fmtNum(summary.totalSteps) : '—'}
              sub={
                summary.stepDays > 0
                  ? `Avg ${fmtNum(Math.round(summary.avgSteps))} steps / logged day`
                  : 'No steps in this range'
              }
            />
            <StatCard
              icon={<GlassWater size={20} />}
              label="Water drunk"
              value={summary.waterDays > 0 ? `${fmtNum(summary.totalWater)} ml` : '—'}
              sub={
                profile.waterTarget > 0
                  ? `Goal met on ${summary.waterGoalDays} of ${summary.waterDays || 0} logged days`
                  : `${summary.waterDays} day${summary.waterDays === 1 ? '' : 's'} logged`
              }
            />
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <ChartCard title="Daily Water Intake" subtitle="Millilitres per day against your daily goal">
              {!hasAnyWater || summary.waterDays === 0 ? (
                <ChartEmpty
                  icon={<Droplets size={22} />}
                  title="No water logged in this range"
                  desc="Log a glass of water to see your hydration trend."
                  to="/water"
                  cta="Log water"
                />
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={days} margin={{ top: 8, right: 4, left: -14, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                      <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} minTickGap={24} />
                      <YAxis tick={axisTick} axisLine={false} tickLine={false} />
                      <Tooltip
                        cursor={{ fill: 'rgba(53, 198, 160, 0.08)' }}
                        contentStyle={chartTooltipStyle}
                        formatter={(value) => [`${fmtNum(Number(value))} ml`, 'Water']}
                      />
                      {profile.waterTarget > 0 && (
                        <ReferenceLine
                          y={profile.waterTarget}
                          stroke="var(--color-accent)"
                          strokeDasharray="6 4"
                          label={{ value: 'Goal', position: 'insideTopRight', fill: 'var(--color-accent)', fontSize: 11 }}
                        />
                      )}
                      <Bar dataKey="water" radius={[6, 6, 0, 0]} maxBarSize={26}>
                        {days.map((d) => (
                          <Cell
                            key={d.date}
                            fill={
                              profile.waterTarget > 0 && d.water >= profile.waterTarget && d.water > 0
                                ? 'var(--color-accent)'
                                : 'var(--color-water)'
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </ChartCard>

            <ChartCard title="Daily Steps" subtitle="Steps recorded each day">
              {!hasAnySteps || summary.stepDays === 0 ? (
                <ChartEmpty
                  icon={<Footprints size={22} />}
                  title="No steps logged in this range"
                  desc="Add your steps on the Activity page to see the chart."
                  to="/activity"
                  cta="Log steps"
                />
              ) : (
                <>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={days} margin={{ top: 8, right: 4, left: -14, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                        <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} minTickGap={24} />
                        <YAxis tick={axisTick} axisLine={false} tickLine={false} />
                        <Tooltip
                          cursor={{ fill: 'rgba(53, 198, 160, 0.08)' }}
                          contentStyle={chartTooltipStyle}
                          formatter={(value) => [`${fmtNum(Number(value))} steps`, 'Steps']}
                        />
                        <Bar dataKey="steps" fill="var(--color-accent)" radius={[6, 6, 0, 0]} maxBarSize={26} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  {summary.bestStepDay && (
                    <p className="mt-3 text-xs text-muted">
                      Best day:{' '}
                      <span className="font-semibold text-text">
                        {fmtNum(summary.bestStepDay.steps)} steps
                      </span>{' '}
                      on {fmtDateLabel(summary.bestStepDay.date)}
                    </p>
                  )}
                </>
              )}
            </ChartCard>
          </div>

          <ChartCard title="Calories Burned" subtitle="Activity calories burned per day">
            {!hasAnyActivity || summary.totalBurned === 0 ? (
              <ChartEmpty
                icon={<Flame size={22} />}
                title="No activity logged in this range"
                desc="Log a workout, walk or run to see calories burned here."
                to="/activity"
                cta="Log activity"
              />
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={days} margin={{ top: 8, right: 4, left: -14, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} minTickGap={24} />
                    <YAxis tick={axisTick} axisLine={false} tickLine={false} />
                    <Tooltip
                      cursor={{ fill: 'rgba(53, 198, 160, 0.08)' }}
                      contentStyle={chartTooltipStyle}
                      formatter={(value, name) => [
                        name === 'burned'
                          ? `${fmtNum(Number(value))} kcal`
                          : `${fmtNum(Number(value))} min`,
                        name === 'burned' ? 'Burned' : 'Active minutes',
                      ]}
                    />
                    <Bar dataKey="burned" fill="var(--color-fat)" radius={[6, 6, 0, 0]} maxBarSize={26} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </ChartCard>

          <Card>
            <h3 className="mb-1 font-bold text-text">Activity Breakdown</h3>
            <p className="mb-4 text-xs text-muted">Totals by activity type in the selected range</p>
            {activityRows.length === 0 ? (
              <EmptyState
                icon={<Zap size={22} />}
                title="No activities logged"
                desc="Log exercises to see your breakdown by type."
                action={
                  <Link to="/activity">
                    <Button size="sm" variant="outline">
                      Log activity
                    </Button>
                  </Link>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs uppercase tracking-wider text-muted">
                      <th className="pb-3 pr-4 font-semibold">Activity</th>
                      <th className="pb-3 pr-4 font-semibold">Sessions</th>
                      <th className="pb-3 pr-4 font-semibold">Minutes</th>
                      <th className="pb-3 pr-4 font-semibold">Distance</th>
                      <th className="pb-3 font-semibold">Calories</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {activityRows.map((a) => (
                      <tr key={a.type} className="hover:bg-tile/60">
                        <td className="py-3 pr-4 font-medium text-text">{a.label}</td>
                        <td className="py-3 pr-4 text-muted">{a.sessions}</td>
                        <td className="py-3 pr-4 text-text">{fmtNum(a.minutes)} min</td>
                        <td className="py-3 pr-4 text-muted">
                          {a.distance > 0 ? `${fmtNum(a.distance, 1)} km` : '—'}
                        </td>
                        <td className="py-3 font-bold text-text">{fmtNum(a.calories)} kcal</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ============================ WORKOUTS ============================ */}
      {tab === 'workouts' && (
        <div className="space-y-5">
          {workoutSessions.length === 0 ? (
            <Card>
              <EmptyState
                icon={<Dumbbell size={22} />}
                title="No workouts logged yet"
                desc="Build a workout and finish it to see your volume, sets and personal records here."
                action={
                  <Link to="/workout">
                    <Button size="sm">Start a workout</Button>
                  </Link>
                }
              />
            </Card>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  icon={<Dumbbell size={20} />}
                  label="Workouts"
                  value={`${summary.sessions}`}
                  sub={`In the selected ${rangeLabel} range`}
                />
                <StatCard
                  icon={<TrendingUp size={20} />}
                  label="Total volume"
                  value={`${fmtNum(summary.totalVolume)} kg`}
                  sub="Weight × reps on completed sets"
                />
                <StatCard
                  icon={<CalendarCheck size={20} />}
                  label="Sets completed"
                  value={`${summary.totalSets}`}
                  sub={`${workoutsInRange.length} session${workoutsInRange.length === 1 ? '' : 's'} recorded`}
                />
                <StatCard
                  icon={<Trophy size={20} />}
                  label="Personal records"
                  value={`${prs.length}`}
                  sub="All-time best sessions per exercise"
                />
              </div>

              <ChartCard
                title="Volume per Workout"
                subtitle="Total kilos lifted (weight × reps) in each session"
              >
                {sessionChart.length === 0 ? (
                  <ChartEmpty
                    icon={<Dumbbell size={22} />}
                    title="No workouts in this range"
                    desc="Switch to a wider range or start a workout."
                    to="/workout"
                    cta="Start workout"
                  />
                ) : (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={sessionChart} margin={{ top: 8, right: 4, left: -14, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                        <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} minTickGap={16} />
                        <YAxis tick={axisTick} axisLine={false} tickLine={false} />
                        <Tooltip
                          cursor={{ fill: 'rgba(53, 198, 160, 0.08)' }}
                          contentStyle={chartTooltipStyle}
                          formatter={(value) => [`${fmtNum(Number(value))} kg`, 'Volume']}
                          labelFormatter={(_, payload) => {
                            const p = payload && payload[0] ? payload[0].payload : null
                            return p ? `${p.name} · ${p.date}` : ''
                          }}
                        />
                        <Bar dataKey="volume" fill="var(--color-accent)" radius={[6, 6, 0, 0]} maxBarSize={34} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </ChartCard>

              <div className="grid gap-5 lg:grid-cols-2">
                <Card>
                  <h3 className="mb-1 font-bold text-text">Top Exercises by Volume</h3>
                  <p className="mb-4 text-xs text-muted">Where most of your lifting volume comes from</p>
                  {exerciseVols.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted">
                      No completed sets in this range.
                    </p>
                  ) : (
                    <ul className="space-y-2.5">
                      {exerciseVols.slice(0, 8).map((v) => {
                        const pct = maxExerciseVolume > 0 ? Math.round((v.volume / maxExerciseVolume) * 100) : 0
                        return (
                          <li key={v.exerciseId} className="rounded-xl border border-border bg-tile px-3.5 py-3">
                            <div className="flex items-center justify-between gap-2 text-sm">
                              <span className="font-semibold text-text">{v.name}</span>
                              <span className="shrink-0 font-bold text-text">
                                {v.volume > 0 ? `${fmtNum(v.volume)} kg` : `${v.sets} sets`}
                              </span>
                            </div>
                            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-border">
                              <div
                                className="h-full rounded-full bg-accent"
                                style={{ width: `${Math.max(3, pct)}%` }}
                              />
                            </div>
                            <p className="mt-1.5 text-xs text-muted">
                              {v.sets} sets · {v.reps} reps · {v.sessions} session{v.sessions === 1 ? '' : 's'}
                              {v.maxWeight > 0 ? ` · best ${fmtNum(v.maxWeight, 1)} kg` : ''}
                            </p>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </Card>

                <Card>
                  <h3 className="mb-1 flex items-center gap-2 font-bold text-text">
                    <Trophy size={17} className="text-accent" /> Personal Records
                  </h3>
                  <p className="mb-4 text-xs text-muted">
                    Highest-volume session per exercise (all time) — top set weight × reps, sets, and total volume across completed sets
                  </p>
                  {prs.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted">
                      Complete workout sets to set your first personal record.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b border-border text-xs uppercase tracking-wider text-muted">
                            <th className="pb-3 pr-3 font-semibold">Exercise</th>
                            <th className="pb-3 pr-3 font-semibold">Best set</th>
                            <th className="pb-3 pr-3 font-semibold">Sets</th>
                            <th className="pb-3 pr-3 font-semibold">Volume</th>
                            <th className="pb-3 font-semibold">Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/50">
                          {prs.slice(0, 10).map((p) => (
                            <tr key={p.exerciseId} className="hover:bg-tile/60">
                              <td className="py-2.5 pr-3 font-medium text-text">{p.exerciseName}</td>
                              <td className="py-2.5 pr-3 font-bold text-text">
                                {p.weightKg > 0 ? `${fmtNum(p.weightKg, 1)} kg × ${p.reps}` : `Bodyweight × ${p.reps}`}
                              </td>
                              <td className="py-2.5 pr-3 font-bold text-text">{p.sets}</td>
                              <td className="py-2.5 pr-3 text-muted">{fmtNum(Math.round(p.volume))} kg</td>
                              <td className="py-2.5 text-xs text-muted">{p.date}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </Card>
              </div>

              <Card>
                <h3 className="mb-1 font-bold text-text">Workout History</h3>
                <p className="mb-4 text-xs text-muted">Every session in the selected range</p>
                {sessionChart.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted">No workout sessions in this range.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-border text-xs uppercase tracking-wider text-muted">
                          <th className="pb-3 pr-4 font-semibold">Date</th>
                          <th className="pb-3 pr-4 font-semibold">Workout</th>
                          <th className="pb-3 pr-4 font-semibold">Exercises</th>
                          <th className="pb-3 pr-4 font-semibold">Sets</th>
                          <th className="pb-3 pr-4 font-semibold">Volume</th>
                          <th className="pb-3 font-semibold">Duration</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/50">
                        {[...sessionChart].reverse().map((s) => (
                          <tr key={s.id} className="hover:bg-tile/60">
                            <td className="whitespace-nowrap py-3 pr-4 text-xs text-muted">
                              {fmtDateLabel(s.date)}
                            </td>
                            <td className="py-3 pr-4 font-medium text-text">{s.name}</td>
                            <td className="py-3 pr-4 text-muted">{s.exercises}</td>
                            <td className="py-3 pr-4 text-text">{s.sets}</td>
                            <td className="py-3 pr-4 font-bold text-text">{fmtNum(s.volume)} kg</td>
                            <td className="py-3 text-muted">{s.minutes > 0 ? `${s.minutes} min` : '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            </>
          )}
        </div>
      )}

      {/* ============================ ALL RECORDS ============================ */}
      {tab === 'records' && (
        <div className="space-y-5">
          <Card>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-text">All Records</h3>
                <p className="text-xs text-muted">
                  {filteredRecords.length} record{filteredRecords.length === 1 ? '' : 's'} found
                  {records.length !== filteredRecords.length ? ` out of ${records.length} total` : ''}
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <ListFilter
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                />
                <input
                  value={recordQuery}
                  onChange={(e) => {
                    setRecordQuery(e.target.value)
                    setRecordLimit(60)
                  }}
                  placeholder="Search records…"
                  className="h-10 w-full rounded-xl border border-border bg-tile pl-9 pr-3 text-sm text-text outline-none transition-colors focus:border-accent/60"
                />
              </div>
            </div>

            {/* Kind filter chips */}
            <div className="mb-4 flex flex-wrap gap-2">
              <button
                onClick={() => {
                  setRecordKind('all')
                  setRecordLimit(60)
                }}
                className={`press cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  recordKind === 'all'
                    ? 'border-accent bg-accent-dim text-accent'
                    : 'border-border bg-tile text-muted hover:text-text'
                }`}
              >
                All ({records.length})
              </button>
              {(Object.keys(RECORD_KIND_META) as RecordKind[]).map((k) => (
                <button
                  key={k}
                  onClick={() => {
                    setRecordKind(k)
                    setRecordLimit(60)
                  }}
                  className={`press cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    recordKind === k
                      ? 'border-accent bg-accent-dim text-accent'
                      : 'border-border bg-tile text-muted hover:text-text'
                  }`}
                >
                  {RECORD_KIND_META[k].label} ({kindCounts[k] ?? 0})
                </button>
              ))}
            </div>

            {filteredRecords.length === 0 ? (
              <EmptyState
                icon={<ClipboardList size={22} />}
                title={records.length === 0 ? 'No records yet' : 'No matching records'}
                desc={
                  records.length === 0
                    ? 'Start logging meals, water, weigh-ins, measurements, activities or workouts — every entry will appear here.'
                    : 'Try a different filter or search term.'
                }
              />
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-border text-xs uppercase tracking-wider text-muted">
                        <th className="pb-3 pr-4 font-semibold">Date</th>
                        <th className="pb-3 pr-4 font-semibold">Type</th>
                        <th className="pb-3 pr-4 font-semibold">Record</th>
                        <th className="pb-3 font-semibold">Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {visibleRecords.map((r) => (
                        <tr key={r.id} className="hover:bg-tile/60">
                          <td className="whitespace-nowrap py-3 pr-4 text-xs text-muted">
                            {fmtDateLabel(r.date)}
                            {r.time ? ` · ${r.time}` : ''}
                          </td>
                          <td className="py-3 pr-4">
                            <span className="inline-block rounded-full bg-accent-dim px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent">
                              {RECORD_KIND_META[r.kind].label}
                            </span>
                          </td>
                          <td className="py-3 pr-4">
                            <p className="font-medium text-text">{r.title}</p>
                            {r.detail && <p className="text-xs text-muted">{r.detail}</p>}
                          </td>
                          <td className="whitespace-nowrap py-3 font-bold text-text">{r.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
                  <span>
                    Showing {visibleRecords.length} of {filteredRecords.length} record
                    {filteredRecords.length === 1 ? '' : 's'}
                  </span>
                  {visibleRecords.length < filteredRecords.length && (
                    <Button size="sm" variant="outline" onClick={() => setRecordLimit((n) => n + 60)}>
                      Show more
                    </Button>
                  )}
                </div>
              </>
            )}
          </Card>
        </div>
      )}
    </div>
  )
}

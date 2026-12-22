import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bike,
  BookOpen,
  Check,
  ChevronRight,
  Dumbbell,
  Flame,
  Layout as LayoutIcon,
  Plus,
  Salad,
  Scale as ScaleIcon,
  ScanLine,
  Target,
  UtensilsCrossed,
  Zap,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Button, Card, EmptyState, ProgressBar, ProgressRing, StatCard } from '../components/ui'
import { FoodImage } from '../components/FoodImage'
import { WaterDropIcon } from '../components/WaterDropIcon'
import { axisTick, chartTooltipStyle, gridStroke } from '../components/chartTheme'
import { useApp } from '../store/AppContext'
import { tapSoft, tapSuccess } from '../utils/haptics'
import { MEAL_TYPES, type MealType } from '../types'
import { fmtWeekday, isToday, lastNDays } from '../utils/date'
import { healthStreak } from '../utils/streak'
import { burnedOn, dayMacros, fmtNum, macroTargets, mealMacros, waterOn, waterProgressPct } from '../utils/nutrition'
import { EXERCISE_IMAGES } from '../utils/exerciseImages'

export default function Dashboard() {
  const {
    profile,
    mealEntries,
    waterEntries,
    exercises,
    weights,
    workoutSessions,
    customFoods,
    healthStreakDates,
    toggleHealthStreak,
  } = useApp()
  const navigate = useNavigate()

  const today = useMemo(() => lastNDays(1)[0], [])
  const streak = healthStreak(healthStreakDates, today)
  const loggedToday = healthStreakDates.includes(today)
  const targets = macroTargets(profile)
  const consumed = dayMacros(mealEntries, today, customFoods)
  const burned = burnedOn(exercises, today, workoutSessions)
  const water = waterOn(waterEntries, today)
  const hasWaterGoal = Number.isFinite(profile.waterTarget) && profile.waterTarget > 0
  const waterPct = waterProgressPct(water, profile.waterTarget)
  const remaining = Math.max(0, Math.round(targets.calories - consumed.calories))
  const calorieProgress = targets.calories > 0
    ? Math.min(100, Math.max(0, (consumed.calories / targets.calories) * 100))
    : 0

  const weekChart = useMemo(
    () =>
      lastNDays(7).map((date) => ({
        date,
        label: isToday(date) ? 'Today' : fmtWeekday(date),
        calories: Math.round(dayMacros(mealEntries, date, customFoods).calories),
      })),
    [mealEntries, customFoods],
  )

  const mealsByType = useMemo(() => {
    const out = {} as Record<MealType, { calories: number }>
    MEAL_TYPES.forEach((m) => {
      out[m.key] = mealMacros(mealEntries, today, m.key, customFoods)
    })
    return out
  }, [mealEntries, today, customFoods])

  const calorieAxisMax = Math.ceil(Math.max(1, targets.calories, ...weekChart.map((d) => d.calories)) * 1.1)

  const todaysExercises = exercises.filter((e) => e.date === today)
  const latestWeight = weights.length > 0 ? weights[weights.length - 1].kg : profile.weightKg

  /** First logged food photo per meal — used for meal row thumbnails */
  const firstFoodByMeal = useMemo(() => {
    const out = {} as Record<MealType, string | null>
    MEAL_TYPES.forEach((m) => {
      const first = mealEntries.find((e) => e.date === today && e.mealType === m.key)
      out[m.key] = first ? first.foodId : null
    })
    return out
  }, [mealEntries, today])

  const mealIconFor = (type: MealType) => {
    if (type === 'breakfast') return Salad
    if (type === 'snacks') return Zap
    return UtensilsCrossed
  }

  return (
    <div className="space-y-5">
      {/* Health streak */}
      <section className="relative overflow-hidden rounded-[24px] border border-border bg-card p-4 shadow-sm transition-shadow duration-300 hover:shadow-md sm:p-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full bg-orange-400/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 left-24 h-32 w-32 rounded-full bg-accent/10 blur-3xl"
        />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
            <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-[0_10px_24px_-10px_rgba(249,115,22,0.9)]">
              <span
                aria-hidden="true"
                className="animate-streak-glow pointer-events-none absolute inset-0 rounded-2xl bg-orange-400/60 blur-md"
              />
              <Flame size={24} fill="currentColor" className="animate-streak-flame relative" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <h2 className="font-sans text-base font-extrabold tracking-tight text-text">Health streak</h2>
                <span
                  key={streak}
                  className="animate-streak-pop inline-block text-xs font-bold tabular-nums text-accent"
                >
                  {streak} {streak === 1 ? 'day' : 'days'}
                </span>
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">
                {loggedToday
                  ? 'Today is logged. Keep it going tomorrow.'
                  : streak > 0
                    ? 'Mark today healthy to extend your streak.'
                    : 'Mark today healthy to start your first streak.'}
              </p>
            </div>
            <div className="relative h-14 w-16 shrink-0 overflow-hidden rounded-2xl ring-1 ring-border sm:h-16 sm:w-20 lg:h-[68px] lg:w-24">
              <img
                src="/images/actions/streak.jpg"
                alt="Runner at sunrise"
                width={320}
                height={206}
                loading="eager"
                fetchPriority="high"
                decoding="async"
                className="h-full w-full object-cover object-[50%_45%]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent"
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2.5 lg:shrink-0 lg:justify-end lg:gap-3">
            <div aria-hidden="true" className="flex items-center gap-1 sm:gap-1.5">
              {lastNDays(7).map((date) => {
                const done = healthStreakDates.includes(date)
                const isCurrent = date === today
                return (
                  <span
                    key={date}
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-[8px] font-bold transition-all duration-300 ease-out sm:h-6 sm:w-6 sm:text-[9px] ${
                      done
                        ? 'scale-105 bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-[0_4px_10px_-4px_rgba(249,115,22,0.8)]'
                        : isCurrent
                          ? 'border border-dashed border-accent text-accent'
                          : 'bg-tile text-muted ring-1 ring-border'
                    }`}
                  >
                    {fmtWeekday(date).slice(0, 1)}
                  </span>
                )
              })}
            </div>
            <button
              type="button"
              onClick={() => {
                void (loggedToday ? tapSoft() : tapSuccess())
                toggleHealthStreak(today)
              }}
              aria-pressed={loggedToday}
              title={loggedToday ? 'Tap to undo today’s healthy day' : 'Mark today as a healthy day'}
              className={`press inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[11px] font-bold sm:h-10 sm:px-4 sm:text-xs ${
                loggedToday
                  ? 'bg-accent-dim text-accent ring-1 ring-accent/25 hover:bg-accent/20'
                  : 'bg-accent text-accent-ink shadow-sm hover:bg-accent/90'
              }`}
            >
              {loggedToday ? <Check size={14} /> : <Plus size={14} />}
              {loggedToday ? 'Logged today' : 'Log today'}
            </button>
          </div>
        </div>
      </section>

      {/* Quick actions */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        {[
          { to: '/scan', label: 'Scan Food', icon: ScanLine, image: '/images/scan/scan-food.jpg', imagePos: 'object-center' },
          { to: '/barcode', label: 'Barcode', icon: LayoutIcon, image: '/images/scan/barcode-scan.jpg', imagePos: 'object-[38%_45%]' },
          { to: '/search', label: 'Add Food', icon: Plus, image: '/images/actions/add-food.jpg', imagePos: 'object-center' },
          { to: '/stats', label: 'Stats & Charts', icon: BarChart3, image: '/images/actions/stats.jpg', imagePos: 'object-center' },
          { to: '/workout', label: 'Workout', icon: Dumbbell, image: '/images/actions/workout.jpg', imagePos: 'object-center' },
          { to: '/measurements', label: 'Measurements', icon: ScaleIcon, image: '/images/actions/measurements.jpg', imagePos: 'object-center' },
          { to: '/recipes', label: 'Recipes', icon: BookOpen, image: '/images/actions/recipes.jpg', imagePos: 'object-center' },
          { to: '/weight', label: 'Log Weight', icon: ScaleIcon, image: '/images/actions/weight.jpg', imagePos: 'object-[50%_58%]' },
        ].map(({ to, label, icon: Icon, image, imagePos }) => (
          <Link
            key={to}
            to={to}
            onClick={() => void tapSoft()}
            className="press glass group relative isolate flex min-h-[96px] flex-col justify-end overflow-hidden rounded-[20px] border border-white/10 p-3 text-white transition-all duration-200 hover:border-white/30 hover:shadow-lg active:scale-[0.98] sm:min-h-[108px] sm:p-3.5"
          >
            <img
              src={image}
              alt=""
              width={480}
              height={300}
              loading="eager"
              decoding="async"
              className={`absolute inset-0 -z-20 h-full w-full object-cover ${imagePos ?? 'object-center'} transition-transform duration-500 ease-out group-hover:scale-[1.06]`}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/40 to-black/10 transition-colors duration-300 group-hover:from-black/80 group-hover:via-black/30"
            />
            <span className="absolute left-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/25 sm:left-3 sm:top-3 sm:h-9 sm:w-9">
              <Icon size={16} />
            </span>
            <span className="relative flex items-center justify-between gap-1.5">
              <span className="min-w-0 text-[13px] font-semibold leading-tight tracking-tight [text-shadow:0_1px_8px_rgba(0,0,0,0.55)] sm:text-sm">
                {label}
              </span>
              <ChevronRight
                size={15}
                className="hidden shrink-0 text-white/85 transition-transform group-hover:translate-x-0.5 lg:block"
              />
            </span>
          </Link>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Calorie ring */}
        <Card className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold text-text">Today's Nutrition</h2>
            <Link to="/diary" className="flex items-center gap-1 text-xs font-medium text-accent hover:underline">
              View diary <ArrowRight size={13} />
            </Link>
          </div>
          <div className="flex flex-col items-center gap-8 sm:flex-row sm:gap-10">
            <div className="flex flex-col items-center gap-2">
              <ProgressRing value={consumed.calories} max={targets.calories} size={210} stroke={20}>
                <span className="text-4xl font-extrabold tracking-tight text-text">{Math.round(calorieProgress)}%</span>
                <span className="text-xs font-medium text-muted">of {fmtNum(targets.calories)} kcal</span>
                <span className="mt-1 text-xs font-semibold text-text">{fmtNum(Math.round(consumed.calories))} kcal eaten</span>
              </ProgressRing>
              <span className="rounded-full bg-accent-dim px-3 py-1 text-xs font-semibold text-accent">
                {targets.calories <= 0 ? 'Set your goal in Profile' : remaining > 0 ? `${fmtNum(remaining)} kcal left` : 'Goal reached!'}
              </span>
            </div>
            <div className="w-full max-w-xs flex-1 space-y-4">
              {(
                [
                  { key: 'protein', label: 'Protein', value: consumed.protein, target: targets.protein, color: 'var(--color-protein)' },
                  { key: 'carbs', label: 'Carbs', value: consumed.carbs, target: targets.carbs, color: 'var(--color-carbs)' },
                  { key: 'fat', label: 'Fats', value: consumed.fat, target: targets.fat, color: 'var(--color-fat)' },
                ] as const
              ).map(({ key, label, value, target, color }) => (
                <div key={key}>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="font-medium text-text">{label}</span>
                    <span className="tabular-nums text-muted">
                      <span className="font-semibold text-text">{fmtNum(value, key === 'protein' ? 0 : 0)}</span>
                      {' / '}
                      {fmtNum(target)}g
                    </span>
                  </div>
                  <ProgressBar value={value} max={target} color={color} />
                </div>
              ))}
              <div className="flex items-center justify-between border-t border-border pt-4 text-sm">
                <span className="flex items-center gap-1.5 text-muted">
                  <Flame size={15} className="text-danger" /> Burned
                </span>
                <span className="font-semibold tabular-nums text-text">{fmtNum(burned)} kcal</span>
              </div>
            </div>
          </div>
        </Card>

        {/* Water widget */}
        <Card className="flex flex-col">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold text-text">Water Intake</h2>
            <Link to="/water" className="flex items-center gap-1 text-xs font-medium text-accent hover:underline">
              Details <ArrowRight size={13} />
            </Link>
          </div>
          <div className="flex flex-1 flex-col items-center justify-center gap-4">
            <ProgressRing value={water} max={hasWaterGoal ? profile.waterTarget : 0} size={130} stroke={14} color="var(--color-water)" trackColor="var(--color-border)">
              <WaterDropIcon size={26} className="mb-1 text-water" />
              <span className="text-xl font-extrabold text-text">{hasWaterGoal ? `${Math.round(waterPct)}%` : '—'}</span>
              <span className="max-w-[5.75rem] text-center text-[10px] font-medium leading-tight text-muted">
                {hasWaterGoal ? `${fmtNum(water)} / ${fmtNum(profile.waterTarget)} ml` : `${fmtNum(water)} ml · no goal`}
              </span>
            </ProgressRing>
            {!hasWaterGoal && (
              <Link to="/profile#targets" className="text-xs font-semibold text-[water] underline underline-offset-2">
                Set your daily water goal
              </Link>
            )}
            <div className="flex gap-2">
              {[100, 250, 500].map((amt) => (
                <Link
                  key={amt}
                  to="/water"
                  className="rounded-xl border border-border px-3.5 py-2 text-xs font-semibold text-text transition-colors hover:border-water/50 hover:bg-tile"
                >
                  +{amt}
                </Link>
              ))}
            </div>
          </div>
        </Card>

        {/* Today's meals */}
        <Card className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold text-text">Today's Meals</h2>
            <Link to="/search" className="flex items-center gap-1 text-xs font-medium text-accent hover:underline">
              <Plus size={13} /> Add food
            </Link>
          </div>
          <div className="space-y-2.5">
            {MEAL_TYPES.map((meal) => {
              const Icon = mealIconFor(meal.key)
              const kcal = Math.round(mealsByType[meal.key].calories)
              const foodId = firstFoodByMeal[meal.key]
              return (
                <Link
                  key={meal.key}
                  to={`/diary?date=${today}`}
                  className="flex items-center gap-3.5 rounded-2xl border border-border bg-tile p-3.5 transition-all duration-150 hover:border-accent/40 hover:bg-tile"
                >
                  {foodId ? (
                    <FoodImage foodId={foodId} alt={meal.label} className="h-11 w-11 shrink-0 rounded-xl" iconSize={16} />
                  ) : (
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-dim text-accent">
                      <Icon size={18} />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-text">{meal.label}</p>
                    <p className="text-xs text-muted">{kcal > 0 ? `${fmtNum(kcal)} kcal logged` : 'Nothing logged yet'}</p>
                  </div>
                  <ChevronRight size={16} className="text-muted" />
                </Link>
              )
            })}
          </div>
        </Card>

        {/* Activity summary */}
        <Card className="flex flex-col">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold text-text">Activity</h2>
            <Link to="/activity" className="flex items-center gap-1 text-xs font-medium text-accent hover:underline">
              Log <ArrowRight size={13} />
            </Link>
          </div>
          {todaysExercises.length === 0 ? (
            <EmptyState
              icon={<Bike size={22} />}
              title="No workouts today"
              action={
                <Button size="sm" onClick={() => navigate('/activity')}>
                  <Plus size={14} /> Add workout
                </Button>
              }
            />
          ) : (
            <div className="space-y-2.5">
              {todaysExercises.map((ex) => {
                return (
                  <div key={ex.id} className="flex items-center gap-3 rounded-xl bg-tile p-3">
                    <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-card ring-1 ring-border">
                      <img
                        src={EXERCISE_IMAGES[ex.type]}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover object-[40%_50%]"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-text">{ex.name}</p>
                      <p className="text-xs text-muted">
                        {ex.duration} min{ex.distance ? ` · ${ex.distance} km` : ''}
                      </p>
                    </div>
                    <span className="text-sm font-bold tabular-nums text-accent">{fmtNum(ex.calories)}</span>
                  </div>
                )
              })}
              <div className="mt-1 flex items-center justify-between rounded-xl border border-border px-3.5 py-2.5 text-sm">
                <span className="text-muted">Total burned</span>
                <span className="font-bold tabular-nums text-text">{fmtNum(burned)} kcal</span>
              </div>
            </div>
          )}
        </Card>

        {/* Weekly calories */}
        <Card className="lg:col-span-3">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-text">Weekly Calorie Overview</h2>
            <Link to="/progress" className="flex items-center gap-1 text-xs font-medium text-accent hover:underline">
              Full progress <BarChart3 size={13} />
            </Link>
          </div>
          <div className="h-56 w-full sm:h-64">
            {targets.calories <= 0 ? (
              <div className="flex h-full items-center justify-center">
                <EmptyState
                  icon={<Flame size={22} />}
                  title="No calorie goal yet"
                  action={
                    <Link to="/profile">
                      <Button size="sm" variant="outline">
                        Set goal
                      </Button>
                    </Link>
                  }
                />
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weekChart} margin={{ top: 8, right: 4, left: -14, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} />
                  <YAxis tick={axisTick} axisLine={false} tickLine={false} domain={[0, calorieAxisMax]} />
                  <Tooltip
                    cursor={{ fill: 'var(--color-accent-dim)' }}
                    contentStyle={chartTooltipStyle}
                    formatter={(value) => [`${fmtNum(Number(value))} kcal`, 'Consumed']}
                  />
                  <ReferenceLine
                    y={targets.calories}
                    stroke="var(--color-accent)"
                    strokeDasharray="6 4"
                    strokeWidth={1.5}
                    label={{ value: 'Target', position: 'insideTopRight', fill: 'var(--color-accent)', fontSize: 11 }}
                  />
                  <Bar dataKey="calories" fill="var(--color-accent)" radius={[8, 8, 0, 0]} maxBarSize={38} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      {/* Weight snapshot */}
      <div className="grid gap-5 sm:grid-cols-3">
        <StatCard
          icon={<ScaleIcon size={20} />}
          label="Current weight"
          value={latestWeight > 0 ? `${fmtNum(latestWeight, 1)} kg` : '—'}
          sub={profile.targetWeightKg > 0 ? `Target ${fmtNum(profile.targetWeightKg, 1)} kg` : 'No target set'}
        />
        {profile.targetWeightKg > 0 && latestWeight > 0 ? (
          <StatCard
            icon={latestWeight > profile.targetWeightKg ? <ArrowDownRight size={20} /> : <ArrowUpRight size={20} />}
            label="To reach target"
            value={`${fmtNum(Math.abs(latestWeight - profile.targetWeightKg), 1)} kg ${latestWeight > profile.targetWeightKg ? 'to lose' : 'to gain'}`}
          />
        ) : (
          <StatCard
            icon={<Target size={20} />}
            label="To reach target"
            value="—"
            sub={profile.targetWeightKg <= 0 ? 'Set a weight target in Profile' : 'Log your first weigh-in'}
          />
        )}
        <StatCard icon={<Flame size={20} />} label="Calorie balance" value={`${fmtNum(Math.round(consumed.calories - burned))} kcal`} />
      </div>
    </div>
  )
}

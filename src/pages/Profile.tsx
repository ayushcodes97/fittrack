import { useState, useEffect, useMemo, useRef } from 'react'
import {
  AlertCircle,
  ArrowRight,
  Calculator,
  CalendarDays,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Droplet,
  Dumbbell,
  Flame,
  Images,
  Leaf,
  Loader2,
  RotateCcw,
  Ruler,
  Scale,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  User,
  Wheat,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useApp } from '../store/AppContext'
import type { Goal, Gender } from '../types'
import { fmtNum } from '../utils/nutrition'
import { ACTIVITY_LEVELS, autoCalculateTargets, caloriePlan, type ActivityLevel } from '../utils/calories'
import { Card, PageHeader, Button, Input } from '../components/ui'
import { WaterDropIcon } from '../components/WaterDropIcon'
import { tapSoft } from '../utils/haptics'
import { readAvatarFile } from '../utils/image'

const inputCls =
  'h-11 w-full rounded-xl border border-border bg-tile px-3.5 text-sm text-text outline-none transition-colors focus:border-accent/60'
const labelCls = 'mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted'
const selectCls = `${inputCls} cursor-pointer appearance-none pr-9`

const goalOptions: { value: Goal; label: string; desc: string; icon: LucideIcon }[] = [
  { value: 'lose', label: 'Lose Weight', desc: 'Calorie deficit for fat loss', icon: TrendingDown },
  { value: 'maintain', label: 'Maintain Weight', desc: 'Stay at current weight', icon: Scale },
  { value: 'gain', label: 'Gain Muscle', desc: 'Calorie surplus for muscle growth', icon: TrendingUp },
]

const steps: { id: string; label: string; icon: LucideIcon }[] = [
  { id: 'about', label: 'About you', icon: User },
  { id: 'goal', label: 'Your goal', icon: Target },
  { id: 'targets', label: 'Daily plan', icon: Flame },
]

const BMI_SEGMENTS = [
  { key: 'under', color: 'bg-water' },
  { key: 'healthy', color: 'bg-accent' },
  { key: 'over', color: 'bg-fat' },
  { key: 'obese', color: 'bg-danger' },
]

function SectionTitle({
  step,
  icon: Icon,
  title,
  subtitle,
}: {
  step: string
  icon: LucideIcon
  title: string
  subtitle: string
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-accent-dim text-accent">
        <Icon size={18} />
      </span>
      <div className="min-w-0">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-accent">{step}</p>
        <h3 className="mt-0.5 text-base font-extrabold tracking-tight text-text sm:text-lg">{title}</h3>
        <p className="mt-0.5 text-xs leading-relaxed text-muted">{subtitle}</p>
      </div>
    </div>
  )
}

export default function Profile() {
  const { profile, updateProfile } = useApp()
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const photoRef = useRef<HTMLInputElement>(null)
  const cameraRef = useRef<HTMLInputElement>(null)

  const [name, setName] = useState(profile.name)
  const [email, setEmail] = useState(profile.email ?? '')
  // numeric fields stay empty (not "0") until the user enters a value
  const [age, setAge] = useState(profile.age > 0 ? String(profile.age) : '')
  const [gender, setGender] = useState<Gender>(profile.gender)
  const [height, setHeight] = useState(profile.heightCm > 0 ? String(profile.heightCm) : '')
  const [weight, setWeight] = useState(profile.weightKg > 0 ? String(profile.weightKg) : '')
  const [target, setTarget] = useState(profile.targetWeightKg > 0 ? String(profile.targetWeightKg) : '')
  const [goal, setGoal] = useState<Goal>(profile.goal)

  const [calorieTarget, setCalorieTarget] = useState(profile.calorieTarget > 0 ? String(profile.calorieTarget) : '')
  const [proteinTarget, setProteinTarget] = useState(profile.proteinTarget > 0 ? String(profile.proteinTarget) : '')
  const [carbsTarget, setCarbsTarget] = useState(profile.carbsTarget > 0 ? String(profile.carbsTarget) : '')
  const [fatTarget, setFatTarget] = useState(profile.fatTarget > 0 ? String(profile.fatTarget) : '')
  const [fiberTarget, setFiberTarget] = useState(profile.fiberTarget > 0 ? String(profile.fiberTarget) : '')
  const [waterTarget, setWaterTarget] = useState(profile.waterTarget > 0 ? String(profile.waterTarget) : '')

  const [activityLevel, setActivityLevel] = useState<ActivityLevel>('moderate')
  const [showCalculator, setShowCalculator] = useState(true)

  const plan = useMemo(() => {
    if (Number(weight) <= 0 || Number(height) <= 0 || Number(age) <= 0) return null
    return caloriePlan(
      {
        ...profile,
        age: Number(age) || 0,
        gender,
        heightCm: Number(height) || 0,
        weightKg: Number(weight) || 0,
        goal,
      },
      activityLevel,
    )
  }, [profile, age, gender, height, weight, goal, activityLevel])

  const recommendedTargets = useMemo(() => {
    if (Number(weight) <= 0 || Number(height) <= 0 || Number(age) <= 0) return null
    return autoCalculateTargets(
      {
        ...profile,
        age: Number(age) || 0,
        gender,
        heightCm: Number(height) || 0,
        weightKg: Number(weight) || 0,
        goal,
      },
      activityLevel,
    )
  }, [profile, age, gender, height, weight, goal, activityLevel])

  const bmi = Number(weight) > 0 && Number(height) > 0
    ? Number(weight) / Math.pow(Number(height) / 100, 2)
    : 0
  const bmiLabel =
    bmi <= 0 ? 'Not set' : bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Healthy' : bmi < 30 ? 'Overweight' : 'Obese'
  const bmiIndex = bmi <= 0 ? -1 : bmi < 18.5 ? 0 : bmi < 25 ? 1 : bmi < 30 ? 2 : 3
  const bmiTone =
    bmi <= 0
      ? 'bg-tile text-muted'
      : bmi < 18.5
        ? 'bg-water/10 text-water'
        : bmi < 25
          ? 'bg-accent-dim text-accent'
          : bmi < 30
            ? 'bg-fat/15 text-fat-ink'
            : 'bg-danger/10 text-danger'

  const currentWeight = Number(weight)
  const targetWeight = Number(target)
  const hasCurrentWeight = Number.isFinite(currentWeight) && currentWeight > 0
  const hasTargetWeight = Number.isFinite(targetWeight) && targetWeight > 0
  const weightDelta = hasCurrentWeight && hasTargetWeight ? targetWeight - currentWeight : null
  const weightToGo = weightDelta !== null ? Math.abs(weightDelta) : 0
  const weightStatus = weightDelta === null ? null : Math.abs(weightDelta) < 0.05 ? 'at' : weightDelta < 0 ? 'lose' : 'gain'

  const activeGoal = goalOptions.find((g) => g.value === goal) ?? goalOptions[1]
  const ActiveGoalIcon = activeGoal.icon
  const selectedActivity = ACTIVITY_LEVELS.find((l) => l.key === activityLevel) ?? ACTIVITY_LEVELS[2]
  const genderLabel = gender === 'male' ? 'Male' : gender === 'female' ? 'Female' : 'Other'

  const targetFields = [
    {
      id: 'target-calories',
      label: 'Calories',
      unit: 'kcal / day',
      icon: <Flame size={14} />,
      tone: 'bg-accent-dim text-accent',
      value: calorieTarget,
      set: setCalorieTarget,
      placeholder: '2000',
      min: 1000,
      max: 6000,
    },
    {
      id: 'target-protein',
      label: 'Protein',
      unit: 'g / day',
      icon: <Dumbbell size={14} />,
      tone: 'bg-protein/10 text-protein',
      value: proteinTarget,
      set: setProteinTarget,
      placeholder: '120',
      min: 30,
      max: 400,
    },
    {
      id: 'target-carbs',
      label: 'Carbs',
      unit: 'g / day',
      icon: <Wheat size={14} />,
      tone: 'bg-carbs/10 text-carbs',
      value: carbsTarget,
      set: setCarbsTarget,
      placeholder: '220',
      min: 0,
      max: 800,
    },
    {
      id: 'target-fat',
      label: 'Fat',
      unit: 'g / day',
      icon: <Droplet size={14} />,
      tone: 'bg-fat/15 text-fat-ink',
      value: fatTarget,
      set: setFatTarget,
      placeholder: '60',
      min: 0,
      max: 200,
    },
    {
      id: 'target-fiber',
      label: 'Fiber',
      unit: 'g / day',
      icon: <Leaf size={14} />,
      tone: 'bg-accent-dim text-accent',
      value: fiberTarget,
      set: setFiberTarget,
      placeholder: '30',
      min: 0,
      max: 100,
    },
    {
      id: 'target-water',
      label: 'Water',
      unit: 'ml / day',
      icon: <WaterDropIcon size={15} />,
      tone: 'bg-water/10 text-water',
      value: waterTarget,
      set: setWaterTarget,
      placeholder: '2500',
      min: 250,
      max: 10000,
    },
  ]

  const jumpTo = (id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
  }

  const autoCalc = () => {
    if (!recommendedTargets) return
    const put = (v: number | undefined, setter: (s: string) => void) =>
      setter(v && v > 0 ? String(v) : '')
    put(recommendedTargets.calorieTarget, setCalorieTarget)
    put(recommendedTargets.proteinTarget, setProteinTarget)
    put(recommendedTargets.waterTarget, setWaterTarget)
    put(recommendedTargets.carbsTarget, setCarbsTarget)
    put(recommendedTargets.fatTarget, setFatTarget)
    put(recommendedTargets.fiberTarget, setFiberTarget)
    tapSoft()
  }

  const resetToRecommended = () => {
    autoCalc()
  }

  const validateAndSave = async () => {
    setError('')
    setSaving(true)

    // Numeric helpers — empty means "not set" (0), a filled value must be in range
    const numOr = (raw: string, min: number, max: number, label: string): number | null => {
      if (raw.trim() === '') return 0
      const n = Number(raw)
      if (!Number.isFinite(n) || n < min || n > max) {
        setError(`${label} must be between ${min} and ${max}`)
        return null
      }
      return n
    }

    // Validation
    if (!name.trim()) {
      setError('Name is required')
      setSaving(false)
      return
    }
    const nextAge = numOr(age, 10, 120, 'Age')
    if (nextAge === null) { setSaving(false); return }
    const nextHeight = numOr(height, 100, 250, 'Height')
    if (nextHeight === null) { setSaving(false); return }
    const nextWeight = numOr(weight, 30, 350, 'Current weight')
    if (nextWeight === null) { setSaving(false); return }
    const nextTarget = numOr(target, 30, 350, 'Target weight')
    if (nextTarget === null) { setSaving(false); return }
    const nextCalories = numOr(calorieTarget, 1000, 6000, 'Calorie target')
    if (nextCalories === null) { setSaving(false); return }
    const nextProtein = numOr(proteinTarget, 30, 400, 'Protein target')
    if (nextProtein === null) { setSaving(false); return }
    const nextCarbs = numOr(carbsTarget, 0, 800, 'Carbs target')
    if (nextCarbs === null) { setSaving(false); return }
    const nextFat = numOr(fatTarget, 0, 200, 'Fat target')
    if (nextFat === null) { setSaving(false); return }
    const nextFiber = numOr(fiberTarget, 0, 100, 'Fiber target')
    if (nextFiber === null) { setSaving(false); return }
    const nextWater = numOr(waterTarget, 250, 10000, 'Water target')
    if (nextWater === null) { setSaving(false); return }

    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address')
      setSaving(false)
      return
    }

    // Save all profile data
    updateProfile({
      name: name.trim(),
      email: email.trim(),
      age: nextAge,
      gender,
      heightCm: nextHeight,
      weightKg: nextWeight,
      targetWeightKg: nextTarget,
      goal,
      calorieTarget: nextCalories,
      proteinTarget: nextProtein,
      carbsTarget: nextCarbs,
      fatTarget: nextFat,
      fiberTarget: nextFiber,
      waterTarget: nextWater,
    })

    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
    tapSoft()
  }

  // Initialize carb/fat/fiber from profile if available
  useEffect(() => {
    if (profile.carbsTarget > 0) setCarbsTarget(String(profile.carbsTarget))
    if (profile.fatTarget > 0) setFatTarget(String(profile.fatTarget))
    if (profile.fiberTarget > 0) setFiberTarget(String(profile.fiberTarget))
  }, [profile])

  const initials = name
    .trim()
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return
    setError('')
    try {
      const avatar = await readAvatarFile(file)
      updateProfile({ avatar })
      tapSoft()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load that photo. Please try another one.')
    } finally {
      if (photoRef.current) photoRef.current.value = ''
      if (cameraRef.current) cameraRef.current.value = ''
    }
  }

  return (
    <div>
      <PageHeader title="Profile" subtitle="Your body, goals and daily plan — all in one place." />

      {/* Profile snapshot */}
      <section className="profile-hero relative overflow-hidden rounded-[28px] border border-border p-5 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-16 h-48 w-48 rounded-full border-[22px] border-accent/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-20 top-16 h-20 w-20 rounded-full bg-accent/10"
        />

        <div className="relative">
          <div className="flex items-start gap-4 sm:items-center sm:gap-5">
            {/* Avatar */}
            <div className="relative shrink-0">
              <div className="rounded-[30px] bg-gradient-to-br from-accent/70 via-accent/25 to-transparent p-[2px] shadow-[0_12px_30px_-16px_rgba(15,157,122,0.65)]">
                <div className="rounded-[28px] bg-card p-1">
                  {profile.avatar ? (
                    <img
                      src={profile.avatar}
                      alt="Profile photo"
                      className="h-24 w-24 rounded-[24px] object-cover sm:h-28 sm:w-28"
                    />
                  ) : (
                    <div className="flex h-24 w-24 items-center justify-center rounded-[24px] bg-accent-dim text-3xl font-extrabold text-accent sm:h-28 sm:w-28 sm:text-4xl">
                      {initials || <User size={36} />}
                    </div>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => cameraRef.current?.click()}
                aria-label="Take profile photo with camera"
                title="Take a photo"
                className="press absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-card bg-accent text-accent-ink shadow-lg hover:brightness-105"
              >
                <Camera size={15} />
              </button>
              <button
                type="button"
                onClick={() => photoRef.current?.click()}
                aria-label="Choose profile photo from gallery"
                title="Choose from gallery"
                className="press absolute bottom-0 left-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-card bg-accent text-accent-ink shadow-lg hover:brightness-105"
              >
                <Images size={15} />
              </button>
              {/* Camera capture — `capture` opens the camera directly on mobile */}
              <input
                ref={cameraRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => void pickPhoto(e.target.files?.[0])}
              />
              {/* Gallery picker — no `capture`, so the OS photo picker is shown */}
              <input
                ref={photoRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void pickPhoto(e.target.files?.[0])}
              />
            </div>

            {/* Identity */}
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-accent">Your health ID</p>
              <h2
                className={`mt-1 break-words text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl ${
                  name.trim() ? 'text-text' : 'text-muted'
                }`}
              >
                {name.trim() || 'Your Profile'}
              </h2>
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-dim px-3 py-1 text-xs font-extrabold text-accent">
                  <ActiveGoalIcon size={13} /> {activeGoal.label}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-semibold text-muted">
                  <CalendarDays size={12} /> {age && Number(age) > 0 ? `${age} yrs` : 'Age not set'}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-semibold text-muted">
                  <Ruler size={12} /> {height && Number(height) > 0 ? `${fmtNum(Number(height))} cm` : 'Height not set'}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-semibold text-muted">
                  <User size={12} /> {genderLabel}
                </span>
              </div>
            </div>
          </div>

          {/* At-a-glance stats */}
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-border bg-surface p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Body Mass Index</p>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-extrabold ${bmiTone}`}>
                  {bmiLabel}
                </span>
              </div>
              <div className="mt-1.5 flex items-end gap-1.5">
                <p className="text-3xl font-extrabold leading-none tracking-tight text-text">
                  {bmi > 0 ? fmtNum(bmi, 1) : '—'}
                </p>
                <span className="pb-0.5 text-[11px] font-semibold text-muted">kg/m²</span>
              </div>
              <div aria-hidden="true" className="mt-3 grid grid-cols-4 gap-1">
                {BMI_SEGMENTS.map((seg, i) => (
                  <span
                    key={seg.key}
                    className={`h-1.5 rounded-full transition-colors duration-300 ${
                      i === bmiIndex ? seg.color : 'bg-border'
                    }`}
                  />
                ))}
              </div>
              <p className="mt-2 text-[11px] leading-snug text-muted">
                {bmi <= 0 ? 'Add height and weight to see your BMI.' : 'Healthy BMI range is 18.5–24.9.'}
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Weight journey</p>
                {weightStatus === 'at' ? (
                  <span className="shrink-0 rounded-full bg-accent-dim px-2.5 py-1 text-[10px] font-extrabold text-accent">
                    Target reached
                  </span>
                ) : weightStatus ? (
                  <span className="shrink-0 rounded-full bg-accent-dim px-2.5 py-1 text-[10px] font-extrabold text-accent">
                    {fmtNum(weightToGo, 1)} kg to {weightStatus === 'lose' ? 'lose' : 'gain'}
                  </span>
                ) : null}
              </div>
              <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">Current</p>
                  <p className="mt-0.5 text-2xl font-extrabold leading-none tracking-tight text-text">
                    {hasCurrentWeight ? fmtNum(currentWeight, 1) : '—'}
                    <span className="ml-1 text-[11px] font-semibold text-muted">kg</span>
                  </p>
                </div>
                <span className="mt-3 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-dim text-accent">
                  <ArrowRight size={14} />
                </span>
                <div className="min-w-0 text-right">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">Target</p>
                  <p className="mt-0.5 text-2xl font-extrabold leading-none tracking-tight text-text">
                    {hasTargetWeight ? fmtNum(targetWeight, 1) : '—'}
                    <span className="ml-1 text-[11px] font-semibold text-muted">kg</span>
                  </p>
                </div>
              </div>
              <p className="mt-2 text-[11px] leading-snug text-muted">
                {weightDelta === null
                  ? 'Add current and target weight to track your progress.'
                  : weightStatus === 'at'
                    ? 'You are at your target weight. Great work!'
                    : `You are ${fmtNum(weightToGo, 1)} kg from your target.`}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Quick section navigation */}
      <nav aria-label="Jump to a profile section" className="mt-4 grid grid-cols-3 gap-2">
        {steps.map((s, i) => {
          const Icon = s.icon
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                tapSoft()
                jumpTo(s.id)
              }}
              className="press group flex items-center justify-center gap-2.5 rounded-2xl border border-border bg-card px-2 py-2.5 text-center shadow-sm hover:border-accent/50 hover:bg-tile sm:justify-start sm:px-4"
            >
              <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent-dim text-accent sm:flex">
                <Icon size={15} />
              </span>
              <span className="min-w-0">
                <span className="block text-[9px] font-extrabold uppercase tracking-[0.14em] text-accent">
                  0{i + 1}
                </span>
                <span className="block truncate text-xs font-bold text-text sm:text-sm">{s.label}</span>
              </span>
            </button>
          )
        })}
      </nav>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {/* Personal Information */}
        <Card id="about" className="scroll-mt-24">
          <SectionTitle
            step="Step 1"
            icon={User}
            title="About you"
            subtitle="The basics that power your daily plan."
          />
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="profile-name" className={labelCls}>Full name</label>
              <Input
                id="profile-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                autoComplete="name"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="profile-email" className={labelCls}>Email address</label>
              <Input
                id="profile-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
              />
            </div>
            <div>
              <label htmlFor="profile-age" className={labelCls}>Age</label>
              <Input
                id="profile-age"
                type="number"
                inputMode="numeric"
                min={10}
                max={120}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="e.g. 28"
              />
            </div>
            <div>
              <label htmlFor="profile-gender" className={labelCls}>Gender</label>
              <div className="relative">
                <select
                  id="profile-gender"
                  className={selectCls}
                  value={gender}
                  onChange={(e) => setGender(e.target.value as Gender)}
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
                <ChevronDown
                  size={15}
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
                />
              </div>
            </div>
            <div>
              <label htmlFor="profile-height" className={labelCls}>Height (cm)</label>
              <Input
                id="profile-height"
                type="number"
                inputMode="decimal"
                min={100}
                max={250}
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                placeholder="e.g. 172"
              />
            </div>
            <div>
              <label htmlFor="profile-weight" className={labelCls}>Current weight (kg)</label>
              <Input
                id="profile-weight"
                type="number"
                inputMode="decimal"
                min={30}
                max={350}
                step={0.1}
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="e.g. 70.5"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="profile-target" className={labelCls}>Target weight (kg)</label>
              <Input
                id="profile-target"
                type="number"
                inputMode="decimal"
                min={30}
                max={350}
                step={0.1}
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder="e.g. 65"
              />
            </div>
          </div>
        </Card>

        {/* Fitness Goal */}
        <Card id="goal" className="scroll-mt-24">
          <SectionTitle
            step="Step 2"
            icon={Target}
            title="Your goal"
            subtitle="Choose what you are working toward right now."
          />
          <div role="group" aria-label="Fitness goal" className="mt-5 grid gap-2.5">
            {goalOptions.map((g) => {
              const selected = goal === g.value
              const Icon = g.icon
              return (
                <button
                  key={g.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setGoal(g.value)
                    tapSoft()
                  }}
                  className={`press flex w-full cursor-pointer items-center gap-3.5 rounded-2xl border p-3.5 text-left ${
                    selected
                      ? 'border-accent bg-accent-dim shadow-[inset_0_0_0_1px_var(--color-accent)]'
                      : 'border-border bg-tile/60 hover:border-accent/40 hover:bg-tile'
                  }`}
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      selected ? 'bg-accent text-accent-ink' : 'border border-border bg-card text-muted'
                    }`}
                  >
                    <Icon size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-extrabold text-text">{g.label}</span>
                    <span className="mt-0.5 block text-xs leading-snug text-muted">{g.desc}</span>
                  </span>
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                      selected ? 'border-accent bg-accent text-accent-ink' : 'border-border bg-card text-transparent'
                    }`}
                  >
                    <Check size={11} strokeWidth={3} />
                  </span>
                </button>
              )
            })}
          </div>
          <p className="mt-4 flex items-start gap-2 rounded-xl bg-tile px-3 py-2.5 text-[11px] leading-relaxed text-muted">
            <Sparkles size={13} className="mt-0.5 shrink-0 text-accent" />
            We use this goal to tune your recommended calories and protein.
          </p>
        </Card>
      </div>

      {/* Daily Nutrition Targets */}
      <Card id="targets" className="mt-5 scroll-mt-24">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <SectionTitle
            step="Step 3"
            icon={Flame}
            title="Daily nutrition plan"
            subtitle="Estimate smart targets, then fine-tune anything you like."
          />
          <button
            type="button"
            onClick={() => {
              setShowCalculator((v) => !v)
              tapSoft()
            }}
            aria-expanded={showCalculator}
            aria-controls="calculator-panel"
            className="press inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-tile px-3.5 py-2 text-xs font-bold text-text hover:border-accent/40 hover:text-accent"
          >
            <Calculator size={14} className="text-accent" />
            {showCalculator ? 'Hide calculator' : 'Show calculator'}
            {showCalculator ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>

        <div
          className={`mt-5 ${
            showCalculator ? 'grid gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]' : ''
          }`}
        >
          {showCalculator && (
            <div id="calculator-panel" className="min-w-0 rounded-[20px] border border-border bg-tile/60 p-4 sm:p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-accent">Smart estimate</p>
                  <h4 className="mt-0.5 text-sm font-extrabold text-text">How active are you?</h4>
                </div>
                <span className="hidden shrink-0 items-center gap-1.5 rounded-full bg-card px-2.5 py-1 text-[10px] font-bold text-muted ring-1 ring-border sm:inline-flex">
                  <Sparkles size={11} className="text-accent" /> Personalised
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted">Pick the option closest to your typical week.</p>

              <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
                {ACTIVITY_LEVELS.map((l) => (
                  <button
                    key={l.key}
                    type="button"
                    aria-pressed={activityLevel === l.key}
                    title={l.desc}
                    onClick={() => {
                      setActivityLevel(l.key)
                      tapSoft()
                    }}
                    className={`press cursor-pointer rounded-xl border px-2 py-2.5 text-center text-[11px] font-bold last:col-span-2 sm:last:col-span-1 sm:text-xs ${
                      activityLevel === l.key
                        ? 'border-accent bg-accent-dim text-accent'
                        : 'border-border bg-card text-muted hover:border-accent/40 hover:text-text'
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
              <p className="mt-2.5 flex items-start gap-2 text-xs leading-relaxed text-muted">
                <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                <span>
                  <span className="font-bold text-text">{selectedActivity.label}:</span> {selectedActivity.desc}
                </span>
              </p>

              {plan && recommendedTargets ? (
                <div className="mt-4 overflow-hidden rounded-2xl border border-accent/25 bg-card">
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-accent-dim px-4 py-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                        Recommended calories
                      </p>
                      <p className="mt-0.5 text-2xl font-extrabold tracking-tight text-text">
                        {fmtNum(recommendedTargets.calorieTarget || 0)}
                        <span className="ml-1 text-xs font-semibold text-muted">kcal / day</span>
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1.5 text-[11px] font-bold text-accent ring-1 ring-accent/20">
                      <ActiveGoalIcon size={13} /> {activeGoal.label}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4">
                    {[
                      { label: 'BMR (at rest)', value: `${fmtNum(plan.bmr)} kcal` },
                      { label: 'Maintenance', value: `${fmtNum(plan.maintenance)} kcal` },
                      { label: 'Protein goal', value: `${fmtNum(recommendedTargets.proteinTarget || 0)} g` },
                      { label: 'Water goal', value: `${fmtNum(recommendedTargets.waterTarget || 0)} ml` },
                    ].map((stat, i) => (
                      <div
                        key={stat.label}
                        className={`px-3 py-3 text-center ${
                          i >= 2 ? 'border-t border-border sm:border-t-0' : ''
                        } ${i % 2 === 1 ? 'border-l border-border' : ''} ${
                          i >= 1 ? 'sm:border-l sm:border-border' : ''
                        }`}
                      >
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">{stat.label}</p>
                        <p className="mt-1 text-sm font-extrabold text-text">{stat.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="mt-4 flex items-start gap-3 rounded-2xl border border-dashed border-border bg-card p-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-dim text-accent">
                    <Sparkles size={16} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-text">Your estimate will appear here</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted">
                      Add your age, height and current weight in{' '}
                      <button
                        type="button"
                        onClick={() => jumpTo('about')}
                        className="font-bold text-accent hover:underline"
                      >
                        About you
                      </button>{' '}
                      to see personalised calories, protein and water.
                    </p>
                  </div>
                </div>
              )}

              <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                <Button
                  type="button"
                  onClick={autoCalc}
                  disabled={!recommendedTargets}
                  className="w-full sm:flex-1"
                  aria-label="Auto-Calculate from Profile"
                >
                  <Calculator size={16} />
                  <span className="sm:hidden">Auto-Calculate</span>
                  <span className="hidden sm:inline">Auto-Calculate from Profile</span>
                </Button>
                <Button
                  type="button"
                  onClick={resetToRecommended}
                  variant="outline"
                  disabled={!recommendedTargets}
                  className="w-full sm:w-auto"
                >
                  <RotateCcw size={15} /> Reset to Recommended
                </Button>
              </div>
              <p className="mt-2.5 text-center text-[11px] leading-relaxed text-muted sm:text-left">
                Fills your daily targets below — you can still edit them.
              </p>
            </div>
          )}

          <div className={showCalculator ? 'min-w-0 xl:border-l xl:border-border xl:pl-5' : 'min-w-0'}>
            <div className="mb-3 flex items-start justify-between gap-2">
              <div>
                <h4 className="text-sm font-extrabold text-text">Your daily targets</h4>
                <p className="mt-0.5 text-xs text-muted">What FITTRACK tracks for you every day.</p>
              </div>
              <span className="hidden shrink-0 items-center gap-1 rounded-full bg-accent-dim px-2.5 py-1 text-[10px] font-bold text-accent sm:inline-flex">
                <Check size={11} /> Editable
              </span>
            </div>

            <div
              className={`grid grid-cols-2 gap-3 sm:grid-cols-3 ${
                showCalculator ? '' : 'xl:grid-cols-6'
              }`}
            >
              {targetFields.map((f) => (
                <label
                  key={f.id}
                  htmlFor={f.id}
                  className="block cursor-text rounded-2xl border border-border bg-tile/50 p-3 transition-colors focus-within:border-accent/60 focus-within:bg-card"
                >
                  <span className="mb-2 flex items-center gap-2">
                    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${f.tone}`}>
                      {f.icon}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[11px] font-extrabold text-text">{f.label}</span>
                      <span className="block truncate text-[9px] font-semibold uppercase tracking-wide text-muted">
                        {f.unit}
                      </span>
                    </span>
                  </span>
                  <input
                    id={f.id}
                    type="number"
                    inputMode="numeric"
                    min={f.min}
                    max={f.max}
                    value={f.value}
                    onChange={(e) => f.set(e.target.value)}
                    placeholder={f.placeholder}
                    className="h-10 w-full rounded-xl border border-border bg-card px-3 text-sm font-bold text-text outline-none transition-colors placeholder:font-medium placeholder:text-muted/70 focus:border-accent/60"
                  />
                </label>
              ))}
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-muted">
              Tip: use the calculator to fill these from your profile, or type your own values. Don't forget to save.
            </p>
          </div>
        </div>
      </Card>

      {/* Save */}
      <div className="mt-5 rounded-[22px] border border-border bg-card p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-accent-dim text-accent">
              <Check size={18} />
            </span>
            <div>
              <p className="text-sm font-extrabold text-text">Save your changes</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">
                Updates your targets across FITTRACK.
              </p>
            </div>
          </div>
          <Button
            size="lg"
            onClick={validateAndSave}
            disabled={saving}
            className="w-full sm:w-auto sm:min-w-40"
          >
            {saving ? (
              <>
                <Loader2 size={18} className="animate-spin" /> Saving...
              </>
            ) : saved ? (
              <>
                <Check size={18} /> Saved!
              </>
            ) : (
              <>
                <Check size={18} /> Save changes
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Floating error toast — always visible above the mobile tab bar */}
      {error && (
        <div className="pointer-events-none fixed inset-x-4 bottom-[calc(5.75rem+var(--safe-bottom))] z-50 lg:bottom-6 lg:left-64 lg:right-6">
          <div
            role="alert"
            className="animate-rise pointer-events-auto mx-auto flex max-w-md items-start gap-2.5 rounded-2xl border border-danger/30 bg-card px-4 py-3 text-sm text-danger shadow-2xl"
          >
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <p className="min-w-0 flex-1 leading-snug">{error}</p>
            <button
              type="button"
              onClick={() => setError('')}
              aria-label="Dismiss error"
              className="press -mr-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-danger hover:bg-danger/10"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

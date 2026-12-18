import { useState, useEffect, useMemo, useRef } from 'react'
import {
  Camera,
  Check,
  Droplets,
  Flame,
  Images,
  TrendingDown,
  TrendingUp,
  User,
  X,
} from 'lucide-react'
import { useApp } from '../store/AppContext'
import type { Goal, Gender } from '../types'
import { fmtNum } from '../utils/nutrition'
import { ACTIVITY_LEVELS, caloriePlan, type ActivityLevel } from '../utils/calories'
import { autoCalculateTargets } from '../utils/nutritionEngine'
import { Card, PageHeader, Button, Input } from '../components/ui'
import { tapSoft } from '../utils/haptics'
import { readAvatarFile } from '../utils/image'

const inputCls =
  'h-11 w-full rounded-xl border border-border bg-tile px-3.5 text-sm text-text outline-none transition-colors focus:border-accent/60'
const labelCls = 'mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted'
const selectCls = `${inputCls} cursor-pointer appearance-none bg-no-repeat bg-right`
const goalOptions: { value: Goal; label: string; desc: string; icon: React.ComponentType<{ size?: number }> }[] = [
  { value: 'lose', label: 'Lose Weight', desc: 'Calorie deficit for fat loss', icon: TrendingDown },
  { value: 'maintain', label: 'Maintain Weight', desc: 'Stay at current weight', icon: Flame },
  { value: 'gain', label: 'Gain Muscle', desc: 'Calorie surplus for muscle growth', icon: TrendingUp },
]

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
  const [showTargetsExpanded, setShowTargetsExpanded] = useState(true)

  const plan = useMemo(() => {
    if (Number(weight) <= 0 || Number(height) <= 0 || Number(age) <= 0) return null
    return caloriePlan(
      {
        ...profile,
        age: Number(age) || 0,
        heightCm: Number(height) || 0,
        weightKg: Number(weight) || 0,
        goal,
      },
      activityLevel,
    )
  }, [profile, age, height, weight, goal, activityLevel])

  const recommendedTargets = useMemo(() => {
    if (Number(weight) <= 0 || Number(height) <= 0 || Number(age) <= 0) return null
    return autoCalculateTargets({
      ...profile,
      age: Number(age) || 0,
      heightCm: Number(height) || 0,
      weightKg: Number(weight) || 0,
      goal,
    })
  }, [profile, age, height, weight, goal])

  const bmi = Number(weight) > 0 && Number(height) > 0
    ? Number(weight) / Math.pow(Number(height) / 100, 2)
    : 0
  const bmiLabel =
    bmi <= 0 ? '—' : bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Healthy' : bmi < 30 ? 'Overweight' : 'Obese'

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
      <PageHeader title="Profile" subtitle="Manage your personal details and fitness goals" />

      {/* Profile Header Card */}
      <Card className="mb-5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
          {/* Avatar */}
          <div className="relative flex-shrink-0">
            {profile.avatar ? (
              <img
                src={profile.avatar}
                alt="Profile photo"
                className="h-24 w-24 rounded-2xl object-cover"
              />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-accent-dim text-3xl font-extrabold text-accent">
                {initials || <User size={36} />}
              </div>
            )}
            <button
              type="button"
              onClick={() => cameraRef.current?.click()}
              aria-label="Take profile photo with camera"
              className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-accent text-white hover:brightness-105 press"
            >
              <Camera size={16} />
            </button>
            <button
              type="button"
              onClick={() => photoRef.current?.click()}
              aria-label="Choose profile photo from gallery"
              className="absolute bottom-0 left-0 flex h-8 w-8 items-center justify-center rounded-full bg-accent text-white hover:brightness-105 press"
            >
              <Images size={16} />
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

          {/* Name & Goal */}
          <div className="min-w-0 flex-1">
            <h2 className={`text-2xl font-extrabold ${name.trim() ? 'text-text' : 'text-muted'}`}>
              {name.trim() || 'Your Profile'}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {age && Number(age) > 0 ? `${age} yrs` : 'Age not set'} •
              {height && Number(height) > 0 ? `${fmtNum(Number(height))} cm` : 'Height not set'} •
              {weight && Number(weight) > 0 ? `${fmtNum(Number(weight), 1)} kg` : 'Weight not set'}
            </p>
            <div className="mt-2 inline-flex items-center gap-2 rounded-full bg-accent-dim px-3 py-1 text-sm font-semibold text-accent">
              {(() => {
                const g = goalOptions.find((opt) => opt.value === goal)
                return g?.icon ? <g.icon size={14} /> : null
              })()}
              {goalOptions.find((g) => g.value === goal)?.label || goal}
            </div>
          </div>

          {/* BMI & Weights */}
          <div className="flex flex-wrap items-center gap-3 sm:ml-auto">
            <div className="rounded-xl border border-border bg-tile px-5 py-3 text-center">
              <p className="text-xl font-extrabold text-text">{bmi > 0 ? fmtNum(bmi, 1) : '—'}</p>
              <p className="text-[11px] text-muted">BMI · {bmiLabel}</p>
            </div>
            <div className="rounded-xl border border-border bg-tile px-5 py-3 text-center">
              <p className="text-xl font-extrabold text-text">{weight && Number(weight) > 0 ? `${fmtNum(Number(weight), 1)} kg` : '—'}</p>
              <p className="text-[11px] text-muted">Current Weight</p>
            </div>
            <div className="rounded-xl border border-border bg-tile px-5 py-3 text-center">
              <p className="text-xl font-extrabold text-text">{target && Number(target) > 0 ? `${fmtNum(Number(target), 1)} kg` : '—'}</p>
              <p className="text-[11px] text-muted">Target Weight</p>
            </div>
          </div>
        </div>
      </Card>

      {error && (
        <div className="mb-5 rounded-xl bg-danger/5 px-4 py-3 text-sm text-danger flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError('')} className="press text-danger hover:underline">Dismiss</button>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Personal Information */}
        <Card>
          <h3 className="mb-4 flex items-center gap-2 font-bold text-text">
            <User size={17} className="text-accent" /> Personal Information
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className={labelCls}>Full Name</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter your name" />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Email Address</label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your email" />
            </div>
            <div>
              <label className={labelCls}>Age</label>
              <Input type="number" min={10} max={120} value={age} onChange={(e) => setAge(e.target.value)} placeholder="Age" />
            </div>
            <div>
              <label className={labelCls}>Gender</label>
              <select className={selectCls} value={gender} onChange={(e) => setGender(e.target.value as Gender)}>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Height (cm)</label>
              <Input type="number" min={100} max={250} value={height} onChange={(e) => setHeight(e.target.value)} placeholder="Height in cm" />
            </div>
            <div>
              <label className={labelCls}>Current Weight (kg)</label>
              <Input type="number" min={30} max={350} step={0.1} value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="Weight in kg" />
            </div>
            <div>
              <label className={labelCls}>Target Weight (kg)</label>
              <Input type="number" min={30} max={350} step={0.1} value={target} onChange={(e) => setTarget(e.target.value)} placeholder="Target weight" />
            </div>
          </div>
        </Card>

        {/* Fitness Goals */}
        <Card>
          <h3 className="mb-4 flex items-center gap-2 font-bold text-text">
            <User size={17} className="text-accent" /> Fitness Goal
          </h3>
          <p className="mb-4 text-sm text-muted">Select your primary fitness objective</p>
          <div className="grid gap-3">
            {goalOptions.map((g) => (
              <button
                key={g.value}
                onClick={() => {
                  setGoal(g.value)
                  tapSoft()
                }}
                className={`press relative flex items-center gap-4 rounded-xl border p-4 text-left transition-all ${
                  goal === g.value
                    ? 'border-accent bg-accent-dim text-accent'
                    : 'border-border bg-tile text-text hover:border-accent/50'
                }`}
              >
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  goal === g.value ? 'bg-accent text-white' : 'bg-card text-muted'
                }`}>
                  <g.icon size={18} />
                </div>
                <div className="min-w-0 flex-1 text-left">
                  <p className="font-semibold text-text">{g.label}</p>
                  <p className="text-xs text-muted">{g.desc}</p>
                </div>
                {goal === g.value && (
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-white">
                    <Check size={12} />
                  </div>
                )}
              </button>
            ))}
          </div>
        </Card>
      </div>

      {/* Daily Nutrition Targets */}
      <Card className="mb-5 mt-5" id="targets">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-bold text-text">
            <Flame size={17} className="text-accent" /> Daily Nutrition Targets
          </h3>
          <button
            type="button"
            onClick={() => setShowTargetsExpanded(!showTargetsExpanded)}
            className="press flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
          >
            {showTargetsExpanded ? <X size={16} /> : <Flame size={16} />}
            {showTargetsExpanded ? 'Hide Calculator' : 'Show Calculator'}
          </button>
        </div>

        <div className={`transition-all duration-300 ${!showTargetsExpanded ? 'h-0 overflow-hidden' : ''}`}>
          {/* Activity Level */}
          <div className="mb-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Activity Level</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {ACTIVITY_LEVELS.map((l) => (
                <button
                  key={l.key}
                  onClick={() => {
                    setActivityLevel(l.key)
                    tapSoft()
                  }}
                  title={l.desc}
                  className={`press cursor-pointer rounded-xl border px-2 py-2.5 text-center text-xs font-semibold transition-all ${
                    activityLevel === l.key
                      ? 'border-accent bg-accent-dim text-accent'
                      : 'border-border bg-tile text-muted hover:text-text'
                  }`}
                >
                  {l.label}
                  <span className="mt-0.5 block text-[9px] font-medium opacity-70">{l.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Calculator Results */}
          {(plan || recommendedTargets) && (
            <div className="mb-4 rounded-xl bg-tile p-4">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">
                Recommended Targets (based on Mifflin-St Jeor + Activity Level)
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                {plan && (
                  <>
                    <div className="rounded-xl border border-border p-3 text-center">
                      <p className="text-xs text-muted">BMR</p>
                      <p className="text-xl font-extrabold text-text">{fmtNum(plan.bmr)} kcal</p>
                    </div>
                    <div className="rounded-xl border border-border p-3 text-center">
                      <p className="text-xs text-muted">Maintenance (TDEE)</p>
                      <p className="text-xl font-extrabold text-text">{fmtNum(plan.maintenance)} kcal</p>
                    </div>
                    <div className="rounded-xl border border-border p-3 text-center">
                      <p className="text-xs text-muted">Protein</p>
                      <p className="text-xl font-extrabold text-text">{fmtNum(plan.protein.maintenance)} g</p>
                    </div>
                  </>
                )}
                {recommendedTargets && (
                  <>
                    <div className="rounded-xl border border-accent bg-accent-dim p-3 text-center">
                      <p className="text-xs text-muted">Calories ({goalOptions.find((g) => g.value === goal)?.label})</p>
                      <p className="text-xl font-extrabold text-accent">{fmtNum(recommendedTargets.calorieTarget || 0)} kcal</p>
                    </div>
                    <div className="rounded-xl border border-border p-3 text-center">
                      <p className="text-xs text-muted">Protein</p>
                      <p className="text-xl font-extrabold text-text">{fmtNum(recommendedTargets.proteinTarget || 0)} g</p>
                    </div>
                    <div className="rounded-xl border border-border p-3 text-center">
                      <p className="text-xs text-muted">Water</p>
                      <p className="text-xl font-extrabold text-text">{fmtNum(recommendedTargets.waterTarget || 0)} ml</p>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Manual Targets Input */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className={labelCls}>
                <span className="flex items-center gap-1.5">
                  <Flame size={12} className="text-accent" /> Calories (kcal)
                </span>
              </label>
              <Input type="number" min={1000} max={6000} value={calorieTarget} onChange={(e) => setCalorieTarget(e.target.value)} placeholder="Calories" />
            </div>
            <div>
              <label className={labelCls}>
                <span className="flex items-center gap-1.5">
                  <Check size={12} className="text-accent" /> Protein (g)
                </span>
              </label>
              <Input type="number" min={30} max={400} value={proteinTarget} onChange={(e) => setProteinTarget(e.target.value)} placeholder="Protein" />
            </div>
            <div>
              <label className={labelCls}>
                <span className="flex items-center gap-1.5">
                  <Droplets size={12} className="text-[water]" /> Carbs (g)
                </span>
              </label>
              <Input type="number" min={0} max={800} value={carbsTarget} onChange={(e) => setCarbsTarget(e.target.value)} placeholder="Carbs" />
            </div>
            <div>
              <label className={labelCls}>
                <span className="flex items-center gap-1.5">
                  <Droplets size={12} className="text-[fat]" /> Fat (g)
                </span>
              </label>
              <Input type="number" min={0} max={200} value={fatTarget} onChange={(e) => setFatTarget(e.target.value)} placeholder="Fat" />
            </div>
            <div className="sm:col-span-2 lg:col-span-2">
              <label className={labelCls}>
                <span className="flex items-center gap-1.5">
                  <Droplets size={12} className="text-[fat]" /> Fiber (g)
                </span>
              </label>
              <Input type="number" min={0} max={100} value={fiberTarget} onChange={(e) => setFiberTarget(e.target.value)} placeholder="Fiber" />
            </div>
            <div>
              <label className={labelCls}>
                <span className="flex items-center gap-1.5">
                  <Droplets size={12} className="text-water" /> Water (ml)
                </span>
              </label>
              <Input type="number" min={250} max={10000} value={waterTarget} onChange={(e) => setWaterTarget(e.target.value)} placeholder="Water" />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-4 flex flex-wrap gap-3">
            <Button onClick={autoCalc} variant="outline" disabled={!recommendedTargets}>
              <Flame size={16} /> Auto-Calculate from Profile
            </Button>
            <Button onClick={resetToRecommended} variant="outline" disabled={!recommendedTargets}>
              <TrendingDown size={16} /> Reset to Recommended
            </Button>
          </div>
        </div>
      </Card>

      {/* Save Button */}
      <div className="mt-5 flex justify-end">
        <Button size="lg" onClick={validateAndSave} disabled={saving}>
          {saving ? (
            <>
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
              Saving...
            </>
          ) : saved ? (
            <>Saved!</>
          ) : (
            <>Save</>
          )}
        </Button>
      </div>
    </div>
  )
}
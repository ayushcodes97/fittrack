import { useState } from 'react'
import { Check, Droplets, Flame, Save, TrendingDown, TrendingUp, User } from 'lucide-react'
import { Button, Card, PageHeader } from '../components/ui'
import { useApp } from '../store/AppContext'
import type { Goal } from '../types'
import { fmtNum } from '../utils/nutrition'
import { ACTIVITY_LEVELS, caloriePlan, type ActivityLevel } from '../utils/calories'
import { autoCalculateTargets } from '../utils/nutritionEngine'
import { tapSoft } from '../utils/haptics'

const inputCls =
  'h-11 w-full rounded-xl border border-border bg-tile px-3.5 text-sm text-text outline-none transition-colors focus:border-accent/60'
const labelCls = 'mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted'

export default function Profile() {
  const { profile, updateProfile } = useApp()
  const [saved, setSaved] = useState(false)

  const [name, setName] = useState(profile.name)
  const [age, setAge] = useState(String(profile.age))
  const [height, setHeight] = useState(String(profile.heightCm))
  const [weight, setWeight] = useState(String(profile.weightKg))
  const [target, setTarget] = useState(String(profile.targetWeightKg))
  const [goal, setGoal] = useState<Goal>(profile.goal)
  const [calorieTarget, setCalorieTarget] = useState(String(profile.calorieTarget))
  const [proteinTarget, setProteinTarget] = useState(String(profile.proteinTarget))
  const [waterTarget, setWaterTarget] = useState(String(profile.waterTarget))

  /* ---- Calorie calculator (maintenance / cutting / bulking) ---- */
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>('moderate')
  const [applied, setApplied] = useState<'cutting' | 'maintenance' | 'bulking' | null>(null)

  const plan = caloriePlan(
    {
      ...profile,
      age: Number(age) || 0,
      heightCm: Number(height) || 0,
      weightKg: Number(weight) || 0,
    },
    activityLevel,
  )

  const bmi =
    profile.weightKg > 0 && profile.heightCm > 0
      ? profile.weightKg / Math.pow(profile.heightCm / 100, 2)
      : 0
  const bmiLabel =
    bmi <= 0 ? '—' : bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Healthy' : bmi < 30 ? 'Overweight' : 'Obese'

  const autoCalc = () => {
    const updatedProfile = {
      ...profile,
      age: Number(age) || 0,
      heightCm: Number(height) || 0,
      weightKg: Number(weight) || 0,
      goal,
    }
    const targets = autoCalculateTargets(updatedProfile)
    setCalorieTarget(String(targets.calorieTarget || 0))
    setProteinTarget(String(targets.proteinTarget || 0))
    setWaterTarget(String(targets.waterTarget || 0))
    tapSoft()
  }

  const saveInfo = () => {
    const numOr = (value: string, current: number, min: number, max: number) => {
      const n = Number(value)
      if (!Number.isFinite(n) || n <= 0) return current
      return Math.min(max, Math.max(min, n))
    }
    updateProfile({
      name: name.trim() || profile.name,
      age: numOr(age, profile.age, 10, 120),
      heightCm: numOr(height, profile.heightCm, 100, 250),
      weightKg: numOr(weight, profile.weightKg, 30, 350),
      targetWeightKg: numOr(target, profile.targetWeightKg, 30, 350),
      goal,
      calorieTarget: numOr(calorieTarget, profile.calorieTarget, 1000, 6000),
      proteinTarget: numOr(proteinTarget, profile.proteinTarget, 30, 400),
      waterTarget: numOr(waterTarget, profile.waterTarget, 1000, 8000),
    })
    setSaved(true)
    setTimeout(() => setSaved(false), 1600)
  }

  const initials = profile.name
    .trim()
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <div>
      <PageHeader title="Profile" subtitle="Personal details, goals and daily targets" />

      {/* Identity card */}
      <Card className="mb-5 flex flex-wrap items-center gap-5">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-dim text-xl font-extrabold text-accent">
          {initials || <User size={26} />}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className={`text-xl font-extrabold ${profile.name.trim() ? 'text-text' : 'text-muted'}`}>
            {profile.name.trim() || 'Your profile'}
          </h2>
          <p className="text-sm text-muted">
            {[profile.age > 0 ? `${profile.age} yrs` : null, profile.heightCm > 0 ? `${fmtNum(profile.heightCm)} cm` : null, profile.weightKg > 0 ? `${fmtNum(profile.weightKg, 1)} kg` : null]
              .filter(Boolean)
              .join(' · ') || 'Add your age, height and weight below'}
          </p>
        </div>
        <div className="flex basis-full gap-3 lg:basis-auto">
          <div className="rounded-2xl border border-border bg-tile px-4 py-3 text-center">
            <p className="text-lg font-extrabold text-text">{bmi > 0 ? fmtNum(bmi, 1) : '—'}</p>
            <p className="text-[11px] text-muted">BMI · {bmiLabel}</p>
          </div>
          <div className="rounded-2xl border border-border bg-tile px-4 py-3 text-center">
            <p className="text-lg font-extrabold capitalize text-accent">{profile.goal}</p>
            <p className="text-[11px] text-muted">Fitness goal</p>
          </div>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Personal info */}
        <Card>
          <h3 className="mb-4 flex items-center gap-2 font-bold text-text">
            <User size={17} className="text-accent" /> Personal Information
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className={labelCls}>Name</label>
              <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Age</label>
              <input className={inputCls} type="number" value={age} onChange={(e) => setAge(e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Gender</label>
              <select className={`${inputCls} cursor-pointer`} value={profile.gender} onChange={(e) => updateProfile({ gender: e.target.value as typeof profile.gender })}>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Height (cm)</label>
              <input className={inputCls} type="number" value={height} onChange={(e) => setHeight(e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Current weight (kg)</label>
              <input className={inputCls} type="number" value={weight} onChange={(e) => setWeight(e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Target weight (kg)</label>
              <input className={inputCls} type="number" value={target} onChange={(e) => setTarget(e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Fitness goal</label>
              <select className={`${inputCls} cursor-pointer`} value={goal} onChange={(e) => setGoal(e.target.value as Goal)}>
                <option value="lose">Lose weight</option>
                <option value="maintain">Maintain weight</option>
                <option value="gain">Gain muscle</option>
              </select>
            </div>
          </div>
        </Card>

        {/* Daily Targets */}
        <Card>
          <h3 className="mb-4 flex items-center gap-2 font-bold text-text">
            <Flame size={17} className="text-accent" /> Daily Targets
          </h3>
          <div className="grid gap-4">
            <div>
              <label className={labelCls}>
                <span className="flex items-center gap-1.5">
                  <Flame size={12} className="text-accent" /> Calorie target (kcal)
                </span>
              </label>
              <input className={inputCls} type="number" value={calorieTarget} onChange={(e) => setCalorieTarget(e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>
                <span className="flex items-center gap-1.5">
                  <Check size={12} className="text-accent" /> Protein target (g)
                </span>
              </label>
              <input className={inputCls} type="number" value={proteinTarget} onChange={(e) => setProteinTarget(e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>
                <span className="flex items-center gap-1.5">
                  <Droplets size={12} className="text-[water]" /> Water target (ml)
                </span>
              </label>
              <input className={inputCls} type="number" value={waterTarget} onChange={(e) => setWaterTarget(e.target.value)} />
            </div>
          </div>
          <button onClick={autoCalc} className="w-full py-2.5 rounded-xl border border-dashed border-border bg-transparent text-accent text-sm font-medium press hover:bg-accent/10 transition-colors">
            ↻ Auto-calculate from profile data
          </button>
        </Card>

        {/* Maintenance Calorie Calculator (full width) */}
        <Card className="lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 font-bold text-text">
                <Flame size={17} className="text-accent" /> Maintenance Calorie Calculator
              </h3>
              <p className="mt-0.5 text-xs text-muted">
                Estimated daily calories based on Mifflin-St Jeor — adjust activity level below
              </p>
            </div>
            {plan && (
              <span className="rounded-full bg-accent-dim px-3 py-1 text-[11px] font-bold text-accent">
                BMR {fmtNum(plan.bmr)} kcal
              </span>
            )}
          </div>

          {/* activity level */}
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Activity level</p>
          <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {ACTIVITY_LEVELS.map((l) => (
              <button
                key={l.key}
                onClick={() => setActivityLevel(l.key)}
                title={l.desc}
                className={`press cursor-pointer rounded-xl border px-2 py-2.5 text-center text-xs font-semibold transition-all ${
                  activityLevel === l.key ? 'border-accent bg-accent-dim text-accent' : 'border-border bg-tile text-muted hover:text-text'
                }`}
              >
                {l.label}
                <span className="mt-0.5 block text-[9px] font-medium opacity-70">{l.desc}</span>
              </button>
            ))}
          </div>

          {plan ? (
            <div className="grid gap-3 sm:grid-cols-3">
              {([
                { key: 'cutting', label: 'Cutting', kcal: plan.cutting, protein: plan.protein.cutting, icon: TrendingDown, tone: 'text-carbs', bg: 'bg-carbs/10' },
                { key: 'maintenance', label: 'Maintenance', kcal: plan.maintenance, protein: plan.protein.maintenance, icon: Flame, tone: 'text-accent', bg: 'bg-accent-dim' },
                { key: 'bulking', label: 'Bulking', kcal: plan.bulking, protein: plan.protein.bulking, icon: TrendingUp, tone: 'text-protein', bg: 'bg-protein/10' },
              ] as const).map((p) => {
                const Icon = p.icon
                const isApplied = applied === p.key
                return (
                  <div key={p.key} className="rounded-2xl border border-border p-4">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-bold text-text">
                        <span className={`flex h-6 w-6 items-center justify-center rounded-lg ${p.bg} ${p.tone}`}>
                          <Icon size={13} />
                        </span>
                        {p.label}
                      </span>
                    </div>
                    <p className="text-xl font-extrabold text-text">
                      {fmtNum(p.kcal)} <span className="text-[10px] font-medium text-muted">kcal/day</span>
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      Protein <span className="font-bold text-text">{p.protein} g</span>
                      <span className="opacity-70"> ({Math.round((p.protein / Math.max(1, Number(weight) || 1)) * 10) / 10} g/kg)</span>
                    </p>
                    <button
                      onClick={() => {
                        updateProfile({ calorieTarget: p.kcal, proteinTarget: p.protein })
                        setCalorieTarget(String(p.kcal))
                        setProteinTarget(String(p.protein))
                        setApplied(p.key)
                      }}
                      className={`press mt-3 w-full cursor-pointer rounded-xl border px-3 py-2 text-xs font-bold transition-all ${
                        isApplied ? 'border-accent bg-accent text-white' : 'border-border bg-tile text-muted hover:border-accent/50 hover:text-accent'
                      }`}
                    >
                      {isApplied ? (
                        <span className="flex items-center justify-center gap-1">
                          <Check size={12} /> Applied as target
                        </span>
                      ) : (
                        'Use as my target'
                      )}
                    </button>
                  </div>
                )
              })}
            </div>
          ) : (
            <p className="rounded-xl bg-tile px-3.5 py-3 text-xs text-muted">
              Add your age, height and current weight above to calculate your calories.
            </p>
          )}
        </Card>
      </div>

      {/* Save button */}
      <div className="mt-5 flex justify-end">
        <Button size="lg" onClick={saveInfo}>
          {saved ? (
            <>
              <Check size={17} /> Saved!
            </>
          ) : (
            <>
              <Save size={16} /> Save changes
            </>
          )}
        </Button>
      </div>
    </div>
  )
}
import type {
  BodyMeasurement,
  ExerciseEntry,
  Food,
  MealEntry,
  MealType,
  WaterEntry,
  WeightEntry,
  WorkoutSession,
  Profile,
} from '../types'
import { EXERCISE_TYPES } from '../types'
import { foodById } from '../data/foods'
import { addDaysISO, fmtWeekday, fromISO, lastNDays, todayISO } from './date'
import { fmtNum, fmtWater, fmtWeight } from './nutrition'

/* ------------------------------------------------------------------ */
/*  Daily aggregates                                                   */
/* ------------------------------------------------------------------ */

export interface StatsSource {
  mealEntries: MealEntry[]
  waterEntries: WaterEntry[]
  exercises: ExerciseEntry[]
  weights: WeightEntry[]
  workouts: WorkoutSession[]
  steps: Record<string, number>
  customFoods?: Food[]
}

export interface StatsDay {
  date: string
  label: string
  calories: number
  protein: number
  carbs: number
  fat: number
  fiber: number
  sugar: number
  water: number
  burned: number
  activityMinutes: number
  steps: number
  workoutVolume: number
  workoutSets: number
  workoutCount: number
}

function dayLabel(iso: string): string {
  return `${fmtWeekday(iso)} ${fromISO(iso).getDate()}`
}

const isValidDate = (d: unknown): d is string =>
  typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)

function dateRangeFromAll(src: StatsSource): string[] {
  const today = todayISO()
  let earliest = today
  const consider = (d: unknown) => {
    if (isValidDate(d) && d < earliest) earliest = d
  }
  for (const e of src.mealEntries) consider(e.date)
  for (const e of src.waterEntries) consider(e.date)
  for (const e of src.exercises) consider(e.date)
  for (const e of src.weights) consider(e.date)
  for (const e of src.workouts) consider(e.date)
  for (const d of Object.keys(src.steps)) consider(d)

  const out: string[] = []
  let d = earliest
  let guard = 0
  while (d <= today && guard < 3660) {
    out.push(d)
    d = addDaysISO(d, 1)
    guard++
  }
  return out.length > 0 ? out : [today]
}

/** Build per-day totals for the last N days or for every recorded day. */
export function buildDailyStats(days: number | 'all', src: StatsSource): StatsDay[] {
  const dates = days === 'all' ? dateRangeFromAll(src) : lastNDays(days)

  const mealByDate = new Map<
    string,
    { calories: number; protein: number; carbs: number; fat: number; fiber: number; sugar: number }
  >()
  for (const e of src.mealEntries) {
    if (!isValidDate(e.date)) continue
    const cur = mealByDate.get(e.date) ?? {
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      fiber: 0,
      sugar: 0,
    }
    const m = entryMacros(e, src.customFoods)
    cur.calories += m.calories
    cur.protein += m.protein
    cur.carbs += m.carbs
    cur.fat += m.fat
    cur.fiber += m.fiber
    cur.sugar += m.sugar
    mealByDate.set(e.date, cur)
  }

  const actByDate = new Map<string, { minutes: number; burned: number }>()
  for (const ex of src.exercises) {
    if (!isValidDate(ex.date)) continue
    const cur = actByDate.get(ex.date) ?? { minutes: 0, burned: 0 }
    cur.minutes += Number.isFinite(ex.duration) && ex.duration > 0 ? ex.duration : 0
    cur.burned += Number.isFinite(ex.calories) && ex.calories > 0 ? ex.calories : 0
    actByDate.set(ex.date, cur)
  }

  const workoutByDate = new Map<string, { volume: number; sets: number; count: number }>()
  for (const s of src.workouts) {
    if (!isValidDate(s.date)) continue
    if (typeof s.calories === 'number' && Number.isFinite(s.calories) && s.calories > 0) {
      const act = actByDate.get(s.date) ?? { minutes: 0, burned: 0 }
      act.burned += s.calories
      actByDate.set(s.date, act)
    }
    const cur = workoutByDate.get(s.date) ?? { volume: 0, sets: 0, count: 0 }
    cur.count += 1
    for (const ex of s.exercises ?? []) {
      for (const set of ex.sets ?? []) {
        if (!set.completed) continue
        cur.sets += 1
        const w = Number.isFinite(set.weightKg) ? set.weightKg : 0
        const r = Number.isFinite(set.reps) ? set.reps : 0
        cur.volume += w * r
      }
    }
    workoutByDate.set(s.date, cur)
  }

  const waterByDate = new Map<string, number>()
  for (const w of src.waterEntries) {
    if (!isValidDate(w.date)) continue
    waterByDate.set(w.date, (waterByDate.get(w.date) ?? 0) + (Number.isFinite(w.amount) && w.amount > 0 ? w.amount : 0))
  }

  return dates.map((date) => {
    const m = mealByDate.get(date)
    const a = actByDate.get(date)
    const w = workoutByDate.get(date)
    return {
      date,
      label: dayLabel(date),
      calories: Math.round(m?.calories ?? 0),
      protein: Math.round((m?.protein ?? 0) * 10) / 10,
      carbs: Math.round((m?.carbs ?? 0) * 10) / 10,
      fat: Math.round((m?.fat ?? 0) * 10) / 10,
      fiber: Math.round((m?.fiber ?? 0) * 10) / 10,
      sugar: Math.round((m?.sugar ?? 0) * 10) / 10,
      water: Math.round(waterByDate.get(date) ?? 0),
      burned: Math.round(a?.burned ?? 0),
      activityMinutes: Math.round(a?.minutes ?? 0),
      steps: Math.round(src.steps[date] ?? 0),
      workoutVolume: Math.round(w?.volume ?? 0),
      workoutSets: w?.sets ?? 0,
      workoutCount: w?.count ?? 0,
    }
  })
}

/** Resolve a food's per-serving macros (works for custom foods too). */
export function entryMacros(e: MealEntry, customFoods: Food[] = []) {
  const food = customFoods.find((f) => f.id === e.foodId) ?? foodById(e.foodId)
  const k = Number.isFinite(e.servings) && e.servings > 0 ? e.servings : 0
  if (!food) return { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0 }
  const num = (v: unknown) => (Number.isFinite(v) ? (v as number) : 0)
  const ext = food as Food & { fiber?: number; sugar?: number }
  return {
    calories: Math.round(num(food.calories) * k),
    protein: Math.round(num(food.protein) * k * 10) / 10,
    carbs: Math.round(num(food.carbs) * k * 10) / 10,
    fat: Math.round(num(food.fat) * k * 10) / 10,
    fiber: Math.round(num(ext.fiber) * k * 10) / 10,
    sugar: Math.round(num(ext.sugar) * k * 10) / 10,
  }
}

/* ------------------------------------------------------------------ */
/*  Aggregations for charts / tables                                   */
/* ------------------------------------------------------------------ */

export interface TopFood {
  foodId: string
  name: string
  servings: number
  calories: number
  protein: number
  carbs: number
  fat: number
  count: number
}

/** Most-logged foods in the given entries */
export function topFoods(entries: MealEntry[], customFoods: Food[], limit = 8): TopFood[] {
  const map = new Map<string, TopFood>()
  for (const e of entries) {
    const food = customFoods.find((f) => f.id === e.foodId) ?? foodById(e.foodId)
    if (!food) continue
    const m = entryMacros(e, customFoods)
    const k = Number.isFinite(e.servings) ? e.servings : 0
    const cur = map.get(e.foodId) ?? {
      foodId: e.foodId,
      name: food.name,
      servings: 0,
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      count: 0,
    }
    cur.servings += k
    cur.calories += m.calories
    cur.protein += m.protein
    cur.carbs += m.carbs
    cur.fat += m.fat
    cur.count += 1
    map.set(e.foodId, cur)
  }
  return Array.from(map.values())
    .sort((a, b) => b.calories - a.calories)
    .slice(0, limit)
}

export const MEAL_LABELS: Record<MealType, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snacks: 'Snacks',
}

export interface MealTypeShare {
  mealType: MealType
  label: string
  calories: number
  entries: number
}

export function mealTypeShares(entries: MealEntry[], customFoods: Food[]): MealTypeShare[] {
  const out: MealTypeShare[] = (Object.keys(MEAL_LABELS) as MealType[]).map((t) => ({
    mealType: t,
    label: MEAL_LABELS[t],
    calories: 0,
    entries: 0,
  }))
  const byType = new Map(out.map((o) => [o.mealType, o]))
  for (const e of entries) {
    const row = byType.get(e.mealType)
    if (!row) continue
    row.calories += entryMacros(e, customFoods).calories
    row.entries += 1
  }
  return out
}

export interface ActivitySummary {
  type: string
  label: string
  minutes: number
  calories: number
  distance: number
  sessions: number
}

export function activitySummary(exercises: ExerciseEntry[]): ActivitySummary[] {
  const map = new Map<string, ActivitySummary>()
  for (const e of exercises) {
    const meta = EXERCISE_TYPES.find((t) => t.key === e.type)
    const cur = map.get(e.type) ?? {
      type: e.type,
      label: meta?.label ?? e.type,
      minutes: 0,
      calories: 0,
      distance: 0,
      sessions: 0,
    }
    cur.minutes += Number.isFinite(e.duration) ? e.duration : 0
    cur.calories += Number.isFinite(e.calories) ? e.calories : 0
    cur.distance += Number.isFinite(e.distance) ? (e.distance as number) : 0
    cur.sessions += 1
    map.set(e.type, cur)
  }
  return Array.from(map.values()).sort((a, b) => b.calories - a.calories)
}

export interface ExerciseVolume {
  exerciseId: string
  name: string
  volume: number
  sets: number
  reps: number
  maxWeight: number
  sessions: number
}

/** Total lifting volume per exercise across all sessions */
export function exerciseVolumes(sessions: WorkoutSession[]): ExerciseVolume[] {
  const map = new Map<string, ExerciseVolume & { sessionIds: Set<string> }>()
  for (const s of sessions) {
    for (const ex of s.exercises ?? []) {
      const cur = map.get(ex.exerciseId) ?? {
        exerciseId: ex.exerciseId,
        name: ex.exerciseName,
        volume: 0,
        sets: 0,
        reps: 0,
        maxWeight: 0,
        sessions: 0,
        sessionIds: new Set<string>(),
      }
      cur.sessionIds.add(s.id)
      for (const set of ex.sets ?? []) {
        if (!set.completed) continue
        const w = Number.isFinite(set.weightKg) ? set.weightKg : 0
        const r = Number.isFinite(set.reps) ? set.reps : 0
        cur.volume += w * r
        cur.sets += 1
        cur.reps += r
        cur.maxWeight = Math.max(cur.maxWeight, w)
      }
      map.set(ex.exerciseId, cur)
    }
  }
  return Array.from(map.values())
    .map(({ sessionIds, ...rest }) => ({ ...rest, sessions: sessionIds.size }))
    .sort((a, b) => b.volume - a.volume)
}

/* ------------------------------------------------------------------ */
/*  Personal records (progressive overload)                            */
/* ------------------------------------------------------------------ */

export interface PersonalRecord {
  exerciseId: string
  exerciseName: string
  /** Heaviest completed set in the best-volume session (most reps wins a tie) */
  weightKg: number
  /** Reps in the heaviest completed set of the best-volume session */
  reps: number
  /** Completed sets for this exercise in the best-volume session */
  sets: number
  /** Σ (weight × reps) across completed sets in the best-volume session */
  volume: number
  /** Heaviest weight lifted across all sessions */
  heaviestKg: number
  /** Best Epley estimated 1RM: weight × (1 + reps / 30) */
  epley1RM: number
  date: string
}

interface PRSessionAggregate {
  exerciseId: string
  exerciseName: string
  weightKg: number
  reps: number
  sets: number
  totalReps: number
  volume: number
  date: string
}

function isBetterPR(candidate: PRSessionAggregate, existing: PRSessionAggregate): boolean {
  if (candidate.volume !== existing.volume) return candidate.volume > existing.volume
  if (candidate.totalReps !== existing.totalReps) return candidate.totalReps > existing.totalReps
  if (candidate.sets !== existing.sets) return candidate.sets > existing.sets
  if (candidate.weightKg !== existing.weightKg) return candidate.weightKg > existing.weightKg
  return candidate.date > existing.date
}

/**
 * Best session per exercise by total completed volume (weight × reps × sets).
 * Only completed sets with reps are counted; bodyweight sets (weight 0) are
 * ranked by total reps when volume is tied. Also tracks the heaviest weight
 * lifted and the best Epley estimated 1RM across all sessions.
 */
export function computePRs(sessions: WorkoutSession[]): PersonalRecord[] {
  const best = new Map<string, PRSessionAggregate>()
  const allTime = new Map<string, { heaviestKg: number; epley1RM: number }>()
  for (const s of sessions) {
    const perSession = new Map<string, PRSessionAggregate>()
    for (const ex of s.exercises ?? []) {
      for (const set of ex.sets ?? []) {
        if (!set.completed) continue
        const weightKg = Number.isFinite(set.weightKg) && set.weightKg > 0 ? set.weightKg : 0
        const reps = Number.isFinite(set.reps) && set.reps > 0 ? set.reps : 0
        if (reps <= 0) continue
        const overall = allTime.get(ex.exerciseId) ?? { heaviestKg: 0, epley1RM: 0 }
        if (weightKg > overall.heaviestKg) overall.heaviestKg = weightKg
        if (weightKg > 0) {
          const epley = weightKg * (1 + reps / 30)
          if (epley > overall.epley1RM) overall.epley1RM = epley
        }
        allTime.set(ex.exerciseId, overall)
        const cur = perSession.get(ex.exerciseId) ?? {
          exerciseId: ex.exerciseId,
          exerciseName: ex.exerciseName,
          weightKg: 0,
          reps: 0,
          sets: 0,
          totalReps: 0,
          volume: 0,
          date: s.date,
        }
        cur.sets += 1
        cur.totalReps += reps
        cur.volume += weightKg * reps
        if (weightKg > cur.weightKg || (weightKg === cur.weightKg && reps > cur.reps)) {
          cur.weightKg = weightKg
          cur.reps = reps
        }
        if (!cur.exerciseName && ex.exerciseName) cur.exerciseName = ex.exerciseName
        perSession.set(ex.exerciseId, cur)
      }
    }
    for (const [exerciseId, candidate] of perSession) {
      const existing = best.get(exerciseId)
      if (!existing || isBetterPR(candidate, existing)) best.set(exerciseId, candidate)
    }
  }
  return Array.from(best.values())
    .map(({ totalReps: _totalReps, ...record }) => {
      const overall = allTime.get(record.exerciseId)
      return {
        ...record,
        heaviestKg: Math.round((overall?.heaviestKg ?? record.weightKg) * 100) / 100,
        epley1RM: Math.round((overall?.epley1RM ?? 0) * 10) / 10,
      }
    })
    .sort(
      (a, b) =>
        b.volume - a.volume ||
        b.sets - a.sets ||
        b.weightKg - a.weightKg ||
        (a.date < b.date ? 1 : a.date > b.date ? -1 : 0),
    )
}

/* ------------------------------------------------------------------ */
/*  Unified record log                                                 */
/* ------------------------------------------------------------------ */

export type RecordKind = 'meal' | 'water' | 'weight' | 'measurement' | 'workout' | 'activity' | 'steps'

export interface UserRecord {
  id: string
  kind: RecordKind
  date: string
  time?: string
  title: string
  detail: string
  value: string
}

export const RECORD_KIND_META: Record<RecordKind, { label: string }> = {
  meal: { label: 'Meal' },
  water: { label: 'Water' },
  weight: { label: 'Weight' },
  measurement: { label: 'Measurement' },
  workout: { label: 'Workout' },
  activity: { label: 'Activity' },
  steps: { label: 'Steps' },
}

const MEASUREMENT_FIELDS: { key: keyof Omit<BodyMeasurement, 'id' | 'date'>; label: string }[] = [
  { key: 'chestCm', label: 'Chest' },
  { key: 'waistCm', label: 'Waist' },
  { key: 'hipsCm', label: 'Hips' },
  { key: 'bicepsCm', label: 'Biceps' },
  { key: 'thighsCm', label: 'Thighs' },
  { key: 'neckCm', label: 'Neck' },
]

/** Every stored record from every tracker, newest first */
export function collectRecords(
  src: StatsSource & { measurements: BodyMeasurement[]; profile: Profile },
): UserRecord[] {
  const out: UserRecord[] = []
  const foodName = (id: string) =>
    src.customFoods?.find((f) => f.id === id)?.name ?? foodById(id)?.name ?? 'Unknown food'

  for (const e of src.mealEntries) {
    out.push({
      id: `meal-${e.id}`,
      kind: 'meal',
      date: e.date,
      title: foodName(e.foodId),
      detail: `${MEAL_LABELS[e.mealType] ?? e.mealType} · ${fmtNum(e.servings, 2)} serving${e.servings === 1 ? '' : 's'}`,
      value: `${fmtNum(entryMacros(e, src.customFoods).calories)} kcal`,
    })
  }

  for (const w of src.waterEntries) {
    out.push({
      id: `water-${w.id}`,
      kind: 'water',
      date: w.date,
      time: w.time,
      title: 'Water intake',
      detail: w.time ? `Logged at ${w.time}` : 'Logged',
      value: fmtWater(src.profile, w.amount),
    })
  }

  for (const w of src.weights) {
    out.push({
      id: `weight-${w.id}`,
      kind: 'weight',
      date: w.date,
      title: 'Weigh-in',
      detail: 'Body weight',
      value: fmtWeight(src.profile, w.kg),
    })
  }

  for (const m of src.measurements) {
    const parts = MEASUREMENT_FIELDS.filter((f) => m[f.key] != null).map(
      (f) => `${f.label} ${fmtNum(m[f.key] as number, 1)} cm`,
    )
    out.push({
      id: `measurement-${m.id}`,
      kind: 'measurement',
      date: m.date,
      title: 'Body measurements',
      detail: parts.length > 0 ? parts.join(' · ') : 'No values recorded',
      value: `${parts.length} reading${parts.length === 1 ? '' : 's'}`,
    })
  }

  for (const s of src.workouts) {
    let sets = 0
    let volume = 0
    for (const ex of s.exercises ?? []) {
      for (const set of ex.sets ?? []) {
        if (!set.completed) continue
        sets += 1
        volume += (Number.isFinite(set.weightKg) ? set.weightKg : 0) * (Number.isFinite(set.reps) ? set.reps : 0)
      }
    }
    out.push({
      id: `workout-${s.id}`,
      kind: 'workout',
      date: s.date,
      title: s.name || 'Workout',
      detail: `${s.exercises?.length ?? 0} exercise${(s.exercises?.length ?? 0) === 1 ? '' : 's'} · ${sets} set${sets === 1 ? '' : 's'} completed${s.durationMinutes > 0 ? ` · ${s.durationMinutes} min` : ''}`,
      value: volume > 0 ? `${fmtWeight(src.profile, volume, 0)} total volume` : `${sets} sets`,
    })
  }

  for (const ex of src.exercises) {
    const meta = EXERCISE_TYPES.find((t) => t.key === ex.type)
    out.push({
      id: `activity-${ex.id}`,
      kind: 'activity',
      date: ex.date,
      title: ex.name || meta?.label || 'Activity',
      detail: `${meta?.label ?? ex.type} · ${fmtNum(ex.duration)} min${ex.distance ? ` · ${fmtNum(ex.distance, 1)} km` : ''}`,
      value: `${fmtNum(ex.calories)} kcal burned`,
    })
  }

  for (const [date, count] of Object.entries(src.steps)) {
    if (!isValidDate(date) || !Number.isFinite(count) || count <= 0) continue
    out.push({
      id: `steps-${date}`,
      kind: 'steps',
      date,
      title: 'Daily steps',
      detail: 'Step count',
      value: `${fmtNum(count)} steps`,
    })
  }

  return out.sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1
    if (a.time && b.time && a.time !== b.time) return a.time < b.time ? 1 : -1
    return a.id < b.id ? 1 : -1
  })
}

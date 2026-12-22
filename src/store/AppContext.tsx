import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type {
  BodyMeasurement,
  ExerciseEntry,
  ExerciseType,
  Food,
  MealEntry,
  MealType,
  Profile,
  Recipe,
  WaterEntry,
  WeightEntry,
  WorkoutRoutine,
  WorkoutSession,
} from '../types'
import {
  initialProfile,
} from '../data/mock'
import { EXERCISE_TYPES } from '../types'
import { registerCustomFoods } from '../data/foods'
import { estimateBurn } from '../utils/nutrition'
import { syncReminders } from '../utils/notifications'
import { nowTime, todayISO } from '../utils/date'
import { tapSuccess } from '../utils/haptics'

export function uid(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

/* ------------------------------------------------------------------ */
/*  Local database — everything persists to localStorage               */
/* ------------------------------------------------------------------ */

// v2 — blank database (demo seed data removed); bumping the key resets old installs
const STORAGE_KEY = 'fittrack-database-v2'

interface PersistedState {
  profile: Profile
  mealEntries: MealEntry[]
  waterEntries: WaterEntry[]
  exercises: ExerciseEntry[]
  weights: WeightEntry[]
  workoutSessions: WorkoutSession[]
  workoutRoutines: WorkoutRoutine[]
  recipes: Recipe[]
  customFoods: Food[]
  myDietIds: string[]
  /** Dates (ISO yyyy-mm-dd) the user marked as a healthy day */
  healthStreakDates: string[]
  /** Daily step counts — date (ISO) → steps. Filled manually on web, from
   *  Health Connect / HealthKit once wrapped as a mobile app. */
  steps: Record<string, number>
  /** Body measurements (chest/waist/hips/biceps/thighs in cm) */
  measurements: BodyMeasurement[]
}

function defaultState(): PersistedState {
  return {
    profile: initialProfile,
    mealEntries: [],
    waterEntries: [],
    exercises: [],
    weights: [],
    workoutSessions: [],
    workoutRoutines: [],
    recipes: [],
    customFoods: [],
    myDietIds: [],
    healthStreakDates: [],
    steps: {},
    measurements: [],
  }
}

function normalizeSteps(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const out: Record<string, number> = {}
  for (const [date, value] of Object.entries(raw as Record<string, unknown>)) {
    const n = Number(value)
    if (/^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(n) && n >= 0) out[date] = Math.round(n)
  }
  return out
}

function normalizeDateList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  return Array.from(
    new Set(raw.filter((date): date is string => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date))),
  ).sort()
}

/** Keep only plain object entries from a persisted array field. */
function objectItems<T>(raw: unknown, fallback: T[]): T[] {
  if (!Array.isArray(raw)) return fallback
  return raw.filter(
    (item): item is T => typeof item === 'object' && item !== null && !Array.isArray(item),
  )
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState()
    const parsed = JSON.parse(raw) as Partial<PersistedState>
    const base = defaultState()
    // Custom accent presets are no longer supported. Drop only that legacy
    // field while preserving every other saved profile setting.
    const savedProfile = { ...(parsed.profile ?? {}) } as Partial<Profile> & { accent?: string }
    delete savedProfile.accent
    const profile = { ...base.profile, ...savedProfile }
    // nested settings may be missing or partial in older saves
    profile.notifications = { ...base.profile.notifications, ...(parsed.profile?.notifications ?? {}) }
    // ensure new profile fields exist
    if (typeof profile.name !== 'string') profile.name = base.profile.name
    if (typeof profile.email !== 'string') profile.email = ''
    if (typeof profile.avatar !== 'string') profile.avatar = ''
    if (profile.gender !== 'male' && profile.gender !== 'female' && profile.gender !== 'other') {
      profile.gender = base.profile.gender
    }
    if (profile.goal !== 'lose' && profile.goal !== 'maintain' && profile.goal !== 'gain') {
      profile.goal = base.profile.goal
    }
    if (profile.units !== 'metric' && profile.units !== 'imperial') profile.units = base.profile.units
    if (typeof profile.carbsTarget !== 'number') profile.carbsTarget = 0
    if (typeof profile.fatTarget !== 'number') profile.fatTarget = 0
    if (typeof profile.fiberTarget !== 'number') profile.fiberTarget = 0
    // numeric fields must never stay NaN/strings from a damaged save
    const numericProfileKeys = [
      'age',
      'heightCm',
      'weightKg',
      'targetWeightKg',
      'calorieTarget',
      'proteinTarget',
      'waterTarget',
    ] as const
    for (const key of numericProfileKeys) {
      const value = profile[key]
      if (typeof value !== 'number' || !Number.isFinite(value)) profile[key] = base.profile[key]
    }
    // A missing/negative goal means "not set" (0) — never invent a goal here.
    if (profile.waterTarget < 0) profile.waterTarget = 0
    return {
      profile,
      mealEntries: objectItems(parsed.mealEntries, base.mealEntries),
      waterEntries: objectItems(parsed.waterEntries, base.waterEntries),
      exercises: objectItems(parsed.exercises, base.exercises),
      weights: objectItems(parsed.weights, base.weights),
      workoutSessions: objectItems(parsed.workoutSessions, base.workoutSessions),
      workoutRoutines: objectItems(parsed.workoutRoutines, base.workoutRoutines).filter(
        (routine) =>
          typeof routine.id === 'string' &&
          typeof routine.name === 'string' &&
          Array.isArray(routine.exercises),
      ),
      recipes: objectItems(parsed.recipes, base.recipes),
      customFoods: objectItems(parsed.customFoods, []),
      myDietIds: Array.isArray(parsed.myDietIds)
        ? parsed.myDietIds.filter((id): id is string => typeof id === 'string')
        : [],
      healthStreakDates: normalizeDateList(parsed.healthStreakDates),
      steps: normalizeSteps(parsed.steps),
      measurements: objectItems(parsed.measurements, []),
    }
  } catch {
    return defaultState()
  }
}

export function resetDatabase(): void {
  localStorage.removeItem(STORAGE_KEY)
}

interface AppContextValue {
  profile: Profile
  mealEntries: MealEntry[]
  waterEntries: WaterEntry[]
  exercises: ExerciseEntry[]
  weights: WeightEntry[]
  workoutSessions: WorkoutSession[]
  workoutRoutines: WorkoutRoutine[]
  recipes: Recipe[]
  customFoods: Food[]
  myDietIds: string[]
  healthStreakDates: string[]
  steps: Record<string, number>
  measurements: BodyMeasurement[]
  addMealEntry: (date: string, mealType: MealType, foodId: string, servings: number) => void
  updateMealEntry: (id: string, servings: number) => void
  deleteMealEntry: (id: string) => void
  addWater: (date: string, amount: number) => void
  deleteWater: (id: string) => void
  addExercise: (input: { date: string; type: ExerciseType; name: string; duration: number; distance?: number }) => void
  deleteExercise: (id: string) => void
  addWeight: (date: string, kg: number) => void
  deleteWeight: (id: string) => void
  addWorkoutSession: (session: Omit<WorkoutSession, 'id' | 'createdAt'>) => void
  deleteWorkoutSession: (id: string) => void
  addWorkoutRoutine: (routine: Omit<WorkoutRoutine, 'id' | 'createdAt' | 'updatedAt'>) => void
  deleteWorkoutRoutine: (id: string) => void
  addRecipe: (recipe: Omit<Recipe, 'id' | 'createdAt' | 'updatedAt'>) => void
  deleteRecipe: (id: string) => void
  updateProfile: (patch: Partial<Profile>) => void
  addCustomFood: (food: Food) => void
  deleteCustomFood: (id: string) => void
  toggleDiet: (id: string) => void
  toggleHealthStreak: (date: string) => void
  setSteps: (date: string, count: number | ((prev: number) => number)) => void
  addMeasurement: (m: Omit<BodyMeasurement, 'id'>) => void
  deleteMeasurement: (id: string) => void
  resetAllData: () => void
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(loadState)
  const {
    profile,
    mealEntries,
    waterEntries,
    exercises,
    weights,
    workoutSessions,
    workoutRoutines,
    recipes,
    customFoods,
    myDietIds,
    healthStreakDates,
    steps,
    measurements,
  } = state

  // Persist on every change — this is the app's local database
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // storage full/blocked — keep the app running in-memory
    }
  }, [state])

  // Make custom foods visible to data/foods lookups (foodById, FoodSearch)
  useEffect(() => {
    registerCustomFoods(customFoods)
  }, [customFoods])

  // Re-schedule local notifications whenever relevant data changes (debounced):
  // skipped meals / pending protein / water deficit decide which nudges are active
  useEffect(() => {
    const t = setTimeout(() => {
      void syncReminders({ profile, mealEntries, waterEntries }).catch(() => null)
    }, 3000)
    return () => clearTimeout(t)
  }, [profile, mealEntries, waterEntries])

  const addMealEntry = useCallback((date: string, mealType: MealType, foodId: string, servings: number) => {
    const safeServings = Math.max(0.25, Number.isFinite(servings) ? servings : 0.25)
    setState((prev) => ({
      ...prev,
      mealEntries: [...prev.mealEntries, { id: uid(), date, mealType, foodId, servings: safeServings }],
    }))
    void tapSuccess()
  }, [])

  const updateMealEntry = useCallback((id: string, servings: number) => {
    setState((prev) => ({
      ...prev,
      mealEntries: prev.mealEntries.map((e) => (e.id === id ? { ...e, servings: Math.max(0.25, servings) } : e)),
    }))
  }, [])

  const deleteMealEntry = useCallback((id: string) => {
    setState((prev) => ({ ...prev, mealEntries: prev.mealEntries.filter((e) => e.id !== id) }))
  }, [])

  const addWater = useCallback((date: string, amount: number) => {
    setState((prev) => ({
      ...prev,
      waterEntries: [
        ...prev.waterEntries,
        { id: uid(), date, amount: Math.max(50, Math.round(amount)), time: nowTime() },
      ],
    }))
    void tapSuccess()
  }, [])

  const deleteWater = useCallback((id: string) => {
    setState((prev) => ({ ...prev, waterEntries: prev.waterEntries.filter((e) => e.id !== id) }))
  }, [])

  const addExercise = useCallback(
    (input: { date: string; type: ExerciseType; name: string; duration: number; distance?: number }) => {
      setState((prev) => {
        const meta = EXERCISE_TYPES.find((t) => t.key === input.type)
        const duration = Math.max(0, Number.isFinite(input.duration) ? input.duration : 0)
        const calories = estimateBurn(meta?.met ?? 5, prev.profile.weightKg, duration)
        return { ...prev, exercises: [...prev.exercises, { id: uid(), ...input, duration, calories }] }
      })
      void tapSuccess()
    },
    [],
  )

  const deleteExercise = useCallback((id: string) => {
    setState((prev) => ({ ...prev, exercises: prev.exercises.filter((e) => e.id !== id) }))
  }, [])

  const addWeight = useCallback((date: string, kg: number) => {
    if (!Number.isFinite(kg) || kg < 20 || kg > 400) return
    setState((prev) => {
      const existing = prev.weights.find((w) => w.date === date)
      const weights = existing
        ? prev.weights.map((w) => (w.date === date ? { ...w, kg } : w))
        : [...prev.weights, { id: uid(), date, kg }]
      return { ...prev, weights, profile: { ...prev.profile, weightKg: kg } }
    })
    void tapSuccess()
  }, [])

  const deleteWeight = useCallback((id: string) => {
    setState((prev) => {
      const weights = prev.weights.filter((w) => w.id !== id)
      const latest = weights.reduce<WeightEntry | null>(
        (acc, w) => (!acc || w.date >= acc.date ? w : acc),
        null,
      )
      return {
        ...prev,
        weights,
        profile: latest ? { ...prev.profile, weightKg: latest.kg } : prev.profile,
      }
    })
  }, [])

  const addWorkoutSession = useCallback((session: Omit<WorkoutSession, 'id' | 'createdAt'>) => {
    setState((prev) => {
      const newSession: WorkoutSession = {
        ...session,
        id: uid(),
        createdAt: new Date().toISOString(),
      }
      return {
        ...prev,
        workoutSessions: [...prev.workoutSessions, newSession],
      }
    })
    void tapSuccess()
  }, [])

  const deleteWorkoutSession = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      workoutSessions: prev.workoutSessions.filter((s) => s.id !== id),
    }))
  }, [])

  const addWorkoutRoutine = useCallback(
    (routine: Omit<WorkoutRoutine, 'id' | 'createdAt' | 'updatedAt'>) => {
      setState((prev) => {
        const now = new Date().toISOString()
        const newRoutine: WorkoutRoutine = {
          ...routine,
          id: uid(),
          createdAt: now,
          updatedAt: now,
        }
        return {
          ...prev,
          workoutRoutines: [...prev.workoutRoutines, newRoutine],
        }
      })
      void tapSuccess()
    },
    [],
  )

  const deleteWorkoutRoutine = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      workoutRoutines: prev.workoutRoutines.filter((routine) => routine.id !== id),
    }))
  }, [])

  const addRecipe = useCallback((recipe: Omit<Recipe, 'id' | 'createdAt' | 'updatedAt'>) => {
    setState((prev) => {
      const now = new Date().toISOString()
      const newRecipe: Recipe = {
        ...recipe,
        id: uid(),
        createdAt: now,
        updatedAt: now,
      }
      return {
        ...prev,
        recipes: [...prev.recipes, newRecipe],
      }
    })
    void tapSuccess()
  }, [])

  const deleteRecipe = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      recipes: prev.recipes.filter((r) => r.id !== id),
    }))
  }, [])

  const updateProfile = useCallback((p: Partial<Profile>) => {
    setState((prev) => ({ ...prev, profile: { ...prev.profile, ...p } }))
  }, [])

  const addCustomFood = useCallback((food: Food) => {
    setState((prev) => ({
      ...prev,
      customFoods: prev.customFoods.some((f) => f.id === food.id)
        ? prev.customFoods.map((f) => (f.id === food.id ? food : f))
        : [...prev.customFoods, food],
    }))
  }, [])

  const deleteCustomFood = useCallback((id: string) => {
    setState((prev) => ({ ...prev, customFoods: prev.customFoods.filter((f) => f.id !== id) }))
  }, [])

  const toggleDiet = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      myDietIds: prev.myDietIds.includes(id)
        ? prev.myDietIds.filter((d) => d !== id)
        : [...prev.myDietIds, id],
    }))
  }, [])

  const toggleHealthStreak = useCallback((date: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return
    setState((prev) => ({
      ...prev,
      healthStreakDates: prev.healthStreakDates.includes(date)
        ? prev.healthStreakDates.filter((d) => d !== date)
        : [...prev.healthStreakDates, date].sort(),
    }))
  }, [])

  const setSteps = useCallback((date: string, count: number | ((prev: number) => number)) => {
    setState((prev) => {
      const current = prev.steps[date] ?? 0
      const next = typeof count === 'function' ? count(current) : count
      const steps = { ...prev.steps }
      if (next > 0) steps[date] = Math.round(next)
      else delete steps[date]
      return { ...prev, steps }
    })
  }, [])

  const addMeasurement = useCallback((m: Omit<BodyMeasurement, 'id'>) => {
    setState((prev) => ({
      ...prev,
      measurements: [...prev.measurements, { ...m, id: uid() }],
    }))
    void tapSuccess()
  }, [])

  const deleteMeasurement = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      measurements: prev.measurements.filter((m) => m.id !== id),
    }))
  }, [])

  const resetAllData = useCallback(() => {
    resetDatabase()
    setState(defaultState())
  }, [])

  const value = useMemo<AppContextValue>(
    () => ({
      profile,
      mealEntries,
      waterEntries,
      exercises,
      weights,
      workoutSessions,
      workoutRoutines,
      recipes,
      customFoods,
      myDietIds,
      healthStreakDates,
      steps,
      measurements,
      addMealEntry,
      updateMealEntry,
      deleteMealEntry,
      addWater,
      deleteWater,
      addExercise,
      deleteExercise,
      addWeight,
      deleteWeight,
      addWorkoutSession,
      deleteWorkoutSession,
      addWorkoutRoutine,
      deleteWorkoutRoutine,
      addRecipe,
      deleteRecipe,
      updateProfile,
      addCustomFood,
      deleteCustomFood,
      toggleDiet,
      toggleHealthStreak,
      setSteps,
      addMeasurement,
      deleteMeasurement,
      resetAllData,
    }),
    [
      profile,
      mealEntries,
      waterEntries,
      exercises,
      weights,
      workoutSessions,
      workoutRoutines,
      recipes,
      customFoods,
      myDietIds,
      healthStreakDates,
      steps,
      measurements,
      addMealEntry,
      updateMealEntry,
      deleteMealEntry,
      addWater,
      deleteWater,
      addExercise,
      deleteExercise,
      addWeight,
      deleteWeight,
      addWorkoutSession,
      deleteWorkoutSession,
      addWorkoutRoutine,
      deleteWorkoutRoutine,
      addRecipe,
      deleteRecipe,
      updateProfile,
      addCustomFood,
      deleteCustomFood,
      toggleDiet,
      toggleHealthStreak,
      setSteps,
      addMeasurement,
      deleteMeasurement,
      resetAllData,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>')
  return ctx
}

/** Convenience hook: today's date string (stable per render) */
export function useToday(): string {
  return useMemo(() => todayISO(), [])
}

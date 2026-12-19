import type { ExerciseEntry, ExtendedFood, Food, MacroTotals, MealEntry, Profile, WaterEntry, WorkoutSession } from '../types'
import { foodById, scaleMacros } from '../data/foods'
import { lastNDays } from './date'

/** Extended macro totals including fiber and sugar */
export interface ExtendedMacroTotals extends MacroTotals {
  fiber: number
  sugar: number
}

function resolveFood(foodId: string, customFoods: Food[] = []): Food | undefined {
  return customFoods.find((f) => f.id === foodId) ?? foodById(foodId)
}

function safeServings(servings: number): number {
  return Number.isFinite(servings) && servings > 0 ? servings : 0
}

function macroNum(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

const round1 = (n: number) => Math.round(n * 10) / 10

/** Nutrition totals for one meal entry (scaled by servings) */
export function entryMacros(entry: MealEntry, customFoods: Food[] = []): MacroTotals {
  const food = resolveFood(entry.foodId, customFoods)
  if (!food) return { calories: 0, protein: 0, carbs: 0, fat: 0 }
  const m = scaleMacros(food, safeServings(entry.servings))
  return {
    calories: Number.isFinite(m.calories) ? m.calories : 0,
    protein: Number.isFinite(m.protein) ? m.protein : 0,
    carbs: Number.isFinite(m.carbs) ? m.carbs : 0,
    fat: Number.isFinite(m.fat) ? m.fat : 0,
  }
}

/** Extended nutrition totals for one meal entry including fiber/sugar */
export function entryMacrosExtended(entry: MealEntry, customFoods: Food[] = []): ExtendedMacroTotals {
  const food = resolveFood(entry.foodId, customFoods)
  if (!food) return { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0 }
  const k = safeServings(entry.servings)
  if (k === 0) return { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0 }
  const ext = food as ExtendedFood
  return {
    calories: Math.round(macroNum(food.calories) * k),
    protein: round1(macroNum(food.protein) * k),
    carbs: round1(macroNum(food.carbs) * k),
    fat: round1(macroNum(food.fat) * k),
    fiber: round1(macroNum(ext.fiber) * k),
    sugar: round1(macroNum(ext.sugar) * k),
  }
}

/** Day totals including fiber/sugar */
export function dayMacrosExtended(
  entries: MealEntry[],
  date: string,
  customFoods: Food[] = [],
): ExtendedMacroTotals {
  return entries
    .filter((e) => e.date === date)
    .reduce<ExtendedMacroTotals>(
      (acc, e) => {
        const m = entryMacrosExtended(e, customFoods)
        return {
          calories: acc.calories + m.calories,
          protein: acc.protein + m.protein,
          carbs: acc.carbs + m.carbs,
          fat: acc.fat + m.fat,
          fiber: acc.fiber + m.fiber,
          sugar: acc.sugar + m.sugar,
        }
      },
      { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0 },
    )
}

export function dayMacros(entries: MealEntry[], date: string, customFoods: Food[] = []): MacroTotals {
  return entries
    .filter((e) => e.date === date)
    .reduce<MacroTotals>(
      (acc, e) => {
        const m = entryMacros(e, customFoods)
        return {
          calories: acc.calories + m.calories,
          protein: acc.protein + m.protein,
          carbs: acc.carbs + m.carbs,
          fat: acc.fat + m.fat,
        }
      },
      { calories: 0, protein: 0, carbs: 0, fat: 0 },
    )
}

export function mealMacros(
  entries: MealEntry[],
  date: string,
  mealType: MealEntry['mealType'],
  customFoods: Food[] = [],
): MacroTotals {
  return dayMacros(entries.filter((e) => e.mealType === mealType), date, customFoods)
}

export function burnedOn(
  exercises: ExerciseEntry[],
  date: string,
  workouts: WorkoutSession[] = [],
): number {
  const exerciseKcal = exercises
    .filter((e) => e.date === date)
    .reduce((sum, e) => sum + (Number.isFinite(e.calories) && e.calories > 0 ? e.calories : 0), 0)
  const workoutKcal = workouts
    .filter((w) => w.date === date)
    .reduce((sum, w) => {
      const kcal = w.calories
      return sum + (typeof kcal === 'number' && Number.isFinite(kcal) && kcal > 0 ? kcal : 0)
    }, 0)
  return exerciseKcal + workoutKcal
}

export function waterOn(entries: WaterEntry[], date: string): number {
  return entries
    .filter((e) => e.date === date)
    .reduce((sum, e) => sum + (Number.isFinite(e.amount) && e.amount > 0 ? e.amount : 0), 0)
}

/** Clamped water progress percentage; returns 0 when no valid goal is set. */
export function waterProgressPct(intake: number, goal: number): number {
  if (!Number.isFinite(goal) || goal <= 0 || !Number.isFinite(intake) || intake <= 0) return 0
  return Math.max(0, Math.min(100, (intake / goal) * 100))
}

/** Estimated calorie burn: MET formula (kcal/min = MET * 3.5 * kg / 200) */
export function estimateBurn(met: number, weightKg: number, minutes: number): number {
  if (
    !Number.isFinite(met) ||
    !Number.isFinite(weightKg) ||
    !Number.isFinite(minutes) ||
    met < 0 ||
    weightKg < 0 ||
    minutes < 0
  ) {
    return 0
  }
  return Math.round(met * 3.5 * weightKg * (minutes / 200))
}

/**
 * Macro targets for the day.
 *
 * Calories and protein come straight from the profile. Carbs and fat prefer the
 * user's own saved target (set in Profile > Daily Nutrition Targets) and only
 * fall back to a percentage split when they have not been set yet.
 */
export function macroTargets(profile: Profile) {
  return {
    calories: profile.calorieTarget,
    protein: profile.proteinTarget,
    carbs: profile.carbsTarget > 0
      ? profile.carbsTarget
      : Math.round((profile.calorieTarget * 0.45) / 4),
    fat: profile.fatTarget > 0
      ? profile.fatTarget
      : Math.round((profile.calorieTarget * 0.25) / 9),
    fiber: profile.fiberTarget > 0 ? profile.fiberTarget : 0,
  }
}

export interface DailyPoint {
  date: string
  calories: number
  protein: number
  carbs: number
  fat: number
  water: number
  burned: number
}

export function dailyPoints(
  mealEntries: MealEntry[],
  waterEntries: WaterEntry[],
  exercises: ExerciseEntry[],
  days: number,
  customFoods: Food[] = [],
  workouts: WorkoutSession[] = [],
): DailyPoint[] {
  return lastNDays(days).map((date) => ({
    date,
    ...dayMacros(mealEntries, date, customFoods),
    water: waterOn(waterEntries, date),
    burned: burnedOn(exercises, date, workouts),
  }))
}

/* ---------------------------- formatting ---------------------------- */

export function fmtNum(n: number, digits = 0): string {
  return n.toLocaleString('en-IN', { maximumFractionDigits: digits })
}

export function kgToLb(kg: number): number {
  return kg * 2.20462
}

export function mlToOz(ml: number): number {
  return ml / 29.5735
}

export function fmtWeight(profile: Profile, kg: number, digits = 1): string {
  return profile.units === 'imperial' ? `${fmtNum(kgToLb(kg), digits)} lb` : `${fmtNum(kg, digits)} kg`
}

export function fmtWater(profile: Profile, ml: number): string {
  return profile.units === 'imperial' ? `${fmtNum(mlToOz(ml), 0)} oz` : `${fmtNum(ml, 0)} ml`
}

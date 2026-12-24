export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snacks'

export type ExerciseType = 'strength' | 'running' | 'walking' | 'cycling' | 'cardio'

/** Training split used to organize exercises in the workout builder. */
export type WorkoutSplit = 'push' | 'pull' | 'legs' | 'core-cardio'

export type Goal = 'lose' | 'maintain' | 'gain'

export type Units = 'metric' | 'imperial'

export type Gender = 'male' | 'female' | 'other'

export interface Food {
  id: string
  name: string
  category: string
  servingLabel: string
  servingGrams: number
  /** Nutrition per single serving */
  calories: number
  protein: number
  carbs: number
  fat: number
}

export interface MealEntry {
  id: string
  foodId: string
  mealType: MealType
  date: string // yyyy-mm-dd
  /** Number of servings of the food's default serving size */
  servings: number
}

export interface WaterEntry {
  id: string
  date: string
  /** millilitres */
  amount: number
  /** HH:mm */
  time: string
}

export interface ExerciseEntry {
  id: string
  date: string
  type: ExerciseType
  name: string
  /** minutes */
  duration: number
  /** kcal burned */
  calories: number
  /** optional, kilometres */
  distance?: number
}

export interface WeightEntry {
  id: string
  date: string
  /** kilograms */
  kg: number
}

export interface Notifications {
  meals: boolean
  water: boolean
  weekly: boolean
  calorieGoal: boolean
  proteinGoal: boolean
  workout: boolean
}

export interface Profile {
  name: string
  email: string
  age: number
  gender: Gender
  heightCm: number
  weightKg: number
  targetWeightKg: number
  goal: Goal
  calorieTarget: number
  proteinTarget: number
  carbsTarget: number
  fatTarget: number
  fiberTarget: number
  /** millilitres per day */
  waterTarget: number
  units: Units
  notifications: Notifications
  /** Profile photo as a small square JPEG data URL (optional). */
  avatar?: string
}

export interface MacroTotals {
  calories: number
  protein: number
  carbs: number
  fat: number
}

/** One dish in a diet plan's sample day */
export interface DietMeal {
  /** Breakfast / Lunch / Snack / Dinner */
  meal: string
  /** Dish name, e.g. "Grilled fish with quinoa & salad" */
  dish: string
  kcal: number
  protein: number
  carbs: number
  fat: number
}

/** A diet plan shown on the Diets page */
export interface DietPlan {
  id: string
  name: string
  description: string
  /** e.g. 'Heart Health, Weight Maintenance' */
  goal: string
  /** per-day targets */
  kcal: number
  protein: number
  carbs: number
  fat: number
  /** tailwind gradient classes used as the cover fallback art */
  gradient: string
  /** Local cover photograph for the plan */
  image: string
  /** Practical rules — how to follow/prepare this plan */
  prep: string[]
  /** Sample day of dishes with per-dish macros */
  meals: DietMeal[]
}

/** Per-100g / 100ml nutrition. Null means the source has no value — never defaulted to 0. */
export interface NutritionPer100g {
  calories: number | null
  protein: number | null
  carbs: number | null
  fat: number | null
  fiber: number | null
  sugar: number | null
}

/** How complete/trustworthy the nutrition data for a scan result is. */
export type NutritionDataLabel = 'verified' | 'incomplete' | 'unavailable'

/** One detected component of a meal (e.g. a single dish on a thali plate). */
export interface ScanFoodItem {
  name: string
  servingLabel: string
  servingGrams: number
  per100g: NutritionPer100g
  /** True only when calories, protein, carbs and fat are all present. */
  nutritionAvailable: boolean
  dataLabel: NutritionDataLabel
  /** 0-1 confidence (AI identification for scans, field completeness for barcodes) */
  confidence: number
  estimateKind?: 'portion' | 'serving'
  estimatedGrams?: number
  /** short note, e.g. how it was identified */
  note?: string
}

/**
 * Result returned by the server's food scanner:
 * AI identifies the food + portion, nutrition is resolved from verified data.
 */
export interface ScanFoodResult extends ScanFoodItem {
  brand?: string
  barcode?: string
  /** Per-dish breakdown when the photo showed multiple items (e.g. a thali). */
  items?: ScanFoodItem[]
}

export interface MealTypeMeta {
  key: MealType
  label: string
  timeHint: string
}

export const MEAL_TYPES: MealTypeMeta[] = [
  { key: 'breakfast', label: 'Breakfast', timeHint: 'Start your day right' },
  { key: 'lunch', label: 'Lunch', timeHint: 'Midday fuel' },
  { key: 'dinner', label: 'Dinner', timeHint: 'End of day meal' },
  { key: 'snacks', label: 'Snacks', timeHint: 'Bites in between' },
]

export interface ExerciseTypeMeta {
  key: ExerciseType
  label: string
  met: number
  tracksDistance: boolean
  hint: string
}

export const EXERCISE_TYPES: ExerciseTypeMeta[] = [
  { key: 'strength', label: 'Strength Training', met: 5, tracksDistance: false, hint: 'Weights & resistance' },
  { key: 'running', label: 'Running', met: 10, tracksDistance: true, hint: 'Jog or sprint' },
  { key: 'walking', label: 'Walking', met: 3.5, tracksDistance: true, hint: 'Casual or brisk walk' },
  { key: 'cycling', label: 'Cycling', met: 8, tracksDistance: true, hint: 'Indoor or outdoor ride' },
  { key: 'cardio', label: 'Cardio', met: 7, tracksDistance: false, hint: 'HIIT, dance, circuits' },
]

/* ------------------------------------------------------------------ */
/*  Extended types for Phase 1-4                                      */
/* ------------------------------------------------------------------ */

/** Per-100g nutrition record with source tracking */
export interface FoodNutrition100g {
  calories: number
  protein: number
  carbs: number
  fat: number
  fiber?: number
  sugar?: number
}

/** Extended food with metadata */
export interface ExtendedFood extends Food {
  fiber?: number
  sugar?: number
  preparationState: 'raw' | 'cooked'
  dataSource: 'IFCT' | 'USDA' | 'OpenFoodFacts' | 'Manufacturer' | 'UserCreated' | 'AIEstimated'
  verificationStatus: 'verified' | 'pending' | 'unverified'
  keywords?: string[]
}

/** User-created recipe */
export interface Recipe {
  id: string
  name: string
  description: string
  /** Array of "Food Name, grams" strings, e.g. ["Paneer,100", "Onion,50"] */
  ingredients: string[]
  servings: number
  caloriesPerServing: number
  proteinPerServing: number
  carbsPerServing: number
  fatPerServing: number
  createdAt: string
  updatedAt: string
}

/** Hevy-style workout set */
export interface WorkoutSet {
  id: string
  workoutId: string
  exerciseId: string
  exerciseName: string
  setNumber: number
  weightKg: number
  reps: number
  /** Cardio metrics (optional — strength/resistance sets use weight & reps) */
  durationMin?: number
  distanceKm?: number
  speedKph?: number
  inclinePct?: number
  rpe?: number
  completed: boolean
  restSeconds?: number
}

/** Workout session */
export interface WorkoutSession {
  id: string
  name: string
  date: string
  /** Set when every exercise belongs to the same training split. */
  split?: WorkoutSplit
  exercises: WorkoutExercise[]
  durationMinutes: number
  /** Estimated calories burned, derived from duration and body weight. */
  calories?: number
  completed: boolean
  createdAt: string
}

/** Exercise within a workout */
export interface WorkoutExercise {
  exerciseId: string
  exerciseName: string
  muscleGroup: string
  /** Training split used to group this exercise in the workout builder. */
  split?: WorkoutSplit
  sets: WorkoutSet[]
  currentSetIndex: number
  completed: boolean
}

/** Catalogue exercise (static reference data) */
export interface Exercise {
  id: string
  name: string
  /** Muscle group id — see MUSCLE_GROUPS in src/data/exercises.ts */
  muscleGroup: string
  equipment: string
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced'
  instructions: string
}

/** One set prescription inside a saved workout routine. */
export interface WorkoutRoutineSet {
  id: string
  weightKg: number
  reps: number
  restSeconds: number
}

/** An exercise and its set prescriptions inside a saved routine. */
export interface WorkoutRoutineExercise {
  id: string
  exerciseId: string
  exerciseName: string
  muscleGroup: string
  split: WorkoutSplit
  sets: WorkoutRoutineSet[]
}

/** Reusable workout routine saved in the local database. */
export interface WorkoutRoutine {
  id: string
  name: string
  exercises: WorkoutRoutineExercise[]
  createdAt: string
  updatedAt: string
}

/** Body measurement record */
export interface BodyMeasurement {
  id: string
  date: string
  chestCm?: number
  waistCm?: number
  hipsCm?: number
  bicepsCm?: number
  thighsCm?: number
  neckCm?: number
}

/** Personal record */
export interface PersonalRecord {
  exerciseId: string
  exerciseName: string
  weightKg: number
  reps: number
  date: string
}

/** AI coach message */
export interface AICoachMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  contextUsed?: string[]
}

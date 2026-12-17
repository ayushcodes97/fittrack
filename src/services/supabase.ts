import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  // Supabase not configured — app still works with localStorage only
  // This is intentional for Phase 1-2 local development
}

export const supabase = createClient(supabaseUrl || '', supabaseAnonKey || '')

/* ------------------------------------------------------------------ */
/*  Types                                                             */
/* ------------------------------------------------------------------ */

export interface DbProfile {
  id: string
  email: string
  name: string
  age: number
  gender: 'male' | 'female' | 'other'
  height_cm: number
  weight_kg: number
  target_weight_kg: number
  goal: 'lose' | 'maintain' | 'gain'
  calorie_target: number
  protein_target: number
  water_target: number
  units: 'metric' | 'imperial'
  accent: string
  notifications: { meals: boolean; water: boolean; weekly: boolean }
  created_at: string
  updated_at: string
}

export interface DbFood {
  id: string
  name: string
  category: string
  serving_label: string
  serving_grams: number
  calories_per_100g: number
  protein_per_100g: number
  carbs_per_100g: number
  fat_per_100g: number
  fiber_per_100g: number
  sugar_per_100g: number
  preparation_state: 'raw' | 'cooked'
  data_source: string
  verification_status: 'verified' | 'pending' | 'user_created'
  is_public: boolean
  created_by?: string
  created_at: string
}

export interface DbMealEntry {
  id: string
  user_id: string
  food_id: string
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snacks'
  date: string
  servings: number
  consumed_at: string
}

export interface DbWorkout {
  id: string
  user_id: string
  name: string
  date: string
  duration_minutes: number
  completed: boolean
  created_at: string
}

export interface DbWorkoutSet {
  id: string
  workout_id: string
  exercise_id: string
  set_number: number
  weight_kg: number
  reps: number
  rpe?: number
  completed: boolean
}

export interface DbWeightLog {
  id: string
  user_id: string
  date: string
  weight_kg: number
  created_at: string
}

export interface DbBodyMeasurement {
  id: string
  user_id: string
  date: string
  chest_cm?: number
  waist_cm?: number
  hips_cm?: number
  biceps_cm?: number
  thighs_cm?: number
  created_at: string
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                           */
/* ------------------------------------------------------------------ */

export function isSupabaseConfigured(): boolean {
  return Boolean(supabaseUrl && supabaseAnonKey)
}

/* ------------------------------------------------------------------ */
/*  Profile                                                           */
/* ------------------------------------------------------------------ */

export async function getProfile(userId: string) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single()
  return { data, error }
}

export async function updateProfile(userId: string, patch: Partial<DbProfile>) {
  const { data, error } = await supabase
    .from('profiles')
    .update(patch)
    .eq('id', userId)
    .select()
    .single()
  return { data, error }
}

/* ------------------------------------------------------------------ */
/*  Foods (public + user)                                             */
/* ------------------------------------------------------------------ */

export async function getPublicFoods() {
  const { data, error } = await supabase
    .from('foods')
    .select('*')
    .eq('is_public', true)
    .eq('verification_status', 'verified')
    .order('category')
    .order('name')
  return { data, error }
}

export async function searchFoods(query: string, limit = 20) {
  const { data, error } = await supabase
    .from('foods')
    .select('*')
    .ilike('name', `%${query}%`)
    .eq('is_public', true)
    .limit(limit)
  return { data, error }
}

export async function getUserFoods(userId: string) {
  const { data, error } = await supabase
    .from('foods')
    .select('*')
    .eq('created_by', userId)
    .order('name')
  return { data, error }
}

export async function createUserFood(userId: string, food: Omit<DbFood, 'id' | 'created_at'>) {
  const { data, error } = await supabase
    .from('foods')
    .insert({ ...food, created_by: userId })
    .select()
    .single()
  return { data, error }
}

/* ------------------------------------------------------------------ */
/*  Meal Entries                                                      */
/* ------------------------------------------------------------------ */

export async function getMealEntries(userId: string, date?: string) {
  let query = supabase.from('meal_entries').select('*').eq('user_id', userId)
  if (date) query = query.eq('date', date)
  query = query.order('consumed_at', { ascending: false })
  const { data, error } = await query
  return { data, error }
}

export async function createMealEntry(userId: string, entry: Omit<DbMealEntry, 'id' | 'consumed_at'>) {
  const { data, error } = await supabase
    .from('meal_entries')
    .insert({ ...entry, user_id: userId, consumed_at: new Date().toISOString() })
    .select()
    .single()
  return { data, error }
}

export async function updateMealEntry(entryId: string, servings: number) {
  const { data, error } = await supabase
    .from('meal_entries')
    .update({ servings })
    .eq('id', entryId)
    .select()
    .single()
  return { data, error }
}

export async function deleteMealEntry(entryId: string) {
  const { error } = await supabase.from('meal_entries').delete().eq('id', entryId)
  return { error }
}

/* ------------------------------------------------------------------ */
/*  Workouts                                                          */
/* ------------------------------------------------------------------ */

export async function getWorkouts(userId: string) {
  const { data, error } = await supabase
    .from('workouts')
    .select('*, workout_sets(*)')
    .eq('user_id', userId)
    .order('date', { ascending: false })
  return { data, error }
}

export async function createWorkout(userId: string, workout: Omit<DbWorkout, 'id' | 'created_at'>) {
  const { data, error } = await supabase
    .from('workouts')
    .insert({ ...workout, user_id: userId })
    .select()
    .single()
  return { data, error }
}

export async function createWorkoutSet(workoutId: string, set: Omit<DbWorkoutSet, 'id'>) {
  const { data, error } = await supabase
    .from('workout_sets')
    .insert({ ...set, workout_id: workoutId })
    .select()
    .single()
  return { data, error }
}

/* ------------------------------------------------------------------ */
/*  Weight & Measurements                                             */
/* ------------------------------------------------------------------ */

export async function getWeightLogs(userId: string) {
  const { data, error } = await supabase
    .from('weight_logs')
    .select('*')
    .eq('user_id', userId)
    .order('date', { ascending: true })
  return { data, error }
}

export async function createWeightLog(userId: string, date: string, weightKg: number) {
  const { data, error } = await supabase
    .from('weight_logs')
    .insert({ user_id: userId, date, weight_kg: weightKg })
    .select()
    .single()
  return { data, error }
}

export async function getBodyMeasurements(userId: string) {
  const { data, error } = await supabase
    .from('body_measurements')
    .select('*')
    .eq('user_id', userId)
    .order('date', { ascending: true })
  return { data, error }
}

export async function createBodyMeasurement(userId: string, measurement: Omit<DbBodyMeasurement, 'id' | 'created_at'>) {
  const { data, error } = await supabase
    .from('body_measurements')
    .insert({ ...measurement, user_id: userId })
    .select()
    .single()
  return { data, error }
}
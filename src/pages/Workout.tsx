import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import {
  CheckCircle2,
  Plus,
  Minus,
  Trash2,
  Dumbbell,
  Timer as TimerIcon,
  ChevronLeft,
  Play,
} from 'lucide-react'
import RoutineBuilder, { type WorkoutRoutineDraft } from '../components/RoutineBuilder'
import { ExerciseThumb } from '../components/ExerciseThumb'
import { uid, useApp } from '../store/AppContext'
import { tapSoft } from '../utils/haptics'
import {
  EXERCISES,
  MUSCLE_GROUPS,
  WORKOUT_SPLITS,
  exerciseById,
  exercisesBySplit,
  workoutSplitById,
  workoutSplitForMuscleGroup,
} from '../data/exercises'
import { todayISO, fmtDuration } from '../utils/date'
import { sanitizeNumericInput } from '../utils/numericInput'
import { estimateBurn } from '../utils/nutrition'
import type { WorkoutRoutine, WorkoutSession, WorkoutSplit } from '../types'

type SetField = 'weight' | 'reps' | 'durationMin' | 'distanceKm' | 'speedKph' | 'inclinePct'
type CardioField = Exclude<SetField, 'weight' | 'reps'>

type SetEntry = {
  id: string
  weight: number
  reps: number
  completed: boolean
  restTimer: number
  /** Cardio metrics — only strength/resistance sets use weight & reps. */
  durationMin: number
  distanceKm: number
  speedKph: number
  inclinePct: number
}

const CARDIO_FIELD_META: Record<CardioField, { label: string; short: string; decimals: number }> = {
  durationMin: { label: 'Duration (min)', short: 'min', decimals: 0 },
  distanceKm: { label: 'Distance (km)', short: 'km', decimals: 1 },
  speedKph: { label: 'Speed (km/h)', short: 'km/h', decimals: 1 },
  inclinePct: { label: 'Incline (%)', short: '%', decimals: 1 },
}

const CARDIO_FIELDS_BY_KEY: Record<string, CardioField[]> = {
  running: ['durationMin', 'distanceKm', 'speedKph', 'inclinePct'],
  walking: ['durationMin', 'distanceKm', 'speedKph', 'inclinePct'],
  treadmill: ['durationMin', 'distanceKm', 'speedKph', 'inclinePct'],
  cycling: ['durationMin', 'distanceKm', 'speedKph'],
  'jumping-jacks': ['durationMin'],
  burpees: ['durationMin'],
}

const CARDIO_NAME_PATTERN = /(run|walk|jog|cycl|bike|treadmill|elliptical|rowing|stair|cardio|hiit|sprint|swim|burpee|jumping)/i

/** Weight is only tracked for strength/resistance exercises, never cardio. */
function isCardioExercise(exerciseId: string, name?: string): boolean {
  const ex = exerciseById(exerciseId)
  if (ex) return ex.muscleGroup === 'cardio'
  return name ? CARDIO_NAME_PATTERN.test(name) : false
}

function cardioFieldsFor(exerciseId: string, name?: string): CardioField[] {
  const byKey = CARDIO_FIELDS_BY_KEY[exerciseId]
  if (byKey) return byKey
  if (!isCardioExercise(exerciseId, name)) return []
  const label = exerciseById(exerciseId)?.name ?? name ?? ''
  if (/cycl|bike/i.test(label)) return ['durationMin', 'distanceKm', 'speedKph']
  if (/jump|burpee|hiit/i.test(label)) return ['durationMin']
  return ['durationMin', 'distanceKm', 'speedKph', 'inclinePct']
}

const SET_FIELD_STEP: Record<SetField, number> = {
  weight: 2.5,
  reps: 1,
  durationMin: 1,
  distanceKm: 0.5,
  speedKph: 0.5,
  inclinePct: 0.5,
}

function roundField(value: number): number {
  return Math.round(value * 100) / 100
}

function fmtFieldValue(value: number, decimals: number): string {
  if (!Number.isFinite(value)) return '0'
  return decimals > 0 ? String(roundField(value)) : String(Math.round(value))
}

function cardioSummary(fields: CardioField[], set: SetEntry): string {
  return fields
    .map((field) => {
      const meta = CARDIO_FIELD_META[field]
      return `${fmtFieldValue(set[field], meta.decimals)} ${meta.short}`
    })
    .join(' · ')
}

const EMPTY_CARDIO_VALUES = { durationMin: 0, distanceKm: 0, speedKph: 0, inclinePct: 0 }

type ExerciseInWorkout = {
  exerciseId: string
  name: string
  split: WorkoutSplit
  sets: SetEntry[]
  currentSetIndex: number
  isResting: boolean
  restTimeLeft: number
  completed: boolean
}

/* In-progress workout is stored separately from the main database so a reload
 * mid-session restores it, and finishing clears it. */
const WORKOUT_DRAFT_KEY = 'fittrack-workout-draft'

interface WorkoutDraft {
  exercises: ExerciseInWorkout[]
  startedAt: number | null
}

function isDraftExercise(value: unknown): value is ExerciseInWorkout {
  if (!value || typeof value !== 'object') return false
  const ex = value as Partial<ExerciseInWorkout>
  return (
    typeof ex.exerciseId === 'string' &&
    typeof ex.name === 'string' &&
    typeof ex.split === 'string' &&
    Array.isArray(ex.sets)
  )
}

function loadWorkoutDraft(): WorkoutDraft {
  try {
    const raw = localStorage.getItem(WORKOUT_DRAFT_KEY)
    if (!raw) return { exercises: [], startedAt: null }
    const parsed: unknown = JSON.parse(raw)
    const list = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === 'object' && Array.isArray((parsed as { exercises?: unknown }).exercises)
        ? (parsed as { exercises: unknown[] }).exercises
        : []
    const exercises = list.filter(isDraftExercise)
    const savedStart =
      !Array.isArray(parsed) && parsed && typeof parsed === 'object'
        ? (parsed as { startedAt?: unknown }).startedAt
        : null
    const startedAt =
      typeof savedStart === 'number' && Number.isFinite(savedStart)
        ? savedStart
        : exercises.length > 0
          ? Date.now()
          : null
    return { exercises, startedAt }
  } catch {
    return { exercises: [], startedAt: null }
  }
}

export default function Workout() {
  const {
    addWorkoutSession,
    workoutSessions,
    workoutRoutines,
    addWorkoutRoutine,
    deleteWorkoutRoutine,
    profile,
  } = useApp()
  const navigate = useNavigate()

  const [initialDraft] = useState<WorkoutDraft>(loadWorkoutDraft)
  const [workoutExercises, setWorkoutExercises] = useState<ExerciseInWorkout[]>(initialDraft.exercises)
  const [startedAt, setStartedAt] = useState<number | null>(initialDraft.startedAt)
  const [activeExerciseIndex, setActiveExerciseIndex] = useState<number | null>(
    initialDraft.exercises.length > 0 ? 0 : null,
  )
  const [isRestTimerActive, setIsRestTimerActive] = useState(false)
  const [restSecondsLeft, setRestSecondsLeft] = useState(90)
  const [showExerciseSelector, setShowExerciseSelector] = useState(false)
  const [showRoutineBuilder, setShowRoutineBuilder] = useState(false)
  const [selectedSplit, setSelectedSplit] = useState<WorkoutSplit>('push')
  const [inputDraft, setInputDraft] = useState<{ key: string; value: string } | null>(null)

  // Persist the in-progress workout so a reload doesn't lose it
  useEffect(() => {
    try {
      if (workoutExercises.length === 0) {
        localStorage.removeItem(WORKOUT_DRAFT_KEY)
      } else {
        localStorage.setItem(
          WORKOUT_DRAFT_KEY,
          JSON.stringify({ exercises: workoutExercises, startedAt }),
        )
      }
    } catch {
      // storage full/blocked — keep the session in memory
    }
  }, [workoutExercises, startedAt])

  // Reload the exercises from the most recent saved session as a template
  const repeatLastWorkout = () => {
    const last = workoutSessions[workoutSessions.length - 1]
    if (!last || !Array.isArray(last.exercises) || last.exercises.length === 0) return
    tapSoft()
    setStartedAt((prev) => prev ?? Date.now())
    setWorkoutExercises(
      last.exercises.map((ex) => ({
        exerciseId: ex.exerciseId,
        name: ex.exerciseName,
        split:
          ex.split ??
          workoutSplitForMuscleGroup(
            exerciseById(ex.exerciseId)?.muscleGroup ?? 'strength',
          ),
        sets: (ex.sets ?? []).map((s) => ({
          id: uid(),
          weight: s.weightKg ?? 0,
          reps: s.reps ?? 0,
          completed: false,
          restTimer: s.restSeconds ?? 90,
          durationMin: s.durationMin ?? 0,
          distanceKm: s.distanceKm ?? 0,
          speedKph: s.speedKph ?? 0,
          inclinePct: s.inclinePct ?? 0,
        })),
        currentSetIndex: 0,
        isResting: false,
        restTimeLeft: 90,
        completed: false,
      }))
    )
    setActiveExerciseIndex(0)
  }

  const saveRoutine = (routine: WorkoutRoutineDraft) => {
    addWorkoutRoutine(routine)
    setShowRoutineBuilder(false)
    window.scrollTo({ top: 0 })
  }

  // Load a saved routine into the active workout builder.
  const startRoutine = (routine: WorkoutRoutine) => {
    const exercises: ExerciseInWorkout[] = routine.exercises
      .map((routineExercise) => {
        const catalog = exerciseById(routineExercise.exerciseId)
        const name = routineExercise.exerciseName || catalog?.name || routineExercise.exerciseId
        const muscleGroup = routineExercise.muscleGroup || catalog?.muscleGroup || 'abs'
        const routineSets =
          routineExercise.sets.length > 0
            ? routineExercise.sets
            : [{ id: '', weightKg: 0, reps: 0, restSeconds: 90 }]
        return {
          exerciseId: routineExercise.exerciseId,
          name,
          split: routineExercise.split ?? workoutSplitForMuscleGroup(muscleGroup),
          sets: routineSets.map((set) => ({
            id: uid(),
            weight: set.weightKg,
            reps: set.reps,
            completed: false,
            restTimer: set.restSeconds,
            ...EMPTY_CARDIO_VALUES,
          })),
          currentSetIndex: 0,
          isResting: false,
          restTimeLeft: 90,
          completed: false,
        }
      })
      .filter((exercise) => Boolean(exercise.exerciseId))

    if (exercises.length === 0) return
    tapSoft()
    setStartedAt(Date.now())
    setWorkoutExercises(exercises)
    setActiveExerciseIndex(0)
    setInputDraft(null)
    setIsRestTimerActive(false)
    setRestSecondsLeft(90)
    window.scrollTo({ top: 0 })
  }

  const removeRoutine = (id: string) => {
    tapSoft()
    deleteWorkoutRoutine(id)
  }

  // Rest timer
  useEffect(() => {
    if (!isRestTimerActive || restSecondsLeft <= 0) return
    const id = setInterval(() => {
      setRestSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRestTimerActive(false)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [isRestTimerActive, restSecondsLeft])

  const activeExercise = activeExerciseIndex !== null ? workoutExercises[activeExerciseIndex] : null
  const activeRestSeconds = activeExercise
    ? Math.max(0, Math.round(activeExercise.sets[activeExercise.currentSetIndex]?.restTimer ?? 90))
    : 90

  const addExercise = () => {
    tapSoft()
    setShowExerciseSelector(true)
  }

  const removeExercise = (index: number) => {
    tapSoft()
    setWorkoutExercises((prev) => prev.filter((_, i) => i !== index))
    setActiveExerciseIndex((prev) => {
      if (prev === null || prev === index) return null
      return prev > index ? prev - 1 : prev
    })
  }

  const selectExercise = (exerciseId: string) => {
    tapSoft()
    const ex = exerciseById(exerciseId)
    if (!ex) return
    setStartedAt((prev) => prev ?? Date.now())
    setWorkoutExercises((prev) => [
      ...prev,
      {
        exerciseId,
        name: ex.name,
        split: workoutSplitForMuscleGroup(ex.muscleGroup),
        sets: [
          {
            id: uid(),
            weight: 0,
            reps: 0,
            completed: false,
            restTimer: 90,
            ...EMPTY_CARDIO_VALUES,
          },
        ],
        currentSetIndex: 0,
        isResting: false,
        restTimeLeft: 90,
        completed: false,
      },
    ])
    setActiveExerciseIndex(workoutExercises.length)
    setShowExerciseSelector(false)
  }

  const updateSetField = (exIndex: number, setId: string, field: SetField, value: number) => {
    const next = roundField(Math.max(0, Number.isFinite(value) ? value : 0))
    setWorkoutExercises((prev) =>
      prev.map((ex, idx) => {
        if (idx !== exIndex) return ex
        return {
          ...ex,
          sets: ex.sets.map((s) => (s.id === setId ? { ...s, [field]: next } : s)),
        }
      }),
    )
  }

  const increment = (exIndex: number, setId: string, field: SetField, current: number) => {
    tapSoft()
    updateSetField(exIndex, setId, field, current + SET_FIELD_STEP[field])
  }

  const decrement = (exIndex: number, setId: string, field: SetField, current: number) => {
    tapSoft()
    updateSetField(exIndex, setId, field, current - SET_FIELD_STEP[field])
  }

  const addSet = (exIndex?: number) => {
    const targetIndex = exIndex ?? activeExerciseIndex
    if (targetIndex === null) return
    const targetExercise = workoutExercises[targetIndex]
    if (!targetExercise) return
    tapSoft()
    const template =
      targetExercise.sets[targetExercise.currentSetIndex] ??
      targetExercise.sets[targetExercise.sets.length - 1]
    const newSet: SetEntry = {
      id: uid(),
      weight: template?.weight || 0,
      reps: template?.reps || 0,
      completed: false,
      restTimer: 90,
      durationMin: template?.durationMin || 0,
      distanceKm: template?.distanceKm || 0,
      speedKph: template?.speedKph || 0,
      inclinePct: template?.inclinePct || 0,
    }
    setWorkoutExercises((prev) =>
      prev.map((ex, idx) => {
        if (idx !== targetIndex) return ex
        return {
          ...ex,
          sets: [...ex.sets, newSet],
          currentSetIndex: ex.sets.length,
        }
      }),
    )
  }

  const completeSet = (exIndex: number, setId: string) => {
    tapSoft()
    const completedSet = workoutExercises[exIndex]?.sets.find((set) => set.id === setId)
    const restSeconds = Math.max(0, Math.round(completedSet?.restTimer ?? 90))
    setWorkoutExercises((prev) =>
      prev.map((ex, idx) => {
        if (idx !== exIndex) return ex
        const sets = ex.sets.map((s) => (s.id === setId ? { ...s, completed: true } : s))
        const nextSetIndex = sets.findIndex((s) => !s.completed)

        if (nextSetIndex === -1) {
          return {
            ...ex,
            sets,
            completed: true,
            currentSetIndex: ex.sets.length - 1,
          }
        }

        return {
          ...ex,
          sets,
          currentSetIndex: nextSetIndex,
          isResting: true,
          restTimeLeft: restSeconds,
        }
      }),
    )

    if (restSeconds > 0) {
      setIsRestTimerActive(true)
      setRestSecondsLeft(restSeconds)
    } else {
      setIsRestTimerActive(false)
      setRestSecondsLeft(0)
    }
  }

  const startRestTimer = () => {
    if (activeExerciseIndex === null) return
    const activeExerciseItem = workoutExercises[activeExerciseIndex]
    const currentSet = activeExerciseItem?.sets[activeExerciseItem.currentSetIndex]
    const restSeconds = Math.max(0, Math.round(currentSet?.restTimer ?? 90))
    if (restSeconds <= 0) return
    setIsRestTimerActive(true)
    setRestSecondsLeft(restSeconds)
  }

  const finishWorkout = () => {
    tapSoft()
    const completedCount = workoutExercises.reduce(
      (acc, ex) => acc + ex.sets.filter((s) => s.completed).length,
      0,
    )
    if (workoutExercises.length > 0 && completedCount > 0) {
      const splits = new Set(workoutExercises.map((exercise) => exercise.split))
      const split = splits.size === 1 ? [...splits][0] : undefined
      const durationMinutes = startedAt
        ? Math.max(1, Math.round((Date.now() - startedAt) / 60000))
        : 0
      const calories = estimateBurn(5, profile.weightKg, durationMinutes)
      const session: Omit<WorkoutSession, 'id' | 'createdAt'> = {
        name: split ? `${workoutSplitById(split).label} Workout` : 'Mixed Workout',
        date: todayISO(),
        split,
        exercises: workoutExercises.map((ex) => ({
          exerciseId: ex.exerciseId,
          exerciseName: ex.name,
          muscleGroup: EXERCISES.find((e) => e.id === ex.exerciseId)?.muscleGroup ?? 'strength',
          split: ex.split,
          sets: ex.sets.map((s, i) => ({
            id: s.id,
            workoutId: '',
            exerciseId: ex.exerciseId,
            exerciseName: ex.name,
            setNumber: i + 1,
            weightKg: s.weight,
            reps: s.reps,
            durationMin: s.durationMin,
            distanceKm: s.distanceKm,
            speedKph: s.speedKph,
            inclinePct: s.inclinePct,
            completed: s.completed,
          })),
          currentSetIndex: ex.currentSetIndex,
          completed: ex.completed,
        })),
        durationMinutes,
        calories,
        completed: true,
      }
      addWorkoutSession(session)
    }
    try {
      localStorage.removeItem(WORKOUT_DRAFT_KEY)
    } catch {
      // ignore storage errors
    }
    setWorkoutExercises([])
    setStartedAt(null)
    setActiveExerciseIndex(null)
    setInputDraft(null)
    navigate('/')
  }

  const totalSets = useMemo(() => {
    return workoutExercises.reduce((acc, ex) => acc + ex.sets.length, 0)
  }, [workoutExercises])

  const completedSets = useMemo(() => {
    return workoutExercises.reduce(
      (acc, ex) => acc + ex.sets.filter((s) => s.completed).length,
      0
    )
  }, [workoutExercises])

  const progress = totalSets > 0 ? (completedSets / totalSets) * 100 : 0
  const selectedSplitMeta = workoutSplitById(selectedSplit)
  const splitExercises = exercisesBySplit(selectedSplit)

  if (showRoutineBuilder) {
    return (
      <RoutineBuilder
        onCancel={() => setShowRoutineBuilder(false)}
        onSave={saveRoutine}
      />
    )
  }

  if (showExerciseSelector) {
    return createPortal(
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="exercise-picker-title"
          tabIndex={-1}
          className="max-h-[calc(100dvh-2rem)] w-full max-w-2xl overflow-y-auto rounded-3xl border border-border bg-surface p-5 shadow-2xl shadow-black/50 sm:p-6"
        >
          <div className="mb-5">
            <h2 id="exercise-picker-title" className="text-xl font-bold text-text">Add Exercise</h2>
          </div>

          <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {WORKOUT_SPLITS.map((split) => {
              const isSelected = selectedSplit === split.id
              return (
                <button
                  key={split.id}
                  type="button"
                  onClick={() => {
                    void tapSoft()
                    setSelectedSplit(split.id)
                  }}
                  aria-pressed={isSelected}
                  className={`press flex min-h-20 flex-col items-start justify-center rounded-2xl border px-3 py-3 text-left transition-colors ${
                    isSelected
                      ? 'border-accent bg-accent-dim text-accent'
                      : 'border-border bg-tile text-text hover:border-accent/40'
                  }`}
                >
                  <span className="text-sm font-bold">{split.label}</span>
                  <span className={`mt-1 text-[11px] leading-tight ${isSelected ? 'text-accent/80' : 'text-muted'}`}>
                    {split.description}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="font-semibold text-text">{selectedSplitMeta.label}</h3>
            <span className="shrink-0 text-xs text-muted">{splitExercises.length} exercises</span>
          </div>

          <div className="max-h-[min(55vh,28rem)] space-y-2 overflow-y-auto pr-1">
            {splitExercises.map((ex) => {
              const muscleGroup = MUSCLE_GROUPS.find((group) => group.id === ex.muscleGroup)
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => selectExercise(ex.id)}
                  className="press flex w-full items-center gap-2.5 rounded-xl border border-border bg-tile px-3 py-2.5 text-left transition-colors hover:border-accent/50 hover:bg-accent/10 sm:gap-3 sm:px-4 sm:py-3"
                >
                  <ExerciseThumb
                    muscleGroup={ex.muscleGroup}
                    exerciseId={ex.id}
                    name={ex.name}
                    className="h-9 w-9 rounded-lg sm:h-10 sm:w-10 sm:rounded-xl"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-text">{ex.name}</span>
                    <span className="mt-0.5 block truncate text-xs text-muted">{ex.equipment}</span>
                  </span>
                  <span className="shrink-0 rounded-full bg-surface px-2.5 py-1 text-[11px] font-semibold text-muted">
                    {muscleGroup?.label ?? ex.muscleGroup}
                  </span>
                </button>
              )
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowExerciseSelector(false)}
            className="press mt-5 w-full rounded-xl border border-border bg-tile py-3 font-medium text-text transition-colors hover:bg-tile/80"
          >
            Cancel
          </button>
        </div>
      </div>,
      document.body,
    )
  }

  return (
    <div className="min-h-dvh bg-bg">
      <nav className="glass-strong sticky top-0 z-40 border-b border-border px-4 py-3 sm:px-6 sm:py-4">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-2 sm:flex-nowrap sm:gap-3">
          <button
            onClick={() => navigate('/')}
            className="press inline-flex h-11 shrink-0 items-center gap-1.5 rounded-lg px-1.5 text-sm font-medium text-accent transition-colors hover:bg-accent/10 sm:gap-2 sm:px-3"
          >
            <ChevronLeft size={18} className="shrink-0" />
            <span className="whitespace-nowrap">Workouts</span>
          </button>
          <div className="flex min-w-0 items-center justify-end gap-2 sm:ml-auto sm:gap-3">
            <button
              type="button"
              onClick={finishWorkout}
              className="press inline-flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-xl border border-border bg-tile px-2 text-sm font-medium text-text transition-colors hover:bg-accent/10 sm:px-4"
            >
              Finish
            </button>
            <button
              type="button"
              onClick={addExercise}
              className="press inline-flex h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-accent px-2 text-sm font-medium text-accent-ink shadow-lg shadow-black/40 transition-colors hover:bg-accent/90 sm:gap-2 sm:px-4"
            >
              <Plus size={18} className="shrink-0" /> Add Exercise
            </button>
          </div>
        </div>
      </nav>

      <div className="mx-auto w-full max-w-2xl space-y-4 px-4 py-4 sm:space-y-5 sm:px-6 sm:py-6">
        {/* Progress header */}
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4 sm:p-6">
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-text">{workoutExercises.length} Exercises</h1>
            <p className="text-sm text-muted">{completedSets}/{totalSets} sets completed</p>
          </div>
          <div className="relative h-24 w-24 shrink-0 sm:h-28 sm:w-28">
            <svg viewBox="0 0 100 100" className="block h-full w-full -rotate-90" aria-hidden="true">
              <circle
                cx="50"
                cy="50"
                r="42"
                stroke="var(--color-border)"
                strokeWidth="8"
                fill="none"
              />
              <circle
                cx="50"
                cy="50"
                r="42"
                stroke="var(--color-accent)"
                strokeWidth="8"
                fill="none"
                strokeDasharray={2 * Math.PI * 42}
                strokeDashoffset={2 * Math.PI * 42 * (1 - Math.max(0, Math.min(1, progress / 100)))}
                strokeLinecap="round"
                opacity={progress > 0 ? 1 : 0}
                style={{ transition: 'stroke-dashoffset 0.5s cubic-bezier(0.16, 1, 0.3, 1)' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-none">
              <span className="text-xl font-bold leading-none text-text sm:text-2xl">{Math.round(progress)}%</span>
              <span className="mt-1 text-[10px] leading-none text-muted sm:text-xs">Complete</span>
            </div>
          </div>
        </div>

        {/* Saved routines */}
        <section aria-labelledby="my-routines-title">
          <div className="flex items-center justify-between gap-3">
            <h2 id="my-routines-title" className="text-lg font-bold text-text">
              My Routines
            </h2>
            <button
              type="button"
              onClick={() => {
                tapSoft()
                setShowRoutineBuilder(true)
              }}
              className="press inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-border bg-tile px-3 text-xs font-semibold text-text transition-colors hover:border-accent/40 hover:bg-accent/10 sm:px-4 sm:text-sm"
            >
              <Plus size={16} className="shrink-0" /> New Routine
            </button>
          </div>

          {workoutRoutines.length > 0 && (
            <div className="mt-3 space-y-2">
              {workoutRoutines.map((routine) => {
                const totalRoutineSets = routine.exercises.reduce(
                  (total, exercise) => total + exercise.sets.length,
                  0,
                )
                return (
                  <div
                    key={routine.id}
                    className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-dim text-accent">
                        <Dumbbell size={18} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-text">{routine.name}</p>
                        <p className="mt-0.5 truncate text-xs text-muted">
                          {routine.exercises.length} exercise
                          {routine.exercises.length === 1 ? '' : 's'} · {totalRoutineSets} set
                          {totalRoutineSets === 1 ? '' : 's'}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startRoutine(routine)}
                        className="press inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-accent px-3.5 text-xs font-bold text-accent-ink shadow-sm shadow-black/40 transition-colors hover:bg-accent/90 sm:flex-none"
                      >
                        <Play size={14} fill="currentColor" className="shrink-0" />
                        Start Routine
                      </button>
                      <button
                        type="button"
                        onClick={() => removeRoutine(routine.id)}
                        aria-label={`Delete ${routine.name}`}
                        title="Delete routine"
                        className="press flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border text-muted transition-colors hover:bg-danger/10 hover:text-danger"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        {/* Rest timer overlay */}
        {isRestTimerActive && restSecondsLeft > 0 && createPortal(
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center">
            <div className="bg-surface rounded-3xl p-8 text-center max-w-md w-full border border-border">
              <TimerIcon size={48} className="mx-auto mb-4 text-accent" />
              <h2 className="text-2xl font-bold text-text">Rest Time</h2>
              <div className="text-6xl font-bold text-accent mt-2">
                {fmtDuration(restSecondsLeft)}
              </div>
              <button
                onClick={() => {
                  setIsRestTimerActive(false)
                  setRestSecondsLeft(0)
                }}
                className="mt-6 px-6 py-2.5 rounded-xl bg-accent text-accent-ink font-medium press hover:bg-accent/90 transition-colors"
              >
                Skip Rest
              </button>
            </div>
          </div>,
          document.body,
        )}

        {/* Exercises list */}
        <div className="space-y-4">
          {workoutExercises.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-2 py-12 text-center sm:py-16">
              <Dumbbell size={56} className="mb-4 shrink-0 text-muted" />
              <h3 className="font-bold text-text">No exercises yet</h3>
              <button
                onClick={addExercise}
                className="press mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-medium text-accent-ink transition-colors hover:bg-accent/90 shadow-lg shadow-black/40"
              >
                <Plus size={18} className="shrink-0" /> Add Exercise
              </button>
              {workoutSessions.length > 0 && (
                <button
                  onClick={repeatLastWorkout}
                  className="press mt-2 inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-tile px-5 text-sm font-medium text-text transition-colors hover:bg-accent/10"
                >
                  Repeat last workout
                </button>
              )}
            </div>
          ) : (
            workoutExercises.map((ex, exIndex) => {
              const isActive = exIndex === activeExerciseIndex
              const incompleteSets = ex.sets.filter((s) => !s.completed)
              const nextSet = incompleteSets[0]
              const allCompleted = ex.sets.length > 0 && ex.sets.every((s) => s.completed)
              const cardioFields = cardioFieldsFor(ex.exerciseId, ex.name)
              const isCardio = cardioFields.length > 0
              const setFields: Array<{ field: SetField; label: string; decimals: number }> = isCardio
                ? cardioFields.map((field) => ({
                    field,
                    label: CARDIO_FIELD_META[field].label,
                    decimals: CARDIO_FIELD_META[field].decimals,
                  }))
                : [
                    { field: 'weight', label: 'Weight (kg)', decimals: 1 },
                    { field: 'reps', label: 'Reps', decimals: 0 },
                  ]

              return (
                <div
                  key={`${ex.exerciseId}-${exIndex}`}
                  className={`min-w-0 rounded-2xl border border-border bg-surface p-4 transition-all duration-200 sm:p-5 ${
                    isActive ? 'ring-2 ring-accent/50 bg-tile shadow-lg shadow-black/20' : ''
                  }`}
                >
                  <div className="mb-3 flex items-center justify-between gap-2 sm:gap-3">
                    <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
                      <span className="relative shrink-0">
                        <ExerciseThumb
                          muscleGroup={exerciseById(ex.exerciseId)?.muscleGroup}
                          exerciseId={ex.exerciseId}
                          name={ex.name}
                          className="h-10 w-10 rounded-xl"
                        />
                        <span className="absolute -left-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-accent-ink ring-2 ring-surface">
                          {exIndex + 1}
                        </span>
                      </span>
                      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
                        <h3 className="min-w-0 break-words font-semibold leading-tight text-text">{ex.name}</h3>
                        <span className="shrink-0 rounded-full bg-accent-dim px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent">
                          {workoutSplitById(ex.split).label}
                        </span>
                      </div>
                    </div>
                    {allCompleted ? (
                      <CheckCircle2 size={20} className="shrink-0 text-accent" />
                    ) : (
                      <button
                        type="button"
                        onClick={() => removeExercise(exIndex)}
                        className="press flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-danger/10 hover:text-danger"
                        title="Remove exercise"
                        aria-label={`Remove ${ex.name}`}
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
                  </div>

                  <div className="space-y-3">
                    {ex.sets.map((set, setIndex) => {
                      const isCurrentSet = isActive && setIndex === ex.currentSetIndex
                      return (
                        <div
                          key={set.id}
                          className={`min-w-0 rounded-xl border px-3 py-3 transition-colors sm:px-4 ${
                            set.completed
                              ? 'border-accent bg-accent/10'
                              : isCurrentSet
                                ? 'border-accent/50 bg-accent/5'
                                : 'border-border bg-transparent hover:bg-tile'
                          }`}
                        >
                          <div className="flex min-w-0 items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-1.5">
                              <span className={`whitespace-nowrap text-sm font-medium ${set.completed ? 'text-accent' : 'text-text'}`}>
                                Set {setIndex + 1}
                              </span>
                              {set.completed && <CheckCircle2 size={16} className="shrink-0 text-accent" />}
                            </div>
                            <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
                              <span className={`text-right text-xs leading-snug tabular-nums text-muted ${isCardio ? 'break-words [overflow-wrap:anywhere]' : 'whitespace-nowrap'}`}>
                                {isCardio ? cardioSummary(cardioFields, set) : `${set.weight}kg × ${set.reps} reps`}
                              </span>
                              {!set.completed && (
                                <button
                                  type="button"
                                  onClick={() => completeSet(exIndex, set.id)}
                                  className="press inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-accent px-3 text-xs font-bold text-accent-ink shadow-sm shadow-black/40 transition-colors hover:bg-accent/90"
                                >
                                  Done
                                </button>
                              )}
                            </div>
                          </div>

                          {!set.completed && (
                            <div className="mt-2.5 grid min-w-0 grid-cols-2 gap-2">
                              {setFields.map(({ field, label, decimals }) => {
                                const draftKey = `${set.id}-${field}`
                                const draftValue = inputDraft?.key === draftKey ? inputDraft.value : null
                                return (
                                  <div key={field} className="min-w-0">
                                    <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted">
                                      {label}
                                    </p>
                                    <div className="grid grid-cols-[2.5rem_minmax(0,1fr)_2.5rem] items-center gap-0.5">
                                      <button
                                        type="button"
                                        onClick={() => decrement(exIndex, set.id, field, set[field])}
                                        aria-label={`Decrease ${label} for set ${setIndex + 1}`}
                                        className="press flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-tile text-text transition-colors hover:bg-accent/10"
                                      >
                                        <Minus size={14} />
                                      </button>
                                      <input
                                        type="text"
                                        inputMode={decimals > 0 ? 'decimal' : 'numeric'}
                                        autoComplete="off"
                                        value={draftValue ?? fmtFieldValue(set[field], decimals)}
                                        onChange={(e) => {
                                          const raw = sanitizeNumericInput(e.target.value, decimals)
                                          setInputDraft({ key: draftKey, value: raw })
                                          if (raw.trim() === '') return
                                          const parsed = Number(raw)
                                          if (Number.isFinite(parsed)) {
                                            updateSetField(exIndex, set.id, field, parsed)
                                          }
                                        }}
                                        onBlur={() =>
                                          setInputDraft((cur) => (cur?.key === draftKey ? null : cur))
                                        }
                                        aria-label={`${label} for set ${setIndex + 1}`}
                                        className="h-10 w-full min-w-0 rounded-lg border border-border bg-tile px-1 text-center font-mono text-sm font-semibold tabular-nums text-text outline-none focus:border-accent/60"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => increment(exIndex, set.id, field, set[field])}
                                        aria-label={`Increase ${label} for set ${setIndex + 1}`}
                                        className="press flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-tile text-text transition-colors hover:bg-accent/10"
                                      >
                                        <Plus size={14} />
                                      </button>
                                    </div>
                                  </div>
                                )
                              })}
                            </div>
                          )}
                        </div>
                      )
                    })}
                    {!allCompleted && nextSet && (
                      <button
                        type="button"
                        onClick={() => addSet(exIndex)}
                        className="press inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-transparent px-4 py-2.5 text-sm font-medium text-accent transition-colors hover:bg-accent/10"
                      >
                        <Plus size={16} className="shrink-0" /> Add Set
                      </button>
                    )}
                  </div>

                  {isActive && !allCompleted && !nextSet && (
                    <div className="mt-3 flex items-center justify-between rounded-xl bg-accent/10 px-4 py-3 text-sm">
                      <span className="text-muted">Exercise complete!</span>
                      <button
                        onClick={() =>
                          setActiveExerciseIndex((prev) => {
                            if (prev === exIndex) return null
                            const next = (prev ?? exIndex) + 1
                            return next < workoutExercises.length ? next : null
                          })
                        }
                        className="text-accent font-medium press hover:underline"
                      >
                        Next Exercise →
                      </button>
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>

        {activeExercise !== null && activeExercise.completed === false && (
          <div className="min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-6">
            <h3 className="mb-4 font-bold text-text">Quick Actions</h3>
            <div className="grid min-w-0 grid-cols-1 gap-2 min-[420px]:grid-cols-2 sm:gap-3">
              <button
                type="button"
                onClick={startRestTimer}
                className="press inline-flex h-12 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-border bg-tile px-3 text-sm font-medium text-text transition-colors hover:bg-accent/10 sm:gap-2"
              >
                <TimerIcon size={16} className="shrink-0" />
                Rest Timer ({activeRestSeconds}s)
              </button>
              <button
                type="button"
                onClick={() => addSet()}
                className="press inline-flex h-12 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-accent px-3 text-sm font-medium text-accent-ink shadow-lg shadow-black/40 transition-colors hover:bg-accent/90 sm:gap-2"
              >
                <Plus size={16} className="shrink-0" />
                Add Set
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
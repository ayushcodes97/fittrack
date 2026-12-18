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
} from 'lucide-react'
import { useApp } from '../store/AppContext'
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
import type { WorkoutSession, WorkoutSplit } from '../types'

type SetEntry = {
  id: string
  weight: number
  reps: number
  completed: boolean
  restTimer: number
}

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

export default function Workout() {
  const { addWorkoutSession, updateWorkoutSet, completeWorkoutSet, workoutSessions } = useApp()
  const navigate = useNavigate()

  const [workoutExercises, setWorkoutExercises] = useState<ExerciseInWorkout[]>([])
  const [activeExerciseIndex, setActiveExerciseIndex] = useState<number | null>(null)
  const [isRestTimerActive, setIsRestTimerActive] = useState(false)
  const [restSecondsLeft, setRestSecondsLeft] = useState(90)
  const [showExerciseSelector, setShowExerciseSelector] = useState(false)
  const [selectedSplit, setSelectedSplit] = useState<WorkoutSplit>('push')

  // Reload the exercises from the most recent saved session as a template
  const repeatLastWorkout = () => {
    const last = workoutSessions[workoutSessions.length - 1]
    if (!last || !Array.isArray(last.exercises) || last.exercises.length === 0) return
    tapSoft()
    setWorkoutExercises(
      last.exercises.map((ex) => ({
        exerciseId: ex.exerciseId,
        name: ex.exerciseName,
        split:
          ex.split ??
          workoutSplitForMuscleGroup(
            exerciseById(ex.exerciseId)?.muscleGroup ?? 'strength',
          ),
        sets: (ex.sets ?? []).map((s, i) => ({
          id: `${ex.exerciseId}-${i}-${Date.now()}`,
          weight: s.weightKg ?? 0,
          reps: s.reps ?? 0,
          completed: false,
          restTimer: s.restSeconds ?? 90,
        })),
        currentSetIndex: 0,
        isResting: false,
        restTimeLeft: 90,
        completed: false,
      }))
    )
    setActiveExerciseIndex(0)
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
  const currentSet = activeExercise?.sets[activeExercise?.currentSetIndex ?? 0]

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
    setWorkoutExercises((prev) => [
      ...prev,
      {
        exerciseId,
        name: ex.name,
        split: workoutSplitForMuscleGroup(ex.muscleGroup),
        sets: [
          {
            id: '1',
            weight: 0,
            reps: 0,
            completed: false,
            restTimer: 90,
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

  const updateSet = (field: 'weight' | 'reps', value: number) => {
    if (!activeExercise || !currentSet) return
    tapSoft()
    updateWorkoutSet(currentSet.id, { [field]: value })
    setWorkoutExercises((prev) =>
      prev.map((ex, idx) => {
        if (idx !== activeExerciseIndex) return ex
        return {
          ...ex,
          sets: ex.sets.map((s) =>
            s.id === currentSet.id ? { ...s, [field]: value } : s
          ),
        }
      })
    )
  }

  const increment = (field: 'weight' | 'reps') => {
    if (!currentSet) return
    const currentValue = field === 'weight' ? currentSet.weight : currentSet.reps
    updateSet(field, currentValue + (field === 'weight' ? 2.5 : 1))
  }

  const decrement = (field: 'weight' | 'reps') => {
    if (!currentSet) return
    const currentValue = field === 'weight' ? currentSet.weight : currentSet.reps
    const newValue = Math.max(0, currentValue - (field === 'weight' ? 2.5 : 1))
    updateSet(field, newValue)
  }

  const addSet = () => {
    if (!activeExercise) return
    tapSoft()
    const newSet: SetEntry = {
      id: Date.now().toString(),
      weight: currentSet?.weight || 0,
      reps: currentSet?.reps || 0,
      completed: false,
      restTimer: 90,
    }
    setWorkoutExercises((prev) =>
      prev.map((ex, idx) => {
        if (idx !== activeExerciseIndex) return ex
        return {
          ...ex,
          sets: [...ex.sets, newSet],
          currentSetIndex: ex.sets.length,
        }
      })
    )
  }

  const completeSet = () => {
    if (!activeExercise || !currentSet) return
    tapSoft()
    
    // Mark current set as completed
    setWorkoutExercises((prev) =>
      prev.map((ex, idx) => {
        if (idx !== activeExerciseIndex) return ex
        const sets = ex.sets.map((s) =>
          s.id === currentSet.id ? { ...s, completed: true } : s
        )
        const nextSetIndex = sets.findIndex((s) => !s.completed)
        
        if (nextSetIndex === -1) {
          // All sets completed
          return {
            ...ex,
            sets,
            completed: true,
            currentSetIndex: ex.sets.length - 1,
          }
        }
        
        // Start rest timer for next set
        return {
          ...ex,
          sets,
          currentSetIndex: nextSetIndex,
          isResting: true,
          restTimeLeft: 90,
        }
      })
    )
    
    setIsRestTimerActive(true)
    setRestSecondsLeft(90)
  }

  const startRestTimer = () => {
    setIsRestTimerActive(true)
    setRestSecondsLeft(90)
  }

  const finishWorkout = () => {
    tapSoft()
    if (workoutExercises.length > 0) {
      const splits = new Set(workoutExercises.map((exercise) => exercise.split))
      const split = splits.size === 1 ? [...splits][0] : undefined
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
            completed: s.completed,
          })),
          currentSetIndex: ex.currentSetIndex,
          completed: ex.completed,
        })),
        durationMinutes: 0,
        completed: true,
      }
      addWorkoutSession(session)
    }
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
            <p className="mt-1 text-sm text-muted">Choose a training split, then select your exercise.</p>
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
                  className="press flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-tile px-4 py-3 text-left transition-colors hover:border-accent/50 hover:bg-accent/10"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-text">{ex.name}</span>
                    <span className="mt-0.5 block text-xs text-muted">{ex.equipment}</span>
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
      <nav className="glass-strong sticky top-0 z-40 border-b border-border px-6 py-4">
        <div className="flex items-center justify-between">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 text-accent font-medium press hover:bg-accent/10 rounded-lg px-3 py-1.5 transition-colors"
          >
            <ChevronLeft size={18} /> Workouts
          </button>
          <div className="flex items-center gap-3">
            <button
              onClick={finishWorkout}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-tile text-sm font-medium text-text press hover:bg-accent/10 transition-colors"
            >
              Finish
            </button>
            <button
              onClick={addExercise}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-white text-sm font-medium press hover:bg-accent/90 transition-colors shadow-lg shadow-black/40"
            >
              <Plus size={18} /> Add Exercise
            </button>
          </div>
        </div>
      </nav>

      <div className="mx-auto w-full max-w-2xl px-6 py-6 space-y-6">
        {/* Progress header */}
        <div className="flex items-center justify-between rounded-2xl border border-border bg-surface p-6">
          <div>
            <h1 className="text-xl font-bold text-text">{workoutExercises.length} Exercises</h1>
            <p className="text-sm text-muted">{completedSets}/{totalSets} sets completed</p>
          </div>
          <div className="w-24 h-24 relative">
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="50%"
                cy="50%"
                r="42"
                stroke="var(--color-border)"
                strokeWidth="8"
                fill="none"
              />
              <circle
                cx="50%"
                cy="50%"
                r="42"
                stroke="var(--color-accent)"
                strokeWidth="8"
                fill="none"
                strokeDasharray={`${(progress / 100) * 264}, 264`}
                strokeLinecap="round"
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold text-text">{Math.round(progress)}%</span>
              <span className="text-xs text-muted">Complete</span>
            </div>
          </div>
        </div>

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
                className="mt-6 px-6 py-2.5 rounded-xl bg-accent text-white font-medium press hover:bg-accent/90 transition-colors"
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
            <div className="text-center py-20">
              <Dumbbell size={64} className="mx-auto mb-4 text-muted" />
              <h3 className="font-bold text-text">No exercises yet</h3>
              <p className="text-muted">Tap "Add Exercise" to start your workout</p>
              <button
                onClick={addExercise}
                className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-accent text-white font-medium press hover:bg-accent/90 transition-colors shadow-lg shadow-black/40"
              >
                <Plus size={18} /> Add Exercise
              </button>
              {workoutSessions.length > 0 && (
                <button
                  onClick={repeatLastWorkout}
                  className="mt-3 flex mx-auto items-center gap-2 px-5 py-2.5 rounded-xl border border-border bg-tile text-sm font-medium text-text press hover:bg-accent/10 transition-colors"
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

              return (
                <div
                  key={`${ex.exerciseId}-${exIndex}`}
                  className={`rounded-2xl border border-border bg-surface p-5 transition-all duration-200 ${
                    isActive ? 'ring-2 ring-accent/50 bg-tile shadow-lg shadow-black/20' : ''
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-dim text-accent font-bold text-xs">
                        {exIndex + 1}
                      </span>
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <h3 className="truncate font-semibold text-text">{ex.name}</h3>
                        <span className="rounded-full bg-accent-dim px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent">
                          {workoutSplitById(ex.split).label}
                        </span>
                      </div>
                    </div>
                    {allCompleted ? (
                      <CheckCircle2 size={20} className="text-accent" />
                    ) : (
                      <button
                        onClick={() => removeExercise(exIndex)}
                        className="text-muted hover:text-danger transition-colors"
                        title="Remove exercise"
                      >
                        <Trash2 size={20} />
                      </button>
                    )}
                  </div>

                  <div className="space-y-3">
                    {ex.sets.map((set, setIndex) => {
                      const isCurrentSet = isActive && setIndex === ex.currentSetIndex
                      return (
                        <div
                          key={set.id}
                          className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 border transition-colors ${
                            set.completed
                              ? 'border-accent bg-accent/10'
                              : isCurrentSet
                                ? 'border-accent/50 bg-accent/5'
                                : 'border-border bg-transparent hover:bg-tile'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span className={`text-sm font-medium ${set.completed ? 'text-accent' : 'text-text'}`}>
                              Set {setIndex + 1}
                            </span>
                            <span className="text-xs text-muted ml-auto">
                              {set.weight}kg × {set.reps} reps
                            </span>
                            {set.completed && (
                              <CheckCircle2 size={16} className="text-accent" />
                            )}
                          </div>
                          {!set.completed && (
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => decrement('weight')}
                                className="w-8 h-8 rounded-lg border border-border bg-tile text-sm font-bold text-text press hover:bg-accent/10 transition-colors"
                              >
                                <Minus size={14} />
                              </button>
                              <span className="w-12 text-center font-mono text-sm text-text">
                                {set.weight}
                              </span>
                              <button
                                onClick={() => increment('weight')}
                                className="w-8 h-8 rounded-lg border border-border bg-tile text-sm font-bold text-text press hover:bg-accent/10 transition-colors"
                              >
                                <Plus size={14} />
                              </button>
                              <span className="w-16 text-xs text-muted text-center">kg</span>
                              <button
                                onClick={() => decrement('reps')}
                                className="w-8 h-8 rounded-lg border border-border bg-tile text-sm font-bold text-text press hover:bg-accent/10 transition-colors"
                              >
                                <Minus size={14} />
                              </button>
                              <span className="w-12 text-center font-mono text-sm text-text">
                                {set.reps}
                              </span>
                              <button
                                onClick={() => increment('reps')}
                                className="w-8 h-8 rounded-lg border border-border bg-tile text-sm font-bold text-text press hover:bg-accent/10 transition-colors"
                              >
                                <Plus size={14} />
                              </button>
                              <span className="w-16 text-xs text-muted text-center">reps</span>
                              <button
                                onClick={() => {
                                  completeSet()
                                  if (set.id) completeWorkoutSet(set.id)
                                }}
                                className="px-3 py-1.5 rounded-lg bg-accent text-white text-xs font-bold press hover:bg-accent/90 transition-colors shadow-sm shadow-black/40"
                              >
                                Done
                              </button>
                            </div>
                          )}
                        </div>
                      )
                    })}
                    {!allCompleted && nextSet && (
                      <button
                        onClick={addSet}
                        className="w-full py-2.5 rounded-xl border border-dashed border-border bg-transparent text-accent text-sm font-medium press hover:bg-accent/10 transition-colors"
                      >
                        <Plus size={14} className="mr-2" /> Add Set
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
          <div className="rounded-2xl border border-border bg-surface p-6">
            <h3 className="font-bold text-text mb-4">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={startRestTimer}
                className="flex items-center justify-center gap-2 py-3 rounded-xl border border-border bg-tile text-text font-medium press hover:bg-accent/10 transition-colors"
              >
                <TimerIcon size={16} className="mr-1" />
                Rest Timer (90s)
              </button>
              <button
                onClick={addSet}
                className="flex items-center justify-center gap-2 py-3 rounded-xl bg-accent text-white font-medium press hover:bg-accent/90 transition-colors shadow-lg shadow-black/40"
              >
                <Plus size={16} className="mr-1" />
                Add Set
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronLeft,
  Dumbbell,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import {
  EXERCISES,
  MUSCLE_GROUPS,
  WORKOUT_SPLITS,
  exerciseById,
  exercisesBySplit,
  workoutSplitById,
  workoutSplitForMuscleGroup,
} from '../data/exercises'
import { uid } from '../store/AppContext'
import { tapSoft } from '../utils/haptics'
import { clampNumber, sanitizeNumericInput } from '../utils/numericInput'
import type {
  Exercise,
  WorkoutRoutine,
  WorkoutRoutineExercise,
  WorkoutRoutineSet,
  WorkoutSplit,
} from '../types'

export type WorkoutRoutineDraft = Omit<WorkoutRoutine, 'id' | 'createdAt' | 'updatedAt'>

const SET_INPUT_CLASS =
  'h-10 w-full min-w-0 rounded-lg border border-border bg-tile px-1.5 text-center font-mono text-sm font-semibold tabular-nums text-text outline-none transition-colors focus:border-accent/60'

function defaultSets(): WorkoutRoutineSet[] {
  return Array.from({ length: 3 }, () => ({
    id: uid(),
    weightKg: 0,
    reps: 10,
    restSeconds: 90,
  }))
}

function RoutineSetInput({
  value,
  min,
  max,
  decimals = 0,
  ariaLabel,
  onValueChange,
}: {
  value: number
  min: number
  max: number
  decimals?: number
  ariaLabel: string
  onValueChange: (value: number) => void
}) {
  const [draft, setDraft] = useState<string | null>(null)

  const handleChange = (raw: string) => {
    const cleaned = sanitizeNumericInput(raw, decimals)
    setDraft(cleaned)
    if (cleaned === '') {
      onValueChange(min)
      return
    }
    const parsed = Number(cleaned)
    if (Number.isFinite(parsed)) onValueChange(clampNumber(parsed, min, max, decimals))
  }

  const commitDraft = () => {
    if (draft === null) return
    const parsed = draft === '' ? min : Number(draft)
    setDraft(null)
    onValueChange(clampNumber(parsed, min, max, decimals))
  }

  return (
    <input
      type="text"
      inputMode={decimals > 0 ? 'decimal' : 'numeric'}
      autoComplete="off"
      value={draft ?? String(value)}
      onFocus={(event) => event.currentTarget.select()}
      onChange={(event) => handleChange(event.target.value)}
      onBlur={commitDraft}
      aria-label={ariaLabel}
      className={SET_INPUT_CLASS}
    />
  )
}

export default function RoutineBuilder({
  onCancel,
  onSave,
}: {
  onCancel: () => void
  onSave: (routine: WorkoutRoutineDraft) => void
}) {
  const [title, setTitle] = useState('')
  const [exercises, setExercises] = useState<WorkoutRoutineExercise[]>([])
  const [pickerOpen, setPickerOpen] = useState(false)

  const existingExerciseIds = useMemo(
    () => new Set(exercises.map((exercise) => exercise.exerciseId)),
    [exercises],
  )

  const canSave =
    title.trim().length > 0 &&
    exercises.length > 0 &&
    exercises.every((exercise) => exercise.sets.length > 0)

  const handleSave = () => {
    if (!canSave) return
    tapSoft()
    onSave({ name: title.trim(), exercises })
  }

  const addExercises = (exerciseIds: string[]) => {
    const additions = exerciseIds
      .map((exerciseId) => exerciseById(exerciseId))
      .filter((exercise): exercise is Exercise => Boolean(exercise))
      .map<WorkoutRoutineExercise>((exercise) => ({
        id: uid(),
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        muscleGroup: exercise.muscleGroup,
        split: workoutSplitForMuscleGroup(exercise.muscleGroup),
        sets: defaultSets(),
      }))
    if (additions.length > 0) {
      tapSoft()
      setExercises((prev) => [...prev, ...additions])
    }
    setPickerOpen(false)
  }

  const updateSet = (
    exerciseId: string,
    setId: string,
    patch: Partial<Pick<WorkoutRoutineSet, 'weightKg' | 'reps' | 'restSeconds'>>,
  ) => {
    setExercises((prev) =>
      prev.map((exercise) =>
        exercise.id === exerciseId
          ? {
              ...exercise,
              sets: exercise.sets.map((set) => (set.id === setId ? { ...set, ...patch } : set)),
            }
          : exercise,
      ),
    )
  }

  const addSet = (exerciseId: string) => {
    tapSoft()
    setExercises((prev) =>
      prev.map((exercise) => {
        if (exercise.id !== exerciseId) return exercise
        const last = exercise.sets[exercise.sets.length - 1]
        return {
          ...exercise,
          sets: [
            ...exercise.sets,
            {
              id: uid(),
              weightKg: last?.weightKg ?? 0,
              reps: last?.reps ?? 10,
              restSeconds: last?.restSeconds ?? 90,
            },
          ],
        }
      }),
    )
  }

  const removeSet = (exerciseId: string, setId: string) => {
    tapSoft()
    setExercises((prev) =>
      prev.map((exercise) =>
        exercise.id === exerciseId && exercise.sets.length > 1
          ? { ...exercise, sets: exercise.sets.filter((set) => set.id !== setId) }
          : exercise,
      ),
    )
  }

  const moveExercise = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= exercises.length) return
    tapSoft()
    setExercises((prev) => {
      const next = [...prev]
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  const removeExercise = (exerciseId: string) => {
    tapSoft()
    setExercises((prev) => prev.filter((exercise) => exercise.id !== exerciseId))
  }

  return (
    <div className="min-h-dvh bg-bg">
      <nav className="glass-strong sticky top-0 z-40 border-b border-border px-4 py-3 sm:px-6 sm:py-4">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="press inline-flex h-11 shrink-0 items-center gap-1.5 rounded-lg px-1.5 text-sm font-medium text-accent transition-colors hover:bg-accent/10 sm:gap-2 sm:px-3"
          >
            <ChevronLeft size={18} className="shrink-0" />
            <span className="whitespace-nowrap">Back</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!canSave}
            className="press inline-flex h-11 shrink-0 items-center justify-center rounded-xl bg-accent px-5 text-sm font-bold text-accent-ink shadow-lg shadow-black/40 transition-colors hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100"
          >
            Save
          </button>
        </div>
      </nav>

      <div className="mx-auto w-full max-w-2xl px-4 py-5 sm:px-6 sm:py-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-text">Create Routine</h1>

        <div className="mt-5">
          <label
            htmlFor="routine-title"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
          >
            Routine Title
          </label>
          <input
            id="routine-title"
            type="text"
            value={title}
            maxLength={60}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. Push Day"
            className="h-12 w-full rounded-xl border border-border bg-tile px-4 text-base font-semibold text-text outline-none transition-colors placeholder:text-muted focus:border-accent/60"
          />
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-text">Exercises</h2>
            {exercises.length > 0 && (
              <p className="text-xs text-muted">
                {exercises.length} exercise{exercises.length === 1 ? '' : 's'}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              tapSoft()
              setPickerOpen(true)
            }}
            className="press inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-accent px-3 text-xs font-bold text-accent-ink shadow-sm shadow-black/40 transition-colors hover:bg-accent/90 sm:px-4 sm:text-sm"
          >
            <Plus size={16} className="shrink-0" /> Add Exercise
          </button>
        </div>

        {exercises.length === 0 ? (
          <div className="mt-4 flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface px-4 py-10 text-center">
            <Dumbbell size={36} className="mb-3 shrink-0 text-muted" />
            <p className="text-sm font-semibold text-text">No exercises yet</p>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {exercises.map((exercise, exerciseIndex) => {
              const catalogExercise = exerciseById(exercise.exerciseId)
              const muscleGroup =
                MUSCLE_GROUPS.find((group) => group.id === exercise.muscleGroup)?.label ??
                exercise.muscleGroup
              const equipment = catalogExercise?.equipment

              return (
                <div
                  key={exercise.id}
                  className="min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-5"
                >
                  <div className="flex items-start gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-dim text-xs font-bold text-accent">
                      {exerciseIndex + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="break-words font-semibold leading-tight text-text">
                        {exercise.exerciseName}
                      </h3>
                      <p className="mt-0.5 truncate text-xs text-muted">
                        {muscleGroup}
                        {equipment ? ` · ${equipment}` : ''}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => moveExercise(exerciseIndex, -1)}
                        disabled={exerciseIndex === 0}
                        aria-label={`Move ${exercise.exerciseName} up`}
                        className="press flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-tile hover:text-text disabled:cursor-not-allowed disabled:opacity-30 disabled:active:scale-100"
                      >
                        <ArrowUp size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveExercise(exerciseIndex, 1)}
                        disabled={exerciseIndex === exercises.length - 1}
                        aria-label={`Move ${exercise.exerciseName} down`}
                        className="press flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-tile hover:text-text disabled:cursor-not-allowed disabled:opacity-30 disabled:active:scale-100"
                      >
                        <ArrowDown size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeExercise(exercise.id)}
                        aria-label={`Remove ${exercise.exerciseName}`}
                        title="Remove exercise"
                        className="press flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-danger/10 hover:text-danger"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="mb-1.5 grid grid-cols-[2rem_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_2.25rem] items-center gap-2 px-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted">
                      <span>Set</span>
                      <span>Weight (kg)</span>
                      <span>Reps</span>
                      <span>Rest (s)</span>
                      <span aria-hidden="true" />
                    </div>
                    <div className="space-y-2">
                      {exercise.sets.map((set, setIndex) => (
                        <div
                          key={set.id}
                          className="grid grid-cols-[2rem_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_2.25rem] items-center gap-2"
                        >
                          <span className="text-center text-sm font-semibold text-muted">
                            {setIndex + 1}
                          </span>
                          <RoutineSetInput
                            value={set.weightKg}
                            min={0}
                            max={1000}
                            decimals={2}
                            ariaLabel={`Weight for ${exercise.exerciseName} set ${setIndex + 1}`}
                            onValueChange={(weightKg) =>
                              updateSet(exercise.id, set.id, { weightKg })
                            }
                          />
                          <RoutineSetInput
                            value={set.reps}
                            min={0}
                            max={999}
                            ariaLabel={`Reps for ${exercise.exerciseName} set ${setIndex + 1}`}
                            onValueChange={(reps) => updateSet(exercise.id, set.id, { reps })}
                          />
                          <RoutineSetInput
                            value={set.restSeconds}
                            min={0}
                            max={3600}
                            ariaLabel={`Rest seconds for ${exercise.exerciseName} set ${setIndex + 1}`}
                            onValueChange={(restSeconds) =>
                              updateSet(exercise.id, set.id, { restSeconds })
                            }
                          />
                          <button
                            type="button"
                            onClick={() => removeSet(exercise.id, set.id)}
                            disabled={exercise.sets.length <= 1}
                            aria-label={`Remove set ${setIndex + 1} from ${exercise.exerciseName}`}
                            className="press flex h-10 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-danger/10 hover:text-danger disabled:cursor-not-allowed disabled:opacity-30 disabled:active:scale-100"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => addSet(exercise.id)}
                      className="press mt-3 inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-border px-3 py-2 text-xs font-semibold text-accent transition-colors hover:bg-accent/10"
                    >
                      <Plus size={15} className="shrink-0" /> Add Set
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {pickerOpen && (
        <RoutineExercisePicker
          existingExerciseIds={existingExerciseIds}
          onAdd={addExercises}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </div>
  )
}

function RoutineExercisePicker({
  existingExerciseIds,
  onAdd,
  onClose,
}: {
  existingExerciseIds: Set<string>
  onAdd: (exerciseIds: string[]) => void
  onClose: () => void
}) {
  const [query, setQuery] = useState('')
  const [selectedSplit, setSelectedSplit] = useState<WorkoutSplit>('push')
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  const trimmedQuery = query.trim().toLowerCase()
  const results = useMemo(() => {
    if (!trimmedQuery) return exercisesBySplit(selectedSplit)
    return EXERCISES.filter((exercise) => {
      const group = MUSCLE_GROUPS.find((item) => item.id === exercise.muscleGroup)
      return `${exercise.name} ${exercise.equipment} ${group?.label ?? ''}`
        .toLowerCase()
        .includes(trimmedQuery)
    })
  }, [selectedSplit, trimmedQuery])

  const toggleExercise = (exerciseId: string) => {
    if (existingExerciseIds.has(exerciseId)) return
    tapSoft()
    setSelectedIds((prev) =>
      prev.includes(exerciseId)
        ? prev.filter((id) => id !== exerciseId)
        : [...prev, exerciseId],
    )
  }

  const handleAdd = () => {
    const ids = selectedIds.filter((id) => !existingExerciseIds.has(id))
    if (ids.length === 0) return
    onAdd(ids)
  }

  const selectedSplitMeta = workoutSplitById(selectedSplit)

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="routine-picker-title"
        tabIndex={-1}
        className="flex max-h-[calc(100dvh-2rem)] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-border bg-surface shadow-2xl shadow-black/50"
      >
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
          <h2 id="routine-picker-title" className="text-xl font-bold text-text">
            Add Exercise
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close exercise library"
            className="press flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-tile hover:text-text"
          >
            <X size={18} />
          </button>
        </div>

        <div className="border-b border-border px-5 py-3 sm:px-6">
          <div className="relative">
            <Search
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search exercises"
              aria-label="Search exercises"
              className="h-11 w-full rounded-xl border border-border bg-tile pl-10 pr-3 text-sm text-text outline-none transition-colors placeholder:text-muted focus:border-accent/60"
            />
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          {!trimmedQuery && (
            <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {WORKOUT_SPLITS.map((split) => {
                const isSelected = selectedSplit === split.id
                return (
                  <button
                    key={split.id}
                    type="button"
                    onClick={() => {
                      tapSoft()
                      setSelectedSplit(split.id)
                    }}
                    aria-pressed={isSelected}
                    className={`press flex min-h-16 flex-col items-start justify-center rounded-2xl border px-3 py-2.5 text-left transition-colors ${
                      isSelected
                        ? 'border-accent bg-accent-dim text-accent'
                        : 'border-border bg-tile text-text hover:border-accent/40'
                    }`}
                  >
                    <span className="text-xs font-bold sm:text-sm">{split.label}</span>
                    <span
                      className={`mt-0.5 text-[10px] leading-tight ${
                        isSelected ? 'text-accent/80' : 'text-muted'
                      }`}
                    >
                      {split.description}
                    </span>
                  </button>
                )
              })}
            </div>
          )}

          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="font-semibold text-text">
              {trimmedQuery ? 'Search Results' : selectedSplitMeta.label}
            </h3>
            <span className="shrink-0 text-xs text-muted">{results.length} exercises</span>
          </div>

          {results.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">No exercises found</p>
          ) : (
            <div className="space-y-2">
              {results.map((exercise) => {
                const isAdded = existingExerciseIds.has(exercise.id)
                const isSelected = selectedIds.includes(exercise.id)
                const muscleGroup = MUSCLE_GROUPS.find(
                  (group) => group.id === exercise.muscleGroup,
                )
                return (
                  <button
                    key={exercise.id}
                    type="button"
                    disabled={isAdded}
                    onClick={() => toggleExercise(exercise.id)}
                    aria-pressed={isSelected}
                    className={`press flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors ${
                      isAdded
                        ? 'cursor-default border-border bg-tile opacity-55'
                        : isSelected
                          ? 'border-accent bg-accent-dim'
                          : 'border-border bg-tile hover:border-accent/50 hover:bg-accent/10'
                    }`}
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        isSelected
                          ? 'border-accent bg-accent text-accent-ink'
                          : 'border-border bg-surface text-transparent'
                      }`}
                    >
                      <Check size={13} strokeWidth={3} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-text">
                        {exercise.name}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-muted">
                        {exercise.equipment}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-full bg-surface px-2.5 py-1 text-[11px] font-semibold text-muted">
                      {isAdded ? 'Added' : (muscleGroup?.label ?? exercise.muscleGroup)}
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        <div className="border-t border-border px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="press h-11 flex-1 rounded-xl border border-border bg-tile text-sm font-medium text-text transition-colors hover:bg-tile/80"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleAdd}
              disabled={selectedIds.length === 0}
              className="press h-11 flex-1 rounded-xl bg-accent text-sm font-bold text-accent-ink shadow-lg shadow-black/40 transition-colors hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100"
            >
              Add Selected{selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}

import { exerciseImageFor } from '../utils/exerciseImages'

interface ExerciseThumbProps {
  muscleGroup?: string
  exerciseId?: string
  name?: string
  className?: string
}

/** Small local exercise photo shown beside an exercise name. */
export function ExerciseThumb({
  muscleGroup,
  exerciseId,
  name,
  className = 'h-9 w-9 rounded-lg',
}: ExerciseThumbProps) {
  return (
    <img
      src={exerciseImageFor(muscleGroup, exerciseId, name)}
      alt=""
      loading="lazy"
      decoding="async"
      className={`shrink-0 object-cover object-[40%_50%] ring-1 ring-border ${className}`}
    />
  )
}

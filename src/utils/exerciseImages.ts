import type { ExerciseType } from '../types'

/** Local photo for each exercise type — keep in sync with public/images/activity/. */
export const EXERCISE_IMAGES: Record<ExerciseType, string> = {
  strength: '/images/activity/strength.jpg',
  running: '/images/activity/running.jpg',
  walking: '/images/activity/walking.jpg',
  cycling: '/images/activity/cycling.jpg',
  cardio: '/images/activity/cardio.jpg',
}

/** Pick the closest local photo for a catalogue exercise (muscle group + name). */
export function exerciseImageFor(muscleGroup?: string, exerciseId?: string, name?: string): string {
  const group = String(muscleGroup ?? '').toLowerCase()
  const label = `${exerciseId ?? ''} ${name ?? ''}`.toLowerCase()
  if (group === 'cardio' || /(run|walk|jog|cycl|bike|treadmill)/.test(label)) {
    if (/cycl|bike/.test(label)) return EXERCISE_IMAGES.cycling
    if (/walk/.test(label)) return EXERCISE_IMAGES.walking
    if (/run|jog|sprint|treadmill/.test(label)) return EXERCISE_IMAGES.running
    return EXERCISE_IMAGES.cardio
  }
  return EXERCISE_IMAGES.strength
}

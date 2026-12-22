import type { ExerciseType } from '../types'

/** Local photo for each exercise type — keep in sync with public/images/activity/. */
export const EXERCISE_IMAGES: Record<ExerciseType, string> = {
  strength: '/images/activity/strength.jpg',
  running: '/images/activity/running.jpg',
  walking: '/images/activity/walking.jpg',
  cycling: '/images/activity/cycling.jpg',
  cardio: '/images/activity/cardio.jpg',
}

import { addDaysISO, todayISO } from './date'

/**
 * Consecutive healthy days ending today, or yesterday if today isn't logged yet.
 * Keeping yesterday's streak alive until the day is over avoids resetting the
 * count before the user has had a chance to log today.
 */
export function healthStreak(dates: string[], today = todayISO()): number {
  const set = new Set(dates)
  let cursor = today
  if (!set.has(cursor)) cursor = addDaysISO(cursor, -1)
  let count = 0
  while (set.has(cursor)) {
    count += 1
    cursor = addDaysISO(cursor, -1)
  }
  return count
}

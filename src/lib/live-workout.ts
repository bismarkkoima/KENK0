import type { SQLiteDatabase } from 'expo-sqlite';

import { addWorkout, deleteSetting, getSetting, saveSetting } from '@/db/queries';
import type { StopwatchState } from '@/hooks/use-stopwatch';

/** The settings row for the workout in progress. Left out of backups. */
export const LIVE_WORKOUT_KEY = 'liveWorkout';

/**
 * The workout in progress. It holds timestamps rather than a running count, so it only needs
 * saving when something changes and the time is still right after the app was closed.
 */
export type LiveWorkoutState = StopwatchState & {
  type: string;
  startedAt: string;
  /** Finished, but not saved or discarded yet. */
  ended: boolean;
};

export function getLiveWorkout(db: SQLiteDatabase) {
  return getSetting<LiveWorkoutState>(db, LIVE_WORKOUT_KEY);
}

export function saveLiveWorkout(db: SQLiteDatabase, state: LiveWorkoutState) {
  return saveSetting(db, LIVE_WORKOUT_KEY, state);
}

export function clearLiveWorkout(db: SQLiteDatabase) {
  return deleteSetting(db, LIVE_WORKOUT_KEY);
}

/** Logs the workout and clears the one in progress together, so it can't be logged twice. */
export async function completeLiveWorkout(
  db: SQLiteDatabase,
  workout: Parameters<typeof addWorkout>[1],
) {
  await db.withTransactionAsync(async () => {
    await addWorkout(db, workout);
    await clearLiveWorkout(db);
  });
}

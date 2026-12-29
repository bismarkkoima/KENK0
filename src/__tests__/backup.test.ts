import type { SQLiteDatabase } from 'expo-sqlite';

import {
  addMeal,
  addMindEntry,
  addWorkout,
  getRecentMindEntries,
  getRecentWorkouts,
  logMeditation,
  logWater,
  saveDailySteps,
  saveMoodCheckin,
  saveSetting,
} from '@/db/queries';
import { createBackup, parseBackup, restoreBackup, summarizeBackup } from '@/lib/backup';
import { completeLiveWorkout, getLiveWorkout, saveLiveWorkout } from '@/lib/live-workout';

import { openTestDb, workout } from './test-db';

const DAY = '2026-06-15';

async function fill(db: SQLiteDatabase) {
  await addWorkout(db, workout(DAY));
  await addMeal(db, {
    day: DAY,
    meal_type: 'lunch',
    name: "Sam's soup",
    calories: 300,
    protein: 10,
    carbs: 40,
    fat: 8,
  });
  await logMeditation(db, 'box-breathing', 3);
  await logWater(db, 250, DAY);
  await saveMoodCheckin(db, { day: DAY, mood: 4, note: 'ok' });
  await addMindEntry(db, {
    day: DAY,
    mood: 4,
    stress: 2,
    energy: 3,
    sleep: 4,
    emotions: ['calm'],
    journal: 'line 1\n“line 2”',
    gratitude: '',
  });
  await saveDailySteps(db, DAY, 4321);
  await saveSetting(db, 'voiceGuide', false);
}

test('a backup restores everything on another phone', async () => {
  const oldPhone = await openTestDb();
  await fill(oldPhone);
  const file = JSON.stringify(await createBackup(oldPhone));

  const newPhone = await openTestDb();
  await addWorkout(newPhone, workout('2020-01-01', { type: 'walk' }));
  const backup = parseBackup(file);
  expect(summarizeBackup(backup)).toMatchObject({ workouts: 1, meals: 1, checkins: 2 });
  await restoreBackup(newPhone, backup);

  expect((await createBackup(newPhone)).tables).toEqual(backup.tables);
  expect((await getRecentMindEntries(newPhone))[0]).toMatchObject({ emotions: ['calm'] });
});

test('a failed restore leaves the current data untouched', async () => {
  const db = await openTestDb();
  await fill(db);
  const before = (await createBackup(db)).tables;
  const broken = await createBackup(db);
  broken.tables.workouts = [{ day: null, type: 'run' }];
  await expect(restoreBackup(db, broken)).rejects.toThrow();
  expect((await createBackup(db)).tables).toEqual(before);
});

test('columns this version does not know are ignored', async () => {
  const db = await openTestDb();
  const backup = await createBackup(db);
  backup.tables.water_logs = [{ day: DAY, ml: 250, created_at: 'x', from_the_future: 1 }];
  await restoreBackup(db, backup);
  expect((await createBackup(db)).tables.water_logs).toHaveLength(1);
});

test('other files are refused', () => {
  expect(() => parseBackup('not json')).toThrow('isn’t a Kenko backup');
  expect(() => parseBackup('{"app":"other"}')).toThrow('isn’t a Kenko backup');
});

test('a running workout stays out of backups, and saving it logs it once', async () => {
  const db = await openTestDb();
  await saveLiveWorkout(db, {
    type: 'run',
    startedAt: `${DAY}T09:00:00.000Z`,
    accumulatedMs: 0,
    runningSince: 1,
    ended: false,
  });
  expect((await createBackup(db)).tables.settings).toEqual([]);
  await completeLiveWorkout(db, workout(DAY));
  expect(await getLiveWorkout(db)).toBeNull();
  expect(await getRecentWorkouts(db)).toHaveLength(1);
});

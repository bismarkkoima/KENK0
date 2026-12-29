import type { SQLiteDatabase } from 'expo-sqlite';

import { getGoals, saveGoals } from '@/db/queries';
import { getProfile, hasCustomGoals, saveProfile, suggestGoals, type Profile } from '@/lib/profile';

import { openTestDb, setToday } from './test-db';

const profile: Profile = {
  name: 'Sam ',
  fitnessLevel: 'beginner',
  focus: 'fitter',
  sex: 'male',
  birthYear: 1990,
  heightCm: 180,
  weightKg: 80,
};

let db: SQLiteDatabase;
beforeEach(async () => {
  setToday('2026-06-15');
  db = await openTestDb();
});

test('sizes goals to the person', () => {
  // BMR 10×80 + 6.25×180 − 5×36 + 5 = 1750 kcal, × 1.375 for a beginner.
  expect(suggestGoals(profile)).toEqual({
    calories: 2400,
    protein: 96,
    carbs: 335,
    fat: 75,
    meditationMinutes: 5,
    waterMl: 2750,
    moveCalories: 140,
    exerciseMinutes: 20,
    weightKg: 80,
    steps: 6000,
    weeklyWorkouts: 3,
  });
});

test('focus and level change the plan', () => {
  const base = suggestGoals(profile);
  expect(suggestGoals({ ...profile, focus: 'lose' }).calories).toBeLessThan(base.calories);
  expect(suggestGoals({ ...profile, focus: 'stronger' }).protein).toBeGreaterThan(base.protein);
  expect(suggestGoals({ ...profile, fitnessLevel: 'advanced' }).steps).toBe(10000);
});

test('goals set by hand are recognised and can be kept', async () => {
  expect(await hasCustomGoals(db)).toBe(false);
  await saveProfile(db, profile);
  expect(await hasCustomGoals(db)).toBe(false);

  await saveGoals(db, { ...(await getGoals(db)), steps: 12345 });
  expect(await hasCustomGoals(db)).toBe(true);

  await saveProfile(db, { ...profile, weightKg: 75 }, true);
  expect(await getGoals(db)).toMatchObject({ steps: 12345, weightKg: 75 });

  await saveProfile(db, profile);
  expect((await getGoals(db)).steps).toBe(6000);
});

test('drops the space a keyboard leaves after the name', async () => {
  await saveProfile(db, profile);
  expect((await getProfile(db))?.name).toBe('Sam');
});

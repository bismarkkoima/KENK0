import type { SQLiteDatabase } from 'expo-sqlite';

import { addWorkout, getDaySummaries, getStreak, logWater, undoLastWater } from '@/db/queries';
import { BADGES, evaluateBadges, levelFor, LEVELS, rewardPoints } from '@/lib/badges';
import { getLifetimeStats } from '@/lib/stats';

import { openTestDb, setToday, workout } from './test-db';

let db: SQLiteDatabase;
beforeEach(async () => {
  setToday('2026-06-15');
  db = await openTestDb();
});

const streaks = async () => {
  const s = await getLifetimeStats(db);
  return { current: s.currentStreak, longest: s.longestStreak, trends: await getStreak(db) };
};

test('an empty app has no streak and no badges', async () => {
  expect(await streaks()).toEqual({ current: 0, longest: 0, trends: 0 });
  const badges = evaluateBadges(await getLifetimeStats(db));
  expect(badges.filter((b) => b.earned)).toEqual([]);
});

test('counts consecutive days, and today not being logged yet does not break it', async () => {
  for (const day of ['2026-06-12', '2026-06-13', '2026-06-14']) await addWorkout(db, workout(day));
  expect(await streaks()).toEqual({ current: 3, longest: 3, trends: 3 });
  await logWater(db, 250);
  expect(await streaks()).toEqual({ current: 4, longest: 4, trends: 4 });
});

test('a missed day ends the current streak but not the longest', async () => {
  for (const day of ['2026-06-08', '2026-06-09', '2026-06-10', '2026-06-14', '2026-06-15'])
    await addWorkout(db, workout(day));
  expect(await streaks()).toEqual({ current: 2, longest: 3, trends: 2 });
});

test('undoing water removes only the last glass of the day', async () => {
  await logWater(db, 500, '2026-06-14');
  await logWater(db, 250);
  await logWater(db, 300);
  await undoLastWater(db);
  const days = await getDaySummaries(db, '2026-06-14', '2026-06-15');
  expect(days.map((d) => d.waterMl)).toEqual([500, 250]);
});

test('badges are earned exactly at their target', async () => {
  const earned = async () =>
    evaluateBadges(await getLifetimeStats(db))
      .filter((b) => b.earned)
      .map((b) => b.id);
  for (let i = 0; i < 9; i++) await addWorkout(db, workout('2026-06-15'));
  expect(await earned()).toContain('first-workout');
  expect(await earned()).not.toContain('workouts-10');
  await addWorkout(db, workout('2026-06-15', { km: 10 }));
  expect(await earned()).toEqual(expect.arrayContaining(['workouts-10', 'distance-10']));
});

test('badge ids are unique', () => {
  expect(new Set(BADGES.map((b) => b.id)).size).toBe(BADGES.length);
});

test('points add up from effort and badges', async () => {
  await addWorkout(db, workout('2026-06-15'));
  const stats = await getLifetimeStats(db);
  const badges = evaluateBadges(stats);
  const bonus = badges.filter((b) => b.earned).reduce((s, b) => s + b.points, 0);
  expect(rewardPoints(stats, badges)).toBe(20 + 30 + bonus);
});

test('levels change at their boundaries', () => {
  expect(levelFor(0)).toMatchObject({ level: 1, title: 'Seedling', progress: 0 });
  expect(levelFor(299).level).toBe(1);
  expect(levelFor(300)).toMatchObject({ level: 2, title: 'Sprout' });
  expect(levelFor(999999)).toMatchObject({ level: LEVELS.length, next: null, progress: 1 });
});

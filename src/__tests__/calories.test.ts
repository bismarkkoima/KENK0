import { estimateCalories, formatDuration, getWorkoutType, WORKOUT_TYPES } from '@/data/workouts';
import { scaleNutrition } from '@/lib/open-food-facts';

const run = getWorkoutType('run');

test('estimates workout calories from MET, body weight and time', () => {
  // MET × 3.5 × kg / 200 per minute.
  expect(estimateCalories(run, 1800, 70)).toBe(Math.round(((run.met * 3.5 * 70) / 200) * 30));
  expect(estimateCalories(run, 1800, 70)).toBe(360);
  expect(estimateCalories(run, 0, 70)).toBe(0);
});

test('effort scales the estimate, and moderate is the default', () => {
  const at = (effort: number) => estimateCalories(run, 3600, 80, effort);
  expect(at(3)).toBe(estimateCalories(run, 3600, 80));
  expect(at(1)).toBeLessThan(at(3));
  expect(at(5)).toBeGreaterThan(at(3));
});

test('every activity has a unique id and a usable MET value', () => {
  expect(new Set(WORKOUT_TYPES.map((t) => t.id)).size).toBe(WORKOUT_TYPES.length);
  for (const t of WORKOUT_TYPES) expect(t.met).toBeGreaterThan(0);
});

test('formats durations', () => {
  expect(formatDuration(65)).toBe('1:05');
  expect(formatDuration(3725)).toBe('1:02:05');
});

test('scales food from 100 g to the portion', () => {
  expect(scaleNutrition({ calories: 60, protein: 3.5, carbs: 5, fat: 2 }, 250)).toEqual({
    calories: 150,
    protein: 8.8,
    carbs: 12.5,
    fat: 5,
  });
});

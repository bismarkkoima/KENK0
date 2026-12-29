import { getDaySummaries, getRecentWorkouts } from '@/db/queries';
import {
  detect,
  mergeHealthImport,
  parseAppleHealth,
  parseGoogleFitDaily,
  parseSamsungSteps,
} from '@/lib/transfer';

import { openTestDb } from './test-db';

const APPLE = `<?xml version="1.0"?>
<HealthData locale="en_GB">
 <Record type="HKQuantityTypeIdentifierStepCount" sourceName="Phone" startDate="2024-03-01 08:00:00 +0000" endDate="2024-03-01 09:00:00 +0000" value="1000"/>
 <Record type="HKQuantityTypeIdentifierStepCount" sourceName="Phone" startDate="2024-03-01 12:00:00 +0000" endDate="2024-03-01 13:00:00 +0000" value="500"/>
 <Record type="HKQuantityTypeIdentifierStepCount" sourceName="Watch" startDate="2024-03-01 08:00:00 +0000" endDate="2024-03-01 09:00:00 +0000" value="1800"/>
 <Record type="HKQuantityTypeIdentifierBloodPressureSystolic" sourceName="Cuff" startDate="2024-03-01 10:00:00 +0000" endDate="2024-03-01 10:00:00 +0000" value="118"/>
 <Record type="HKQuantityTypeIdentifierBloodPressureDiastolic" sourceName="Cuff" startDate="2024-03-01 10:00:00 +0000" endDate="2024-03-01 10:00:00 +0000" value="76"/>
 <Record type="HKCategoryTypeIdentifierMindfulSession" sourceName="Phone" startDate="2024-03-01 11:00:00 +0000" endDate="2024-03-01 11:10:00 +0000"/>
 <Workout workoutActivityType="HKWorkoutActivityTypeRunning" duration="30" durationUnit="min" startDate="2024-03-01 12:00:00 +0100" endDate="2024-03-01 12:30:00 +0100">
  <WorkoutStatistics type="HKQuantityTypeIdentifierActiveEnergyBurned" sum="300" unit="kcal"/>
  <WorkoutStatistics type="HKQuantityTypeIdentifierDistanceWalkingRunning" sum="3" unit="mi"/>
 </Workout>
</HealthData>`;

test('reads an Apple Health export', () => {
  const data = parseAppleHealth(APPLE);
  // The phone and watch count the same steps, so the busier one wins.
  expect([...data.steps]).toEqual([['2024-03-01', 1800]]);
  expect(data.vitals).toEqual([
    { measuredAt: '2024-03-01T10:00:00.000Z', restingHr: null, systolic: 118, diastolic: 76 },
  ]);
  expect(data.mindful).toEqual([{ startedAt: '2024-03-01T11:00:00.000Z', minutes: 10 }]);
  expect(data.workouts).toEqual([
    {
      type: 'run',
      startedAt: '2024-03-01T11:00:00.000Z',
      durationSec: 1800,
      calories: 300,
      distanceKm: 4.83,
    },
  ]);
});

test('importing the same file twice adds nothing the second time', async () => {
  const db = await openTestDb();
  const data = parseAppleHealth(APPLE);
  expect(await mergeHealthImport(db, data)).toMatchObject({ workouts: 1, vitals: 1, mindful: 1 });
  expect(await mergeHealthImport(db, data)).toMatchObject({ workouts: 0, vitals: 0, mindful: 0 });
  expect(await getRecentWorkouts(db)).toHaveLength(1);
  const [day] = await getDaySummaries(db, '2024-03-01', '2024-03-01');
  expect(day).toMatchObject({ steps: 1800, workouts: 1, distanceKm: 4.83 });
});

test('Samsung: damaged rows are skipped and the merged total is preferred', () => {
  const data = parseSamsungSteps(
    [
      'com.samsung.shealth.step_daily_trend,1,2',
      'day_time,count,source_type',
      '1709251200000,5000,-2',
      '1709251200000,9999,0',
      'oops,6000,-2',
      ',7000,-2',
      '99999999999999999999,8000,-2',
      '1709337600000,abc,-2',
      '2024-03-03 00:00:00.000,9000,-2',
    ].join('\n'),
  );
  expect([...data.steps]).toEqual([
    ['2024-03-01', 5000],
    ['2024-03-03', 9000],
  ]);
});

test('Google Fit: reads daily steps and ignores empty days', () => {
  const data = parseGoogleFitDaily(
    'Date,Move Minutes count,Step count\n2024-03-01,10,4200\n2024-03-02,,\n',
  );
  expect([...data.steps]).toEqual([['2024-03-01', 4200]]);
});

test('recognises each kind of file', () => {
  expect(detect(APPLE).kind).toBe('health');
  expect(detect('x\nday_time,count\n1709251200000,1').kind).toBe('health');
  expect(detect('Date,Step count\n2024-03-01,1').kind).toBe('health');
  expect(detect('{"hello":1}').kind).toBe('unknown');
  expect(detect('nothing useful').kind).toBe('unknown');
});

import type { SQLiteDatabase } from 'expo-sqlite';
import type { DatabaseSync, SQLInputValue } from 'node:sqlite';

import { migrateDb } from '@/db/migrations';

/** A fresh in-memory database with Kenko's real schema, behind the expo-sqlite calls it uses. */
export async function openTestDb(): Promise<SQLiteDatabase> {
  // Jest can't resolve `node:sqlite` as an import yet.
  const { DatabaseSync: Database } = process.getBuiltinModule('node:sqlite');
  const sqlite: DatabaseSync = new Database(':memory:');
  const values = (params: unknown[]) => params.flat() as SQLInputValue[];
  const db = {
    execAsync: async (sql: string) => sqlite.exec(sql),
    runAsync: async (sql: string, ...params: unknown[]) =>
      sqlite.prepare(sql).run(...values(params)),
    getFirstAsync: async (sql: string, ...params: unknown[]) =>
      sqlite.prepare(sql).get(...values(params)) ?? null,
    getAllAsync: async (sql: string, ...params: unknown[]) =>
      sqlite.prepare(sql).all(...values(params)),
    withTransactionAsync: async (task: () => Promise<void>) => {
      sqlite.exec('BEGIN');
      try {
        await task();
        sqlite.exec('COMMIT');
      } catch (e) {
        sqlite.exec('ROLLBACK');
        throw e;
      }
    },
  } as unknown as SQLiteDatabase;
  await migrateDb(db);
  return db;
}

/** Pretends it is noon on the given day, local time. Timers keep running. */
export function setToday(day: string) {
  jest.useFakeTimers({ now: new Date(`${day}T12:00:00`), advanceTimers: true });
}

export const workout = (
  day: string,
  over: Partial<{ type: string; km: number; hour: number }> = {},
) => ({
  day,
  type: over.type ?? 'run',
  started_at: new Date(`${day}T${String(over.hour ?? 9).padStart(2, '0')}:00:00`).toISOString(),
  duration_sec: 1800,
  calories: 360,
  distance_km: over.km ?? null,
  effort: 3,
  note: '',
});

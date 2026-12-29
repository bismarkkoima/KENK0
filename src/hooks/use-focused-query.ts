import { useFocusEffect } from 'expo-router';
import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { useCallback, useState } from 'react';

/**
 * Runs `query` against the local database whenever the screen gains focus or
 * `key` changes, so data logged on another screen shows up on return. Pass
 * every input the query depends on (e.g. the selected day) in `key`.
 *
 * If there is nothing to show because the query failed, it throws while rendering, and the
 * route's `ErrorBoundary` offers a retry. A failed refresh keeps the data already on screen.
 */
export function useFocusedQuery<T>(query: (db: SQLiteDatabase) => Promise<T>, key = '') {
  const db = useSQLiteContext();
  const [result, setResult] = useState<{ key: string; data: T } | undefined>(undefined);
  const [failure, setFailure] = useState<{ key: string; error: unknown } | undefined>(undefined);
  const [version, setVersion] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      query(db).then(
        (data) => {
          if (cancelled) return;
          setResult({ key, data });
          setFailure(undefined);
        },
        (error: unknown) => {
          if (!cancelled) setFailure({ key, error });
        },
      );
      return () => {
        cancelled = true;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [db, version, key]),
  );

  const reload = useCallback(() => setVersion((v) => v + 1), []);

  if (failure?.key === key && result?.key !== key) throw failure.error;

  return { data: result?.data, reload, db };
}

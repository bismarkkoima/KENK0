import { useEffect, useState } from 'react';

export type StopwatchState = {
  /** Time from earlier runs, before the last pause. */
  accumulatedMs: number;
  /** When the current run began, or `null` while paused. */
  runningSince: number | null;
};

/**
 * Elapsed time worked out from timestamps. Counting timer ticks instead would fall behind
 * whenever the phone slows down or suspends the app.
 */
export function useStopwatch(initial?: StopwatchState) {
  const [state, setState] = useState<StopwatchState>(
    () => initial ?? { accumulatedMs: 0, runningSince: Date.now() },
  );
  const [now, setNow] = useState(() => Date.now());
  const { accumulatedMs, runningSince } = state;

  useEffect(() => {
    if (runningSince === null) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [runningSince]);

  function pause() {
    const at = Date.now();
    setState((s) =>
      s.runningSince === null
        ? s
        : { accumulatedMs: s.accumulatedMs + at - s.runningSince, runningSince: null },
    );
  }

  function resume() {
    const at = Date.now();
    setNow(at);
    setState((s) => (s.runningSince === null ? { ...s, runningSince: at } : s));
  }

  const elapsedMs = accumulatedMs + (runningSince !== null ? Math.max(0, now - runningSince) : 0);

  return {
    state,
    seconds: Math.floor(elapsedMs / 1000),
    running: runningSince !== null,
    pause,
    resume,
  };
}

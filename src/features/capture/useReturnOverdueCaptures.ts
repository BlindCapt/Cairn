import { useEffect, useRef } from 'react';
import { returnOverdueCaptures } from './api';

/**
 * Runs `return_overdue_captures(today)` once per signed-in user and per local day:
 * when the app opens, and again when `today` changes (see `useToday`).
 * After a failure, it tries again the next time the app comes back to the foreground.
 */
export function useReturnOverdueCaptures(userId: string | undefined, today: string) {
  const lastRun = useRef<string | null>(null);

  useEffect(() => {
    if (!userId) return;

    function run() {
      const key = `${userId}:${today}`;
      if (lastRun.current === key) return;
      lastRun.current = key;
      returnOverdueCaptures(today).catch((error: unknown) => {
        lastRun.current = null; // retry on the next opening
        console.warn('Could not return overdue captures', error);
      });
    }

    function handleVisibilityChange() {
      if (document.visibilityState === 'visible') run();
    }

    run();
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [userId, today]);
}

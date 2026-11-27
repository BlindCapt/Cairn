import { useEffect, useRef } from 'react';
import { toLocalISODate } from '@/shared/lib/dates';
import { returnOverdueCaptures } from './api';

/**
 * Runs `return_overdue_captures(today)` once per signed-in user and per local day:
 * when the app opens, and again if it is brought back to the foreground on a later day
 * (an installed PWA often stays alive in the background overnight).
 */
export function useReturnOverdueCaptures(userId: string | undefined) {
  const lastRun = useRef<string | null>(null);

  useEffect(() => {
    if (!userId) return;

    function run() {
      const today = toLocalISODate();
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
  }, [userId]);
}

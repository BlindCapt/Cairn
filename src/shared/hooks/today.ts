import { createContext, useContext, useEffect, useState } from 'react';
import { toLocalISODate } from '@/shared/lib/dates';

export const TodayContext = createContext<string | null>(null);

/** The user's local date (`YYYY-MM-DD`), updated when the day changes with the app open. */
export function useToday(): string {
  const today = useContext(TodayContext);
  if (today === null) throw new Error('useToday must be used inside <TodayProvider>');
  return today;
}

/** How often the local date is checked while the app stays open (ms). */
export const TODAY_CHECK_INTERVAL = 60_000;

/**
 * Watches the local date: every minute, and whenever the app comes back to the foreground
 * (an installed PWA often stays alive in the background overnight).
 */
export function useLocalDate(): string {
  const [today, setToday] = useState(() => toLocalISODate());

  useEffect(() => {
    const check = () => setToday(toLocalISODate());
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') check();
    };
    const timer = window.setInterval(check, TODAY_CHECK_INTERVAL);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', check);
    };
  }, []);

  return today;
}

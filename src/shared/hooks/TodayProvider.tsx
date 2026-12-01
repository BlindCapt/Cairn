import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, type ReactNode } from 'react';
import { TodayContext, useLocalDate } from './today';

/**
 * Provides the local "today" to the whole app. When the day changes with the app open,
 * every cached query is invalidated so day-scoped screens reload for the new day.
 */
export function TodayProvider({ children }: { children: ReactNode }) {
  const today = useLocalDate();
  const queryClient = useQueryClient();
  const previous = useRef(today);

  useEffect(() => {
    if (previous.current === today) return;
    previous.current = today;
    void queryClient.invalidateQueries();
  }, [today, queryClient]);

  return <TodayContext.Provider value={today}>{children}</TodayContext.Provider>;
}

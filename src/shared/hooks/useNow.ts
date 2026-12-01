import { useEffect, useState } from 'react';

/**
 * The current time (ms), refreshed every second while `active`, and when the app comes back
 * to the foreground. Only the component that shows a live chrono re-renders.
 */
export function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!active) return;
    const tick = () => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 1000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [active]);

  return now;
}

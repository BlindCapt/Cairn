import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from '@/shared/ui';
import styles from './UpdatePrompt.module.css';

/** How often an open app checks for a new deployment (ms). */
export const UPDATE_CHECK_INTERVAL = 60 * 60 * 1000;

/**
 * A new version was deployed: offer to reload, never reload by itself (a note or a capture
 * may be in progress). Also checks for updates every hour and when the app comes back.
 */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      const check = () => {
        if (navigator.onLine) void registration.update();
      };
      window.setInterval(check, UPDATE_CHECK_INTERVAL);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') check();
      });
    },
  });

  if (!needRefresh) return null;

  return (
    <div className={styles.prompt} role="status">
      <p className={styles.message}>Nouvelle version disponible.</p>
      <Button variant="quiet" onClick={() => setNeedRefresh(false)}>
        Plus tard
      </Button>
      <Button variant="primary" onClick={() => void updateServiceWorker(true)}>
        Recharger
      </Button>
    </div>
  );
}

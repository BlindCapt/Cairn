import { useOnlineStatus } from '@/shared/hooks';
import styles from './OfflineBanner.module.css';

/** Calm notice while the device is offline: nothing can be saved until the network is back. */
export function OfflineBanner() {
  const online = useOnlineStatus();
  return (
    <div role="status" className={online ? undefined : styles.banner}>
      {!online &&
        'Hors connexion. Tes modifications ne pourront pas être enregistrées avant le retour du réseau.'}
    </div>
  );
}

import styles from './SessionLoading.module.css';

/** Neutral screen shown while the session is being restored (no flash of the login page). */
export function SessionLoading() {
  return (
    <div className={styles.screen} role="status">
      <span className="sr-only">Chargement…</span>
    </div>
  );
}

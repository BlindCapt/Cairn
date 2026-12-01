import { ProgressBar } from '@/shared/ui';
import { isMinimumReached, type Gauge } from './domain';
import styles from './Today.module.css';

/** "Journée minimum": progress of the minimum items (blocks included). No red, no pressure. */
export function MinimumGauge({ gauge }: { gauge: Gauge }) {
  const reached = isMinimumReached(gauge);
  return (
    <div className={styles.gauge}>
      <div className={styles.gaugeHeader}>
        <h2 id="minimum-day" className={styles.sectionTitle}>
          Journée minimum
          {gauge.includesBlocks && <span className={styles.muted}> · blocs inclus</span>}
        </h2>
        <span className={styles.gaugeCount} aria-hidden="true">
          {gauge.done} / {gauge.total}
        </span>
      </div>
      <ProgressBar label="Journée minimum" value={gauge.done} max={gauge.total} />
      <p role="status" className={reached ? styles.success : undefined}>
        {reached ? 'Journée minimum réussie. Le reste est en bonus.' : ''}
      </p>
    </div>
  );
}

import styles from './ProgressBar.module.css';

export interface ProgressBarProps {
  /** Accessible name, e.g. "Journée minimum". */
  label: string;
  value: number;
  max: number;
  /** Text read by assistive tech, e.g. "2 sur 4". Defaults to "value sur max". */
  valueText?: string;
}

/** A calm progress bar: no color for "not done", only the filled part is accented. */
export function ProgressBar({ label, value, max, valueText }: ProgressBarProps) {
  const safeMax = Math.max(0, max);
  const safeValue = Math.min(Math.max(0, value), safeMax);
  const ratio = safeMax === 0 ? 0 : safeValue / safeMax;

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={safeValue}
      aria-valuetext={valueText ?? `${safeValue} sur ${safeMax}`}
      className={styles.track}
    >
      <div className={styles.fill} style={{ transform: `scaleX(${ratio})` }} />
    </div>
  );
}

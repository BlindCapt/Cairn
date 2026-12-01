import type { ReactNode } from 'react';
import styles from './Chip.module.css';

export interface ChipProps {
  children: ReactNode;
  /** `accent` for a highlighted label (e.g. "Minimum"), `neutral` otherwise. */
  tone?: 'neutral' | 'accent' | 'attention';
  /** Makes the chip a toggle button (aria-pressed). */
  onClick?: () => void;
  selected?: boolean;
}

/** A small label, or a toggle when `onClick` is given. */
export function Chip({ children, tone = 'neutral', onClick, selected = false }: ChipProps) {
  const className = [styles.chip, styles[tone], selected && styles.selected]
    .filter(Boolean)
    .join(' ');

  if (onClick) {
    return (
      <button
        type="button"
        className={`${className} ${styles.interactive}`}
        aria-pressed={selected}
        onClick={onClick}
      >
        {children}
      </button>
    );
  }
  return <span className={className}>{children}</span>;
}

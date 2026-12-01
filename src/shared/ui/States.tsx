import type { ReactNode } from 'react';
import { Button } from './Button';
import styles from './States.module.css';

export interface EmptyStateProps {
  title: string;
  description?: ReactNode;
  /** The next useful step, usually a button or a link. */
  action?: ReactNode;
}

/** Nothing to show yet: says why, and what to do next. */
export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className={styles.state}>
      <p className={styles.title}>{title}</p>
      {description && <div className={styles.description}>{description}</div>}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}

export interface ErrorStateProps {
  /** Calm French message, usually from `toUserMessage(error)`. */
  message: string;
  title?: string;
  onRetry?: () => void;
  /** Disables "Réessayer" while the retry runs. */
  retrying?: boolean;
}

/** Something failed: a calm message and a way to try again. Never red. */
export function ErrorState({
  message,
  title = 'Ça n’a pas fonctionné',
  onRetry,
  retrying = false,
}: ErrorStateProps) {
  return (
    <div className={`${styles.state} ${styles.error}`} role="alert">
      <p className={styles.title}>{title}</p>
      <p className={styles.description}>{message}</p>
      {onRetry && (
        <div className={styles.action}>
          <Button variant="primary" onClick={onRetry} pending={retrying}>
            Réessayer
          </Button>
        </div>
      )}
    </div>
  );
}

export interface SkeletonProps {
  /** Number of placeholder lines. */
  lines?: number;
  /** Announced to assistive tech. */
  label?: string;
}

/** Light placeholder that reserves space while data loads (no layout jump). */
export function Skeleton({ lines = 3, label = 'Chargement…' }: SkeletonProps) {
  return (
    <div role="status" className={styles.skeleton}>
      <span className="sr-only">{label}</span>
      {Array.from({ length: lines }, (_, index) => (
        <div key={index} className={styles.line} aria-hidden="true" />
      ))}
    </div>
  );
}

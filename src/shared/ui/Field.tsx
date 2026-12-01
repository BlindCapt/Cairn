import { useId, type ReactNode } from 'react';
import styles from './Field.module.css';

export interface FieldMessages {
  /** Help text under the field. */
  hint?: ReactNode;
  /** Validation message, shown next to the field (calm color, never red). */
  error?: ReactNode;
}

export interface FieldControlProps {
  id: string;
  'aria-invalid': true | undefined;
  'aria-describedby': string | undefined;
}

interface FieldProps extends FieldMessages {
  label: ReactNode;
  /** Extra text shown on the label row, e.g. a character counter. */
  aside?: ReactNode;
  id?: string;
  children: (control: FieldControlProps) => ReactNode;
}

/** Label, help and error around one control, wired for assistive tech. Internal to the kit. */
export function Field({ label, hint, error, aside, id, children }: FieldProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const hintId = hint ? `${controlId}-hint` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={styles.field}>
      <div className={styles.labelRow}>
        <label htmlFor={controlId} className={styles.label}>
          {label}
        </label>
        {aside && <span className={styles.aside}>{aside}</span>}
      </div>
      {children({
        id: controlId,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': describedBy,
      })}
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
      {hint && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
    </div>
  );
}

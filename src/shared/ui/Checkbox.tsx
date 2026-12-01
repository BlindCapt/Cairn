import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from 'react';
import { CheckIcon } from './icons';
import styles from './Checkbox.module.css';

export interface CheckboxProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'children'
> {
  label: ReactNode;
  /** Secondary line under the label (e.g. a cue). */
  description?: ReactNode;
  ref?: Ref<HTMLInputElement>;
}

/** A native checkbox with a large tap area: the whole row toggles it. */
export function Checkbox({ label, description, id, className, ...inputProps }: CheckboxProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const labelId = `${inputId}-label`;
  const descriptionId = description ? `${inputId}-description` : undefined;

  return (
    <label htmlFor={inputId} className={[styles.row, className].filter(Boolean).join(' ')}>
      <input
        id={inputId}
        type="checkbox"
        className={styles.input}
        aria-labelledby={labelId}
        aria-describedby={descriptionId}
        {...inputProps}
      />
      <span className={styles.box} aria-hidden="true">
        <CheckIcon className={styles.check} />
      </span>
      <span className={styles.text}>
        <span id={labelId} className={styles.label}>
          {label}
        </span>
        {description && (
          <span id={descriptionId} className={styles.description}>
            {description}
          </span>
        )}
      </span>
    </label>
  );
}

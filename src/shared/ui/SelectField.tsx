import type { ReactNode, Ref, SelectHTMLAttributes } from 'react';
import { ChevronDownIcon } from './icons';
import { Field, type FieldMessages } from './Field';
import fieldStyles from './Field.module.css';
import styles from './SelectField.module.css';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectFieldProps
  extends
    Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id' | 'onChange' | 'value'>,
    FieldMessages {
  label: ReactNode;
  options: readonly SelectOption[];
  value: string;
  onChange: (value: string) => void;
  id?: string;
  ref?: Ref<HTMLSelectElement>;
}

/** A native select (the phone's own picker), with its label. */
export function SelectField({
  label,
  options,
  value,
  onChange,
  hint,
  error,
  id,
  className,
  ...selectProps
}: SelectFieldProps) {
  return (
    <Field label={label} hint={hint} error={error} id={id}>
      {(control) => (
        <div className={styles.wrapper}>
          <select
            {...control}
            {...selectProps}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            className={[fieldStyles.control, styles.select, className].filter(Boolean).join(' ')}
          >
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDownIcon className={styles.chevron} />
        </div>
      )}
    </Field>
  );
}

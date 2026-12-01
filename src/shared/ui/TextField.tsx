import type { InputHTMLAttributes, ReactNode, Ref, TextareaHTMLAttributes } from 'react';
import { Field, type FieldMessages } from './Field';
import styles from './Field.module.css';

function counter(value: unknown, maxLength: number | undefined, showCount: boolean) {
  if (!showCount || maxLength === undefined) return undefined;
  const length = typeof value === 'string' ? value.length : 0;
  return `${length} / ${maxLength}`;
}

export interface TextFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'>, FieldMessages {
  label: ReactNode;
  id?: string;
  /** Shows "n / max" next to the label (requires `maxLength`). */
  showCount?: boolean;
  ref?: Ref<HTMLInputElement>;
}

export function TextField({
  label,
  hint,
  error,
  id,
  showCount = false,
  type = 'text',
  className,
  ...inputProps
}: TextFieldProps) {
  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      id={id}
      aside={counter(inputProps.value, inputProps.maxLength, showCount)}
    >
      {(control) => (
        <input
          type={type}
          className={[styles.control, className].filter(Boolean).join(' ')}
          {...control}
          {...inputProps}
        />
      )}
    </Field>
  );
}

export interface TextAreaProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'>, FieldMessages {
  label: ReactNode;
  id?: string;
  showCount?: boolean;
  ref?: Ref<HTMLTextAreaElement>;
}

export function TextArea({
  label,
  hint,
  error,
  id,
  showCount = false,
  rows = 3,
  className,
  ...textareaProps
}: TextAreaProps) {
  return (
    <Field
      label={label}
      hint={hint}
      error={error}
      id={id}
      aside={counter(textareaProps.value, textareaProps.maxLength, showCount)}
    >
      {(control) => (
        <textarea
          rows={rows}
          className={[styles.control, styles.textarea, className].filter(Boolean).join(' ')}
          {...control}
          {...textareaProps}
        />
      )}
    </Field>
  );
}

import { useId, useState, type ReactNode } from 'react';
import { digitsOnly, minutesToParts, partsToMinutes } from '@/shared/lib/duration';
import { Field, type FieldMessages } from './Field';
import fieldStyles from './Field.module.css';
import styles from './NumberField.module.css';

/**
 * Keeps what the user is typing, while staying in sync with a controlled value
 * that may change from outside (e.g. a form reset).
 */
function useSyncedText<T>(value: T, format: (value: T) => string, parse: (text: string) => T) {
  const [text, setText] = useState(() => format(value));
  const [previous, setPrevious] = useState(value);
  if (value !== previous) {
    setPrevious(value);
    if (parse(text) !== value) setText(format(value));
  }
  return [text, setText] as const;
}

export interface NumberFieldProps extends FieldMessages {
  label: ReactNode;
  /** Whole, non-negative number; null when empty. */
  value: number | null;
  onChange: (value: number | null) => void;
  /** Unit shown after the input, e.g. "min". */
  suffix?: string;
  id?: string;
  disabled?: boolean;
}

const formatNumber = (value: number | null) => (value === null ? '' : String(value));
const parseNumber = (text: string) => (text === '' ? null : Number(text));

/** Whole numbers only: the numeric keypad opens on mobile, other characters are ignored. */
export function NumberField({
  label,
  value,
  onChange,
  suffix,
  hint,
  error,
  id,
  disabled,
}: NumberFieldProps) {
  const [text, setText] = useSyncedText(value, formatNumber, parseNumber);

  return (
    <Field label={label} hint={hint} error={error} id={id}>
      {(control) => (
        <div className={styles.row}>
          <input
            {...control}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            disabled={disabled}
            className={`${fieldStyles.control} ${styles.input}`}
            value={text}
            onChange={(event) => {
              const next = digitsOnly(event.target.value);
              setText(next);
              onChange(parseNumber(next));
            }}
          />
          {suffix && <span className={styles.suffix}>{suffix}</span>}
        </div>
      )}
    </Field>
  );
}

export interface DurationFieldProps extends FieldMessages {
  /** Group label, e.g. "Durée indicative". */
  label: string;
  /** Total minutes; null when both parts are empty. */
  value: number | null;
  onChange: (minutes: number | null) => void;
  disabled?: boolean;
}

const formatParts = (value: number | null) => {
  const { hours, minutes } = minutesToParts(value);
  return `${hours}|${minutes}`;
};
const parseParts = (text: string) => {
  const [hours = '', minutes = ''] = text.split('|');
  return partsToMinutes(hours, minutes);
};

/** A duration typed as hours + minutes, reported as total minutes. */
export function DurationField({
  label,
  value,
  onChange,
  hint,
  error,
  disabled,
}: DurationFieldProps) {
  const [text, setText] = useSyncedText(value, formatParts, parseParts);
  const [hours = '', minutes = ''] = text.split('|');
  const baseId = useId();
  const errorId = error ? `${baseId}-error` : undefined;
  const hintId = hint ? `${baseId}-hint` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;

  function update(nextHours: string, nextMinutes: string) {
    const h = digitsOnly(nextHours);
    const m = digitsOnly(nextMinutes);
    setText(`${h}|${m}`);
    onChange(partsToMinutes(h, m));
  }

  const parts = [
    {
      key: 'hours',
      label: 'Heures',
      unit: 'h',
      text: hours,
      set: (t: string) => update(t, minutes),
    },
    {
      key: 'minutes',
      label: 'Minutes',
      unit: 'min',
      text: minutes,
      set: (t: string) => update(hours, t),
    },
  ];

  return (
    <fieldset className={styles.fieldset} disabled={disabled}>
      <legend className={styles.legend}>{label}</legend>
      <div className={styles.row}>
        {parts.map((part) => (
          <Field key={part.key} label={part.label}>
            {(control) => (
              <div className={styles.row}>
                <input
                  id={control.id}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={describedBy}
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  className={`${fieldStyles.control} ${styles.input}`}
                  value={part.text}
                  onChange={(event) => part.set(event.target.value)}
                />
                <span className={styles.suffix} aria-hidden="true">
                  {part.unit}
                </span>
              </div>
            )}
          </Field>
        ))}
      </div>
      {error && (
        <p id={errorId} className={fieldStyles.error}>
          {error}
        </p>
      )}
      {hint && (
        <p id={hintId} className={fieldStyles.hint}>
          {hint}
        </p>
      )}
    </fieldset>
  );
}

import { useId } from 'react';
import { CheckIcon } from './icons';
import styles from './ColorPicker.module.css';

export interface ColorOption {
  /** Hex code, e.g. "#2F6F5E". */
  value: string;
  /** Color name, read by assistive tech. */
  label: string;
}

export interface ColorPickerProps {
  label: string;
  options: readonly ColorOption[];
  value: string;
  onChange: (value: string) => void;
}

/** Pick one color from a fixed palette (radio buttons; the name is always announced). */
export function ColorPicker({ label, options, value, onChange }: ColorPickerProps) {
  const name = useId();
  const selected = value.toLowerCase();

  return (
    <fieldset className={styles.fieldset}>
      <legend className={styles.legend}>{label}</legend>
      <div className={styles.swatches}>
        {options.map((option) => (
          <label key={option.value} className={styles.option} title={option.label}>
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value.toLowerCase() === selected}
              onChange={() => onChange(option.value)}
              className={styles.input}
              aria-label={option.label}
            />
            {/* The swatch color is user data (a stored hex code), not a design value. */}
            <span className={styles.swatch} style={{ backgroundColor: option.value }}>
              <CheckIcon className={styles.check} />
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

import type { ButtonHTMLAttributes, Ref } from 'react';
import { PlusIcon } from './icons';
import styles from './Fab.module.css';

export interface FabProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'aria-label' | 'children'
> {
  /** Accessible name, e.g. "Capture rapide". */
  label: string;
  ref?: Ref<HTMLButtonElement>;
}

/** Floating action button, above the bottom navigation and the safe area. */
export function Fab({ label, type = 'button', className, ...rest }: FabProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={[styles.fab, className].filter(Boolean).join(' ')}
      {...rest}
    >
      <PlusIcon />
    </button>
  );
}

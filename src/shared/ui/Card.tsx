import type { HTMLAttributes } from 'react';
import styles from './Card.module.css';

export interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'section' | 'article' | 'li';
}

/** A surface that groups related content. */
export function Card({ as: Tag = 'div', className, ...rest }: CardProps) {
  return <Tag className={[styles.card, className].filter(Boolean).join(' ')} {...rest} />;
}

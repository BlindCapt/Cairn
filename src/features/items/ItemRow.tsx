import type { ReactNode } from 'react';
import { Chip } from '@/shared/ui';
import { itemDetails, typeLabel, type Item } from './domain';
import styles from './ItemsPage.module.css';

interface ItemRowProps {
  item: Item;
  /** Opens the item (edit). When absent, the row is not interactive. */
  onOpen?: (item: Item) => void;
  /** Trailing action, e.g. "Restaurer". */
  action?: ReactNode;
}

/** One item of the library: label, type, duration and validation. */
export function ItemRow({ item, onOpen, action }: ItemRowProps) {
  const content = (
    <>
      <span className={styles.label}>{item.label}</span>
      <span className={styles.meta}>
        <Chip tone={item.type === 'block' ? 'accent' : 'neutral'}>{typeLabel(item.type)}</Chip>
        <span>{itemDetails(item).join(' · ')}</span>
      </span>
    </>
  );

  return (
    <li className={styles.row}>
      {onOpen ? (
        <button type="button" className={styles.rowButton} onClick={() => onOpen(item)}>
          {content}
        </button>
      ) : (
        <div className={styles.rowContent}>{content}</div>
      )}
      {action && <div className={styles.rowAction}>{action}</div>}
    </li>
  );
}

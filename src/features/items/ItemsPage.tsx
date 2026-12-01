import { useState } from 'react';
import { Link } from 'react-router';
import { toUserMessage } from '@/shared/lib/errors';
import { plural } from '@/shared/lib/plural';
import { Button, EmptyState, ErrorState, PlusIcon, Skeleton } from '@/shared/ui';
import { activeItems, archivedItems, type Item } from './domain';
import { useItems } from './hooks';
import { ItemDeleteDialog } from './ItemDeleteDialog';
import { ItemFormSheet } from './ItemFormSheet';
import { ItemRow } from './ItemRow';
import styles from './ItemsPage.module.css';
import { useItemArchiveActions } from './useItemActions';

type SheetState = { mode: 'create' } | { mode: 'edit'; item: Item } | null;

/** The item library: every task and block, each existing once. */
export function ItemsPage() {
  const items = useItems();
  const [sheet, setSheet] = useState<SheetState>(null);
  const [toDelete, setToDelete] = useState<Item | null>(null);
  const { archive } = useItemArchiveActions();

  if (items.isPending) return <Skeleton lines={4} label="Chargement des items…" />;
  if (items.isError) {
    return (
      <ErrorState
        message={toUserMessage(items.error)}
        onRetry={() => void items.refetch()}
        retrying={items.isFetching}
      />
    );
  }

  const all = items.data;
  const active = activeItems(all);
  const archivedCount = archivedItems(all).length;
  const openCreate = () => setSheet({ mode: 'create' });

  return (
    <>
      {active.length === 0 ? (
        <EmptyState
          title="Aucun item"
          description="La bibliothèque rassemble tes tâches à cocher et tes blocs à démarrer. Chaque item n’existe qu’une fois, même s’il sert dans plusieurs profils."
          action={
            <Button variant="primary" onClick={openCreate}>
              <PlusIcon /> Créer un item
            </Button>
          }
        />
      ) : (
        <>
          <div className={styles.toolbar}>
            <p className={styles.count}>{plural(active.length, 'item')}</p>
            <Button variant="primary" onClick={openCreate}>
              <PlusIcon /> Nouvel item
            </Button>
          </div>
          <ul className={styles.list} role="list" aria-label="Items">
            {active.map((item) => (
              <ItemRow
                key={item.id}
                item={item}
                onOpen={(i) => setSheet({ mode: 'edit', item: i })}
              />
            ))}
          </ul>
        </>
      )}

      {archivedCount > 0 && (
        <Link to="archived" relative="path" className={styles.footerLink}>
          Items archivés ({archivedCount})
        </Link>
      )}

      <ItemFormSheet
        open={sheet !== null}
        item={sheet?.mode === 'edit' ? sheet.item : undefined}
        items={all}
        onClose={() => setSheet(null)}
        onArchive={(item) => {
          setSheet(null);
          archive(item);
        }}
        onDelete={(item) => {
          setSheet(null);
          setToDelete(item);
        }}
      />
      <ItemDeleteDialog item={toDelete} onClose={() => setToDelete(null)} onArchive={archive} />
    </>
  );
}

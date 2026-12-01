import { Link } from 'react-router';
import { toUserMessage } from '@/shared/lib/errors';
import { Button, EmptyState, ErrorState, Skeleton } from '@/shared/ui';
import { archivedItems } from './domain';
import { useItems } from './hooks';
import { ItemRow } from './ItemRow';
import styles from './ItemsPage.module.css';
import { useItemArchiveActions } from './useItemActions';

/** Archived items: hidden from the library and Today, history kept. Can be restored. */
export function ArchivedItemsPage() {
  const items = useItems();
  const { restore } = useItemArchiveActions();

  if (items.isPending) return <Skeleton lines={3} label="Chargement des items archivés…" />;
  if (items.isError) {
    return (
      <ErrorState
        message={toUserMessage(items.error)}
        onRetry={() => void items.refetch()}
        retrying={items.isFetching}
      />
    );
  }

  const archived = archivedItems(items.data);
  if (archived.length === 0) {
    return (
      <EmptyState
        title="Aucun item archivé"
        description="Un item archivé disparaît de la bibliothèque et d’Aujourd’hui, mais garde son historique. Tu peux le restaurer ici."
        action={
          <Link to=".." relative="path">
            Retour aux items
          </Link>
        }
      />
    );
  }

  return (
    <>
      <p className={styles.count}>
        Ils n’apparaissent plus dans la bibliothèque ni dans Aujourd’hui. Leur historique est
        conservé.
      </p>
      <ul className={styles.list} role="list" aria-label="Items archivés">
        {archived.map((item) => (
          <ItemRow
            key={item.id}
            item={item}
            action={
              <Button
                variant="quiet"
                onClick={() => restore(item)}
                aria-label={`Restaurer « ${item.label} »`}
              >
                Restaurer
              </Button>
            }
          />
        ))}
      </ul>
    </>
  );
}

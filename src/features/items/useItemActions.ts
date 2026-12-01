import { toUserMessage } from '@/shared/lib/errors';
import { useToast } from '@/shared/ui';
import type { Item } from './domain';
import { useSetItemArchived } from './hooks';

/** Archive and restore, with an "Annuler" toast and a calm message on failure. */
export function useItemArchiveActions() {
  const setArchived = useSetItemArchived();
  const { showToast } = useToast();

  function change(item: Item, archived: boolean, withUndo: boolean) {
    setArchived.mutate(
      { id: item.id, archived },
      {
        onSuccess: () => {
          if (!withUndo) return;
          showToast({
            message: archived ? `« ${item.label} » archivé` : `« ${item.label} » restauré`,
            action: { label: 'Annuler', onClick: () => change(item, !archived, false) },
          });
        },
        onError: (error) => showToast({ message: toUserMessage(error) }),
      },
    );
  }

  return {
    archive: (item: Item) => change(item, true, true),
    restore: (item: Item) => change(item, false, true),
  };
}

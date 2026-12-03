import { toUserMessage } from '@/shared/lib/errors';
import { ConfirmDialog, useToast } from '@/shared/ui';
import type { Item } from './domain';
import { useDeleteItem, useItemUsage } from './hooks';

interface ItemDeleteDialogProps {
  /** The item to delete; null when the dialog is closed. */
  item: Item | null;
  onClose: () => void;
  /** Offered instead of deletion when the item has history. */
  onArchive: (item: Item) => void;
}

/**
 * Permanent deletion, only for an item without history. With history, archiving is offered
 * instead (§6, R10). The confirmation names the profiles the item will leave.
 */
export function ItemDeleteDialog({ item, onClose, onArchive }: ItemDeleteDialogProps) {
  const usage = useItemUsage(item?.id ?? null);
  const remove = useDeleteItem();
  const { showToast } = useToast();

  if (!item) return null;

  if (usage.isError) {
    return (
      <ConfirmDialog
        open
        title={`Supprimer « ${item.label} » ?`}
        message={`Impossible de vérifier l’historique de cet item. ${toUserMessage(usage.error)}`}
        confirmLabel="Réessayer"
        onConfirm={() => void usage.refetch()}
        onCancel={onClose}
        pending={usage.isFetching}
      />
    );
  }

  if (usage.data?.hasHistory) {
    return (
      <ConfirmDialog
        open
        title={`Impossible de supprimer « ${item.label} »`}
        message="Cet item a déjà un historique (tâche cochée ou session de bloc). Tu peux l’archiver : il disparaîtra de la bibliothèque et d’Aujourd’hui, et son historique sera conservé."
        confirmLabel="Archiver"
        onConfirm={() => {
          onClose();
          onArchive(item);
        }}
        onCancel={onClose}
      />
    );
  }

  const profiles = usage.data?.profileNames ?? [];
  const message = usage.isPending
    ? 'Vérification de l’historique de cet item…'
    : profiles.length > 0
      ? `Il sera supprimé définitivement et retiré ${profiles.length > 1 ? 'des profils' : 'du profil'} : ${profiles.join(', ')}.`
      : 'Il sera supprimé définitivement.';

  return (
    <ConfirmDialog
      open
      title={`Supprimer « ${item.label} » ?`}
      message={message}
      confirmLabel="Supprimer"
      tone="danger"
      confirmDisabled={usage.isPending}
      onConfirm={() => {
        onClose();
        remove.mutate(item.id, {
          onSuccess: () => showToast({ message: `« ${item.label} » supprimé` }),
          onError: (error) => showToast({ message: toUserMessage(error) }),
        });
      }}
      onCancel={onClose}
    />
  );
}

import { EmptyState } from '@/shared/ui';

export function ItemsPage() {
  return (
    <EmptyState
      title="Aucun item"
      description="La bibliothèque rassemble tes tâches à cocher et tes blocs à démarrer. Chaque item n’existe qu’une fois, même s’il sert dans plusieurs profils."
    />
  );
}

import { EmptyState } from '@/shared/ui';

export function ProfilesPage() {
  return (
    <EmptyState
      title="Aucun profil de journée"
      description="Un profil rassemble les items d’un type de journée, avec ce qui compte dans la journée minimum et ce qui est en bonus."
    />
  );
}

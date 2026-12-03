import { activeItems } from '@/features/items';
import type { ProfilesData } from './useProfilesData';

export interface SetupStep {
  title: string;
  description: string;
  done: boolean;
  to: string;
  linkLabel: string;
}

/** The 3 setup steps of a new account, with their status. */
export function setupSteps(data: Pick<ProfilesData, 'items' | 'profiles' | 'week'>): SetupStep[] {
  return [
    {
      title: 'Crée tes items',
      description: 'Les tâches à cocher et les blocs à démarrer qui reviennent dans tes journées.',
      done: activeItems(data.items).length > 0,
      to: '/items',
      linkLabel: 'Aller aux items',
    },
    {
      title: 'Compose un profil de journée',
      description: 'Choisis ses items, ce qui est minimum et ce qui est bonus.',
      done: data.profiles.length > 0,
      to: '/profiles',
      linkLabel: 'Aller aux profils',
    },
    {
      title: 'Assigne-le aux jours de la semaine',
      description: 'Dans « Semaine type », en bas de l’onglet Profils.',
      done: data.week.length > 0,
      to: '/profiles',
      linkLabel: 'Régler la semaine type',
    },
  ];
}

export function isSetupComplete(steps: readonly SetupStep[]): boolean {
  return steps.every((step) => step.done);
}

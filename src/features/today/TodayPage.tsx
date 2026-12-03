import { SetupGuide } from '@/features/profiles';
import { EmptyState } from '@/shared/ui';

export function TodayPage() {
  return (
    <SetupGuide>
      <EmptyState
        title="Ta journée apparaîtra ici"
        description="Elle se compose à partir de tes items et de tes profils de journée : une journée minimum claire, le reste en bonus."
      />
    </SetupGuide>
  );
}

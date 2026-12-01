import type { ReactNode } from 'react';
import { toUserMessage } from '@/shared/lib/errors';
import { ErrorState, Skeleton } from '@/shared/ui';
import { QuickStart } from './QuickStart';
import { isSetupComplete, setupSteps } from './setup';
import { useProfilesData } from './useProfilesData';

/**
 * Shows the quick start while the account is not configured yet (no item, no profile
 * or an empty week schedule), and `children` once it is.
 */
export function SetupGuide({ children }: { children: ReactNode }) {
  const { data, error, isPending, isRefetching, refetch } = useProfilesData();
  if (isPending) return <Skeleton lines={3} />;
  if (!data) {
    return <ErrorState message={toUserMessage(error)} onRetry={refetch} retrying={isRefetching} />;
  }
  const steps = setupSteps(data);
  return isSetupComplete(steps) ? children : <QuickStart steps={steps} />;
}

import type { ReactNode } from 'react';
import { AuthProvider } from '@/features/auth';

/** App-wide providers. */
export function AppProviders({ children }: { children: ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}

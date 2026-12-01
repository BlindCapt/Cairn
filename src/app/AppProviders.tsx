import { QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { AuthProvider } from '@/features/auth';
import { createQueryClient } from '@/shared/lib/queryClient';
import { supabase } from '@/shared/lib/supabase';

/** App-wide providers. */
export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() =>
    createQueryClient({
      // The session is no longer valid: sign out on this device, the guard then shows /login.
      onAuthError: () => void supabase.auth.signOut({ scope: 'local' }),
    }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>{children}</AuthProvider>
    </QueryClientProvider>
  );
}

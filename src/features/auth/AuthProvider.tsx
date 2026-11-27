import type { Session } from '@supabase/supabase-js';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { supabase } from '@/shared/lib/supabase';
import { AuthContext, type AuthContextValue } from './AuthContext';
import { getLinkErrorMessage } from './authErrors';

/**
 * Holds the Supabase session for the whole app.
 *
 * Coming back from the magic link, supabase-js reads the tokens from the URL on its own
 * (`detectSessionInUrl`) and emits `SIGNED_IN`, so no dedicated callback route is needed.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  // Read once, before the router redirects to /login and drops the URL hash.
  const [linkError] = useState(() => getLinkErrorMessage(window.location.hash));

  useEffect(() => {
    let active = true;

    // getSession() waits for supabase-js to finish reading the magic link URL, if any.
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (active) setSession(data.session);
      })
      .catch((error: unknown) => console.warn('Could not restore the session', error))
      .finally(() => {
        if (active) setLoading(false);
      });

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setLoading(false);
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const signOut = useCallback(async () => {
    // Local scope: signing out on this device keeps the user's other devices signed in.
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) console.warn('Sign out failed', error);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ session, user: session?.user ?? null, loading, linkError, signOut }),
    [session, loading, linkError, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

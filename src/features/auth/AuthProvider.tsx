import type { Session } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { classifyError, toUserMessage } from '@/shared/lib/errors';
import { supabase } from '@/shared/lib/supabase';
import { AuthContext, type AuthContextValue } from './AuthContext';
import { getLinkErrorMessage } from './authErrors';

/**
 * Holds the Supabase session for the whole app.
 *
 * Coming back from the magic link, supabase-js reads the tokens from the URL on its own
 * (`detectSessionInUrl`) and emits `SIGNED_IN`, so no dedicated callback route is needed.
 *
 * Offline at startup with an expired access token, the session cannot be refreshed: it is
 * still in storage, so the user is not signed out. `startupError` then explains the problem
 * and `retry()` tries again (also done automatically when the network comes back).
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [startupError, setStartupError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const queryClient = useQueryClient();
  // Read once, before the router redirects to /login and drops the URL hash.
  const [linkError] = useState(() => getLinkErrorMessage(window.location.hash));

  useEffect(() => {
    let active = true;

    // getSession() waits for supabase-js to finish reading the magic link URL, if any.
    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error && classifyError(error) === 'network') {
          setStartupError(toUserMessage(error));
          return;
        }
        setStartupError(null);
        setSession(data.session);
      })
      .catch((error: unknown) => {
        if (active) setStartupError(toUserMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const { data } = supabase.auth.onAuthStateChange((event, nextSession) => {
      // The initial state comes from getSession() above, which also reports network errors.
      if (event === 'INITIAL_SESSION') return;
      // Signed out: forget every cached row, so another account on this device never sees them.
      if (event === 'SIGNED_OUT') queryClient.clear();
      setSession(nextSession);
      setStartupError(null);
      setLoading(false);
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [attempt, queryClient]);

  const retry = useCallback(() => {
    setLoading(true);
    setAttempt((value) => value + 1);
  }, []);

  // Back online after a failed start: try again without waiting for a tap. Listening from the
  // start (not only once the error shows) so an early "online" event is never missed.
  const startupErrorRef = useRef(startupError);
  useEffect(() => {
    startupErrorRef.current = startupError;
  }, [startupError]);
  useEffect(() => {
    const handleOnline = () => {
      if (startupErrorRef.current) retry();
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [retry]);

  const signOut = useCallback(async () => {
    // Local scope: signing out on this device keeps the user's other devices signed in.
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) console.warn('Sign out failed', error);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      linkError,
      startupError,
      retry,
      signOut,
    }),
    [session, loading, linkError, startupError, retry, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

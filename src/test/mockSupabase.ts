import type { Session } from '@supabase/supabase-js';
import { vi } from 'vitest';

/**
 * In-memory stand-in for the Supabase client, for tests.
 * Usage: `vi.mock('@/shared/lib/supabase', () => ({ supabase: mockSupabase.client }))`
 * after `vi.hoisted(() => ...)` creation (see the router tests).
 */
export function createSupabaseMock() {
  let session: Session | null = null;
  let sessionError: unknown = null;
  const listeners = new Set<(event: string, session: Session | null) => void>();

  const client = {
    auth: {
      getSession: vi.fn(async () =>
        sessionError
          ? { data: { session: null }, error: sessionError }
          : { data: { session }, error: null },
      ),
      onAuthStateChange: vi.fn((callback: (event: string, session: Session | null) => void) => {
        listeners.add(callback);
        return { data: { subscription: { unsubscribe: () => listeners.delete(callback) } } };
      }),
      signInWithOtp: vi.fn(async () => ({ data: {}, error: null as unknown })),
      signOut: vi.fn(async () => {
        session = null;
        listeners.forEach((listener) => listener('SIGNED_OUT', null));
        return { error: null };
      }),
    },
    rpc: vi.fn(async () => ({ data: 0, error: null })),
  };

  return {
    client,
    /** Sets the session returned by `getSession()` (call before rendering). */
    setSession(next: Session | null) {
      session = next;
    },
    /** Makes `getSession()` fail (e.g. offline with an expired token), or succeed again with null. */
    setSessionError(error: unknown) {
      sessionError = error;
    },
    /** Emits an auth event to the `onAuthStateChange` listeners (e.g. `SIGNED_OUT`). */
    emit(event: string, next: Session | null) {
      session = next;
      listeners.forEach((listener) => listener(event, next));
    },
  };
}

export const fakeSession = {
  access_token: 'token',
  refresh_token: 'refresh',
  expires_in: 3600,
  token_type: 'bearer',
  user: { id: 'user-1', email: 'test@example.com' },
} as unknown as Session;
